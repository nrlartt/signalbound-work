import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  decodeWithdrawal,
  runIndexer,
  scanRange,
  loadSnapshot,
  WETH_ADDRESS,
  WITHDRAWAL_EVENT,
  EXPECTED_CHAIN_ID
} from '../src/index.mjs';
import { makeLog } from '../src/fixtures.mjs';

function fakeClient({ logsByRange = {}, chainId = EXPECTED_CHAIN_ID, head = 100n }) {
  return {
    getChainId: async () => chainId,
    getBlockNumber: async () => head,
    getLogs: async ({ fromBlock, toBlock, address, event }) => {
      if (address.toLowerCase() !== WETH_ADDRESS.toLowerCase()) {
        throw new Error('wrong address');
      }
      if (!event || event.name !== 'Withdrawal') {
        throw new Error('wrong event');
      }
      const key = `${fromBlock.toString()}-${toBlock.toString()}`;
      const entry = logsByRange[key];
      if (entry instanceof Error) throw entry;
      if (typeof entry === 'function') return entry({ fromBlock, toBlock });
      return entry || [];
    }
  };
}

test('decoding: decodes Withdrawal log src and wad', () => {
  const src = '0x1111111111111111111111111111111111111111';
  const wad = 5000000000000000000n;
  const log = makeLog({
    src,
    wad,
    blockNumber: 42n,
    logIndex: 3n,
    transactionHash: '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
  });

  const decoded = decodeWithdrawal(log);
  assert.equal(decoded.src.toLowerCase(), src.toLowerCase());
  assert.equal(decoded.wad, wad);
  assert.ok(decoded.wad > 0n);
});

test('empty range returns no entries', async () => {
  const client = fakeClient({ logsByRange: {} });
  const result = await runIndexer({ client, startBlock: 0n, endBlock: 5n, windowSize: 10n });
  assert.deepEqual(result, []);
});

test('groups by src, sums wad with BigInt, orders by total desc', async () => {
  const srcA = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
  const srcB = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
  const logs = [
    makeLog({ src: srcA, wad: 100n, blockNumber: 1n, logIndex: 0n, transactionHash: '0x0101010101010101010101010101010101010101010101010101010101010101' }),
    makeLog({ src: srcB, wad: 300n, blockNumber: 1n, logIndex: 1n, transactionHash: '0x0101010101010101010101010101010101010101010101010101010101010101' }),
    makeLog({ src: srcA, wad: 50n, blockNumber: 2n, logIndex: 0n, transactionHash: '0x0202020202020202020202020202020202020202020202020202020202020202' })
  ];
  const client = fakeClient({ logsByRange: { '1-2': logs } });
  const result = await runIndexer({ client, startBlock: 1n, endBlock: 2n, windowSize: 10n });

  assert.equal(result.length, 2);
  assert.equal(result[0].src.toLowerCase(), srcB.toLowerCase());
  assert.equal(result[0].withdrawals, 1);
  assert.equal(result[0].totalWad, '300');
  assert.equal(result[1].src.toLowerCase(), srcA.toLowerCase());
  assert.equal(result[1].withdrawals, 2);
  assert.equal(result[1].totalWad, '150');
});

test('restart: resumes from snapshot cursor without reprocessing committed range', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'weth-indexer-'));
  const snapshotPath = path.join(dir, 'snapshot.json');
  try {
    const src = '0x1111111111111111111111111111111111111111';
    const log1 = makeLog({ src, wad: 10n, blockNumber: 1n, logIndex: 0n, transactionHash: '0x1010101010101010101010101010101010101010101010101010101010101010' });
    const log2 = makeLog({ src, wad: 20n, blockNumber: 6n, logIndex: 0n, transactionHash: '0x2020202020202020202020202020202020202020202020202020202020202020' });

    const client1 = fakeClient({ logsByRange: { '0-4': [log1], '5-5': [] } });
    const first = await runIndexer({ client: client1, startBlock: 0n, endBlock: 5n, windowSize: 5n, snapshotPath });
    assert.equal(first.length, 1);
    assert.equal(first[0].withdrawals, 1);
    assert.equal(first[0].totalWad, '10');

    const client2 = fakeClient({
      logsByRange: {
        '0-4': [log1],
        '5-5': [],
        '6-10': [log2]
      }
    });
    const second = await runIndexer({ client: client2, startBlock: 0n, endBlock: 10n, windowSize: 5n, snapshotPath });
    assert.equal(second.length, 1);
    assert.equal(second[0].withdrawals, 2);
    assert.equal(second[0].totalWad, '30');

    const saved = JSON.parse(await readFile(snapshotPath, 'utf8'));
    assert.equal(saved.nextBlock, '11');
    assert.equal(saved.records.length, 1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('duplicate logs are not double-counted', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'weth-indexer-'));
  const snapshotPath = path.join(dir, 'snapshot.json');
  try {
    const src = '0x2222222222222222222222222222222222222222';
    const log = makeLog({
      src,
      wad: 7n,
      blockNumber: 3n,
      logIndex: 1n,
      transactionHash: '0x3333333333333333333333333333333333333333333333333333333333333333'
    });
    const client = fakeClient({ logsByRange: { '0-5': [log, log] } });
    const result = await runIndexer({ client, startBlock: 0n, endBlock: 5n, windowSize: 10n, snapshotPath });
    assert.equal(result.length, 1);
    assert.equal(result[0].withdrawals, 1);
    assert.equal(result[0].totalWad, '7');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('partial failure: window too large is split and retried; unrecoverable error is surfaced', async () => {
  const src = '0x3333333333333333333333333333333333333333';
  const log = makeLog({
    src,
    wad: 9n,
    blockNumber: 1n,
    logIndex: 0n,
    transactionHash: '0x4444444444444444444444444444444444444444444444444444444444444444'
  });

  const client = fakeClient({
    logsByRange: {
      '0-3': new Error('block range too large'),
      '0-1': [log],
      '2-3': []
    }
  });
  const result = await runIndexer({ client, startBlock: 0n, endBlock: 3n, windowSize: 4n });
  assert.equal(result.length, 1);
  assert.equal(result[0].src.toLowerCase(), src.toLowerCase());
  assert.equal(result[0].withdrawals, 1);
  assert.equal(result[0].totalWad, '9');

  const badClient = fakeClient({ logsByRange: { '5-5': new Error('rpc unavailable') } });
  await assert.rejects(
    () => runIndexer({ client: badClient, startBlock: 5n, endBlock: 5n, windowSize: 1n }),
    /rpc unavailable/
  );
});

test('partial failure leaves last committed snapshot recoverable', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'weth-indexer-'));
  const snapshotPath = path.join(dir, 'snapshot.json');
  try {
    const src = '0x4444444444444444444444444444444444444444';
    const log1 = makeLog({
      src,
      wad: 1n,
      blockNumber: 1n,
      logIndex: 0n,
      transactionHash: '0x5555555555555555555555555555555555555555555555555555555555555555'
    });
    const client = fakeClient({
      logsByRange: {
        '0-1': [log1],
        '2-3': new Error('rpc unavailable')
      }
    });

    await assert.rejects(
      () => runIndexer({ client, startBlock: 0n, endBlock: 3n, windowSize: 2n, snapshotPath }),
      /rpc unavailable/
    );

    const saved = await loadSnapshot(snapshotPath);
    assert.equal(saved.nextBlock, 2n);
    assert.equal(saved.records.size, 1);
    const record = saved.records.get(src);
    assert.equal(record.withdrawals, 1);
    assert.equal(record.totalWad, 1n);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('rejects on chainId mismatch', async () => {
  const client = fakeClient({ chainId: 1, logsByRange: {} });
  await assert.rejects(
    () => runIndexer({ client, startBlock: 0n, endBlock: 0n, windowSize: 1n }),
    /Unexpected chainId/
  );
});
