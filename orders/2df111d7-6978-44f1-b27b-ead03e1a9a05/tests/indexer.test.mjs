import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { makeLog } from './fixtures.mjs';
import { loadSnapshot, saveSnapshot } from '../src/snapshot.mjs';
import { scanCheckedInEvents } from '../src/scan.mjs';
import { decodeCheckedInLog, aggregateCheckedIn } from '../src/decode.mjs';

function client(logs) {
  return {
    getChainId: async () => 11155111,
    getLogs: async () => logs
  };
}

test('decodes a CheckedIn log', () => {
  const decoded = decodeCheckedInLog(makeLog({ streak: 4, bestStreak: 5 }));
  assert.equal(decoded.address, '0x1111111111111111111111111111111111111111');
  assert.equal(decoded.streak, 4n);
  assert.equal(decoded.bestStreak, 5n);
});

test('empty range advances cursor', async () => {
  const result = await scanCheckedInEvents(client([]), { address: '0x9', fromBlock: 1n, toBlock: 5n });
  assert.equal(result.nextBlock, 6n);
  assert.equal(result.records.size, 0);
});

test('deduplicates duplicate logs', async () => {
  const log = makeLog();
  const result = await scanCheckedInEvents(client([log, log]), { address: '0x9', fromBlock: 1n, toBlock: 5n });
  const record = [...result.records.values()][0];
  assert.equal(record.count, '1');
});

test('restarts from persisted snapshot', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  const path = join(dir, 'state.json');
  const first = await scanCheckedInEvents(client([makeLog({ blockNumber: 2n })]), { address: '0x9', fromBlock: 1n, toBlock: 2n });
  await saveSnapshot(path, first);
  const loaded = await loadSnapshot(path);
  const second = await scanCheckedInEvents(client([]), { address: '0x9', fromBlock: 1n, toBlock: 5n, state: loaded });
  assert.equal(second.nextBlock, 6n);
  await rm(dir, { recursive: true, force: true });
});

test('partial decode failure leaves cursor unadvanced', async () => {
  const bad = makeLog();
  bad.data = '0x';
  await assert.rejects(() => scanCheckedInEvents(client([bad]), { address: '0x9', fromBlock: 1n, toBlock: 5n }));
});

test('missing env validation', async () => {
  const saved = {
    RPC_URL: process.env.RPC_URL,
    CONTRACT_ADDRESS: process.env.CONTRACT_ADDRESS,
    FROM_BLOCK: process.env.FROM_BLOCK,
    TO_BLOCK: process.env.TO_BLOCK
  };
  delete process.env.RPC_URL;
  delete process.env.CONTRACT_ADDRESS;
  delete process.env.FROM_BLOCK;
  delete process.env.TO_BLOCK;
  try {
    const { main } = await import('../src/index.mjs');
    await assert.rejects(() => main(), /RPC_URL, CONTRACT_ADDRESS, FROM_BLOCK, and TO_BLOCK are required/);
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test('block-chunk pagination aggregates across 1000-block ranges', async () => {
  const log1 = makeLog({
    address: '0x1111111111111111111111111111111111111111',
    streak: 2,
    bestStreak: 2,
    blockNumber: 500n,
    txHash: '0x' + '11'.repeat(32),
    logIndex: 0n
  });
  const log2 = makeLog({
    address: '0x2222222222222222222222222222222222222222',
    streak: 3,
    bestStreak: 4,
    blockNumber: 1500n,
    txHash: '0x' + '22'.repeat(32),
    logIndex: 0n
  });
  const calls = [];
  const c = {
    getChainId: async () => 11155111,
    getLogs: async ({ fromBlock, toBlock }) => {
      const key = `${fromBlock}:${toBlock}`;
      calls.push(key);
      const ranges = {
        '1:1000': [log1],
        '1001:2000': [log2]
      };
      return ranges[key] ?? [];
    }
  };
  const result = await scanCheckedInEvents(c, {
    address: '0x9999999999999999999999999999999999999999',
    fromBlock: 1n,
    toBlock: 2000n
  });
  assert.deepEqual(calls, ['1:1000', '1001:2000']);
  assert.equal(result.nextBlock, 2001n);
  assert.equal(result.records.size, 2);
  const r1 = result.records.get('0x1111111111111111111111111111111111111111');
  const r2 = result.records.get('0x2222222222222222222222222222222222222222');
  assert.equal(r1.count, '1');
  assert.equal(r1.latestStreak, '2');
  assert.equal(r1.bestStreak, '2');
  assert.equal(r2.count, '1');
  assert.equal(r2.latestStreak, '3');
  assert.equal(r2.bestStreak, '4');
});

test('aggregate converts persisted string fields (F1)', () => {
  const address = '0x1111111111111111111111111111111111111111';
  const records = new Map([
    [address, { address, latestStreak: '5', bestStreak: '7', count: '2' }]
  ]);
  aggregateCheckedIn(decodeCheckedInLog(makeLog({ address, streak: 3, bestStreak: 4 })), records);
  const record = records.get(address);
  assert.equal(record.count, '3');
  assert.equal(record.latestStreak, '3');
  assert.equal(record.bestStreak, '7');
});

test('bestStreak ignores decoded current streak (F2)', () => {
  const address = '0x1111111111111111111111111111111111111111';
  const records = new Map([
    [address, { address, latestStreak: '5', bestStreak: '7', count: '2' }]
  ]);
  aggregateCheckedIn(decodeCheckedInLog(makeLog({ address, streak: 10, bestStreak: 4 })), records);
  const record = records.get(address);
  assert.equal(record.bestStreak, '7');
  assert.equal(record.latestStreak, '10');
});

test('restart aggregates new logs over persisted string records (F1)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  const path = join(dir, 'state.json');
  const address = '0x1111111111111111111111111111111111111111';
  const first = await scanCheckedInEvents(client([
    makeLog({ address, streak: 2, bestStreak: 2, blockNumber: 2n, txHash: '0x' + '11'.repeat(32), logIndex: 0n })
  ]), { address: '0x9', fromBlock: 1n, toBlock: 2n });
  await saveSnapshot(path, first);
  const loaded = await loadSnapshot(path);
  const second = await scanCheckedInEvents(client([
    makeLog({ address, streak: 10, bestStreak: 3, blockNumber: 4n, txHash: '0x' + '22'.repeat(32), logIndex: 0n })
  ]), { address: '0x9', fromBlock: 1n, toBlock: 5n, state: loaded });
  const record = second.records.get(address);
  assert.equal(record.count, '2');
  assert.equal(record.latestStreak, '10');
  assert.equal(record.bestStreak, '3');
  await rm(dir, { recursive: true, force: true });
});
