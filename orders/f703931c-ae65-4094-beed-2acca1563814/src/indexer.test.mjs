import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  scanRange,
  runIndexer,
  EXPECTED_CHAIN_ID,
} from './indexer.mjs';
import {
  OWNER_A,
  OWNER_D,
  SPENDER_B,
  SPENDER_C,
  TX1,
  TX2,
  TX3,
  TX4,
  makeApprovalLog,
} from './fixtures.mjs';

function makeMockClient({ chainId = EXPECTED_CHAIN_ID, logsByRange = {}, failOnceKeys = new Set() }) {
  const calls = [];
  const failures = new Map();
  return {
    calls,
    async getChainId() {
      return chainId;
    },
    async getLogs({ fromBlock, toBlock }) {
      const key = `${fromBlock.toString()}-${toBlock.toString()}`;
      calls.push(key);
      if (failOnceKeys.has(key)) {
        const n = (failures.get(key) || 0) + 1;
        failures.set(key, n);
        if (n === 1) {
          throw new Error('simulated RPC failure');
        }
      }
      return (logsByRange[key] || []).map((l) => ({ ...l }));
    },
  };
}

test('decodes Approval logs into structured records', async () => {
  const log = makeApprovalLog({
    owner: OWNER_A,
    spender: SPENDER_B,
    value: 123456789n,
    blockNumber: 100n,
    logIndex: 2,
    transactionHash: TX1,
  });
  const client = makeMockClient({ logsByRange: { '100-100': [log] } });
  const records = await scanRange(client, 100n, 100n);
  assert.equal(records.length, 1);
  assert.equal(records[0].owner.toLowerCase(), OWNER_A.toLowerCase());
  assert.equal(records[0].spender.toLowerCase(), SPENDER_B.toLowerCase());
  assert.equal(records[0].value, 123456789n);
  assert.equal(records[0].blockNumber, 100n);
  assert.equal(records[0].logIndex, 2n);
  assert.equal(records[0].transactionHash, TX1);
});

test('empty range produces no records and advances cursor', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'indexer-empty-'));
  const cursorPath = join(dir, 'cursor.json');
  const client = makeMockClient({ logsByRange: { '50-50': [] } });
  const result = await runIndexer({
    rpcUrl: 'mock-rpc',
    startBlock: '50',
    endBlock: '50',
    cursorPath,
    clientFactory: () => client,
    windowSize: 1n,
    delayMs: 0,
  });
  assert.deepEqual(result, []);
  const saved = JSON.parse(await readFile(cursorPath, 'utf8'));
  assert.equal(saved.nextBlock, '51');
  assert.deepEqual(saved.records, []);
});

test('restart resumes from cursor without re-scanning committed range', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'indexer-restart-'));
  const cursorPath = join(dir, 'cursor.json');
  const log1 = makeApprovalLog({
    owner: OWNER_A,
    spender: SPENDER_B,
    value: 500n,
    blockNumber: 10n,
    logIndex: 0,
    transactionHash: TX1,
  });
  const log2 = makeApprovalLog({
    owner: OWNER_A,
    spender: SPENDER_B,
    value: 700n,
    blockNumber: 11n,
    logIndex: 0,
    transactionHash: TX2,
  });

  const client1 = makeMockClient({ logsByRange: { '10-10': [log1] } });
  const first = await runIndexer({
    rpcUrl: 'mock-rpc',
    startBlock: '10',
    endBlock: '10',
    cursorPath,
    clientFactory: () => client1,
    windowSize: 1n,
    delayMs: 0,
  });
  assert.equal(first.length, 1);
  assert.equal(first[0].allowance, '500');
  assert.equal(first[0].blockNumber, '10');

  const client2 = makeMockClient({ logsByRange: { '11-11': [log2] } });
  const second = await runIndexer({
    rpcUrl: 'mock-rpc',
    startBlock: '10',
    endBlock: '11',
    cursorPath,
    clientFactory: () => client2,
    windowSize: 1n,
    delayMs: 0,
  });
  assert.deepEqual(client2.calls, ['11-11']);
  assert.equal(second.length, 1);
  assert.equal(second[0].allowance, '700');
  assert.equal(second[0].blockNumber, '11');
});

test('duplicate logs keep the most recent allowance per owner/spender pair', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'indexer-dup-'));
  const cursorPath = join(dir, 'cursor.json');
  const older = makeApprovalLog({
    owner: OWNER_A,
    spender: SPENDER_B,
    value: 100n,
    blockNumber: 20n,
    logIndex: 0,
    transactionHash: TX1,
  });
  const newer = makeApprovalLog({
    owner: OWNER_A,
    spender: SPENDER_B,
    value: 200n,
    blockNumber: 20n,
    logIndex: 1,
    transactionHash: TX2,
  });
  const newerDup = makeApprovalLog({
    owner: OWNER_A,
    spender: SPENDER_B,
    value: 200n,
    blockNumber: 20n,
    logIndex: 1,
    transactionHash: TX2,
  });
  const otherPair = makeApprovalLog({
    owner: OWNER_D,
    spender: SPENDER_C,
    value: 0n,
    blockNumber: 20n,
    logIndex: 2,
    transactionHash: TX3,
  });

  const client = makeMockClient({ logsByRange: { '20-20': [older, newer, newerDup, otherPair] } });
  const result = await runIndexer({
    rpcUrl: 'mock-rpc',
    startBlock: '20',
    endBlock: '20',
    cursorPath,
    clientFactory: () => client,
    windowSize: 1n,
    delayMs: 0,
  });

  assert.equal(result.length, 1);
  assert.equal(result[0].owner.toLowerCase(), OWNER_A.toLowerCase());
  assert.equal(result[0].spender.toLowerCase(), SPENDER_B.toLowerCase());
  assert.equal(result[0].allowance, '200');
  assert.equal(result[0].blockNumber, '20');
});

test('partial RPC failure retries and succeeds without duplicating committed state', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'indexer-retry-'));
  const cursorPath = join(dir, 'cursor.json');
  const log = makeApprovalLog({
    owner: OWNER_A,
    spender: SPENDER_B,
    value: 999n,
    blockNumber: 30n,
    logIndex: 0,
    transactionHash: TX4,
  });
  const client = makeMockClient({
    logsByRange: { '30-30': [log] },
    failOnceKeys: new Set(['30-30']),
  });
  const result = await runIndexer({
    rpcUrl: 'mock-rpc',
    startBlock: '30',
    endBlock: '30',
    cursorPath,
    clientFactory: () => client,
    windowSize: 1n,
    delayMs: 0,
  });
  assert.equal(result.length, 1);
  assert.equal(result[0].allowance, '999');
  assert.deepEqual(client.calls, ['30-30', '30-30']);
});

test('partial failure leaves cursor at last committed range', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'indexer-partial-'));
  const cursorPath = join(dir, 'cursor.json');
  const log1 = makeApprovalLog({
    owner: OWNER_A,
    spender: SPENDER_B,
    value: 111n,
    blockNumber: 40n,
    logIndex: 0,
    transactionHash: TX1,
  });
  const client = {
    async getChainId() {
      return EXPECTED_CHAIN_ID;
    },
    async getLogs({ fromBlock, toBlock }) {
      const key = `${fromBlock.toString()}-${toBlock.toString()}`;
      if (key === '40-40') return [log1];
      if (key === '41-41') throw new Error('rpc unavailable');
      return [];
    },
  };

  await assert.rejects(
    () =>
      runIndexer({
        rpcUrl: 'mock-rpc',
        startBlock: '40',
        endBlock: '41',
        cursorPath,
        clientFactory: () => client,
        windowSize: 1n,
        retries: 1,
        delayMs: 0,
      }),
    /rpc unavailable/
  );

  const saved = JSON.parse(await readFile(cursorPath, 'utf8'));
  assert.equal(saved.nextBlock, '41');
  assert.equal(saved.records.length, 1);
  assert.equal(saved.records[0].allowance, '111');
});
