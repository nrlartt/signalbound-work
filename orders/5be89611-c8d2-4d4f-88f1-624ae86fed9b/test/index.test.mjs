import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  decodeVaultLog,
  applyLog,
  loadSnapshot,
  runIndexer,
  toSnapshot,
  readConfig,
} from '../src/index.mjs';
import {
  ADDR_A,
  ADDR_B,
  CONTRACT,
  makeDepositedLog,
  makeWithdrawnLog,
} from './fixtures.mjs';

function makeClient({ chainId = 11155111, logsByRange = new Map(), failOn = new Set(), calls = [] }) {
  return {
    async getChainId() {
      return chainId;
    },
    async getLogs({ address, events, fromBlock, toBlock }) {
      calls.push({ address, fromBlock, toBlock, eventCount: events.length });
      const key = `${fromBlock.toString()}:${toBlock.toString()}`;
      if (failOn.has(key)) {
        throw new Error(`rpc failure for ${key}`);
      }
      return logsByRange.get(key) || [];
    },
  };
}

test('decodes Deposited and Withdrawn logs', () => {
  const dep = makeDepositedLog({
    address: ADDR_A,
    amount: 500n,
    blockNumber: 100n,
    transactionHash: '0x' + '11'.repeat(32),
    logIndex: 0,
  });
  const wd = makeWithdrawnLog({
    address: ADDR_B,
    amount: 200n,
    blockNumber: 101n,
    transactionHash: '0x' + '22'.repeat(32),
    logIndex: 1,
  });

  const decodedDep = decodeVaultLog(dep);
  assert.strictEqual(decodedDep.eventName, 'Deposited');
  assert.strictEqual(decodedDep.address.toLowerCase(), ADDR_A.toLowerCase());
  assert.ok(decodedDep.amount === 500n);

  const decodedWd = decodeVaultLog(wd);
  assert.strictEqual(decodedWd.eventName, 'Withdrawn');
  assert.strictEqual(decodedWd.address.toLowerCase(), ADDR_B.toLowerCase());
  assert.ok(decodedWd.amount === 200n);
});

test('block-range chunk pagination requests bounded ranges', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  const snapPath = join(dir, 'snapshot.json');
  const calls = [];
  const client = makeClient({ calls });

  const { nextBlock } = await runIndexer({
    client,
    address: CONTRACT,
    fromBlock: 100n,
    toBlock: 250n,
    chunkSize: 100n,
    snapshotPath: snapPath,
  });

  assert.strictEqual(nextBlock, 251n);
  assert.deepStrictEqual(calls.map((c) => ({ from: c.fromBlock, to: c.toBlock })), [
    { from: 100n, to: 199n },
    { from: 200n, to: 250n },
  ]);
  assert.ok(calls.every((c) => c.address === CONTRACT));
  assert.ok(calls.every((c) => c.eventCount === 2));
});

test('deduplicates logs by txHash+logIndex', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  const snapPath = join(dir, 'snapshot.json');
  const log1 = makeDepositedLog({
    address: ADDR_A,
    amount: 100n,
    blockNumber: 100n,
    transactionHash: '0x' + 'aa'.repeat(32),
    logIndex: 0,
  });
  const dup = { ...log1 };
  const logsByRange = new Map([[ '100:100', [log1, dup] ]]);
  const client = makeClient({ logsByRange });

  const { records } = await runIndexer({
    client,
    address: CONTRACT,
    fromBlock: 100n,
    toBlock: 100n,
    chunkSize: 1000n,
    snapshotPath: snapPath,
  });

  const out = toSnapshot(records, 101n);
  assert.strictEqual(out.records.length, 1);
  assert.strictEqual(out.records[0].address, ADDR_A.toLowerCase());
  assert.strictEqual(out.records[0].netDeposits, '100');
  assert.strictEqual(out.records[0].deposits, 1);
  assert.strictEqual(out.records[0].withdrawals, 0);
});

test('restart continues from committed cursor without double counting', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  const snapPath = join(dir, 'snapshot.json');
  const log1 = makeDepositedLog({
    address: ADDR_A,
    amount: 100n,
    blockNumber: 100n,
    transactionHash: '0x' + '01'.repeat(32),
    logIndex: 0,
  });
  const log2 = makeWithdrawnLog({
    address: ADDR_A,
    amount: 40n,
    blockNumber: 101n,
    transactionHash: '0x' + '02'.repeat(32),
    logIndex: 0,
  });

  const client1 = makeClient({ logsByRange: new Map([[ '100:100', [log1] ]]) });
  await runIndexer({
    client: client1,
    address: CONTRACT,
    fromBlock: 100n,
    toBlock: 100n,
    chunkSize: 1n,
    snapshotPath: snapPath,
  });

  const calls = [];
  const client2 = makeClient({
    calls,
    logsByRange: new Map([[ '101:101', [log2] ]]),
  });
  const { records, nextBlock } = await runIndexer({
    client: client2,
    address: CONTRACT,
    fromBlock: 100n,
    toBlock: 101n,
    chunkSize: 1n,
    snapshotPath: snapPath,
  });

  assert.deepStrictEqual(calls.map((c) => ({ from: c.fromBlock, to: c.toBlock })), [
    { from: 101n, to: 101n },
  ]);
  assert.strictEqual(nextBlock, 102n);
  const out = toSnapshot(records, nextBlock);
  assert.strictEqual(out.records.length, 1);
  assert.strictEqual(out.records[0].netDeposits, '60');
  assert.strictEqual(out.records[0].deposits, 1);
  assert.strictEqual(out.records[0].withdrawals, 1);
});

test('partial RPC failure leaves last committed range recoverable', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  const snapPath = join(dir, 'snapshot.json');
  const log1 = makeDepositedLog({
    address: ADDR_A,
    amount: 100n,
    blockNumber: 100n,
    transactionHash: '0x' + '31'.repeat(32),
    logIndex: 0,
  });
  const client = makeClient({
    logsByRange: new Map([[ '100:100', [log1] ]]),
    failOn: new Set(['101:101']),
  });

  await assert.rejects(
    () => runIndexer({
      client,
      address: CONTRACT,
      fromBlock: 100n,
      toBlock: 101n,
      chunkSize: 1n,
      snapshotPath: snapPath,
      retryDelay: 0,
    }),
    /rpc failure for 101:101/
  );

  const snap = await loadSnapshot(snapPath);
  assert.ok(snap.nextBlock === 101n);
  const out = toSnapshot(snap.records, snap.nextBlock);
  assert.strictEqual(out.records.length, 1);
  assert.strictEqual(out.records[0].netDeposits, '100');
  assert.strictEqual(out.records[0].deposits, 1);

  const calls = [];
  const client2 = makeClient({
    calls,
    logsByRange: new Map([[ '101:101', [] ]]),
  });
  const resumed = await runIndexer({
    client: client2,
    address: CONTRACT,
    fromBlock: 100n,
    toBlock: 101n,
    chunkSize: 1n,
    snapshotPath: snapPath,
  });
  assert.deepStrictEqual(calls.map((c) => ({ from: c.fromBlock, to: c.toBlock })), [
    { from: 101n, to: 101n },
  ]);
  const resumedOut = toSnapshot(resumed.records, resumed.nextBlock);
  assert.strictEqual(resumedOut.records[0].netDeposits, '100');
});

test('empty ranges advance cursor and persist snapshot', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  const snapPath = join(dir, 'snapshot.json');
  const client = makeClient({ logsByRange: new Map() });

  const { nextBlock } = await runIndexer({
    client,
    address: CONTRACT,
    fromBlock: 10n,
    toBlock: 12n,
    chunkSize: 1n,
    snapshotPath: snapPath,
  });

  assert.ok(nextBlock === 13n);
  const snap = await loadSnapshot(snapPath);
  assert.ok(snap.nextBlock === 13n);
});

test('missing env validation fails before RPC use', () => {
  assert.throws(
    () => readConfig({}),
    /missing env: RPC_URL, CONTRACT_ADDRESS, FROM_BLOCK, TO_BLOCK/
  );
  assert.throws(
    () => readConfig({ RPC_URL: 'http://localhost:8545', CONTRACT_ADDRESS: CONTRACT, FROM_BLOCK: '1' }),
    /missing env/
  );
});

test('readConfig uses RPC_URL from supplied env', () => {
  const config = readConfig({
    RPC_URL: 'http://example.invalid:8545',
    CONTRACT_ADDRESS: CONTRACT,
    FROM_BLOCK: '10',
    TO_BLOCK: '20',
  });
  assert.strictEqual(config.rpcUrl, 'http://example.invalid:8545');
  assert.strictEqual(config.contractAddress, CONTRACT);
  assert.strictEqual(config.fromBlock, 10n);
  assert.strictEqual(config.toBlock, 20n);
});
