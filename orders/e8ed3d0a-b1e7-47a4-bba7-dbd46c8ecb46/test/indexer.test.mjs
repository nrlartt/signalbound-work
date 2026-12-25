import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decodeInitializeLog, START_BLOCK, SEPOLIA_CHAIN_ID } from '../src/decode.mjs';
import { runScan, loadCursor, scanRange } from '../src/index.mjs';
import { makeLog } from './fixtures.mjs';

test('decodes Initialize log', () => {
  const record = decodeInitializeLog(makeLog());
  assert.equal(record.fee, 3000);
  assert.equal(record.tick, -10);
  assert.equal(record.poolId, '0x' + 'aa'.repeat(32));
});

test('empty range persists cursor', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  const client = {
    getChainId: async () => SEPOLIA_CHAIN_ID,
    getBlockNumber: async ({ blockTag } = {}) => 12408005n,
    getLogs: async () => []
  };
  await runScan(client, dir, 12408005, 0);
  assert.equal(await loadCursor(dir), 12408006n);
  await rm(dir, { recursive: true, force: true });
});

test('restart and duplicate logs are deduped', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  const log = makeLog();
  const client = {
    getChainId: async () => SEPOLIA_CHAIN_ID,
    getBlockNumber: async () => 12408000n,
    getLogs: async () => [log, log]
  };
  await runScan(client, dir, 12408000, 0);
  await runScan(client, dir, 12408000, 0);
  assert.equal(await loadCursor(dir), 12408001n);
  await rm(dir, { recursive: true, force: true });
});

test('rpc failure leaves cursor recoverable', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  const client = {
    getChainId: async () => SEPOLIA_CHAIN_ID,
    getBlockNumber: async () => 12408000n,
    getLogs: async () => {
      throw new Error('range too large');
    }
  };
  await assert.rejects(() => runScan(client, dir, 12408000, 0));
  assert.equal(await loadCursor(dir), START_BLOCK);
  await rm(dir, { recursive: true, force: true });
});

test('malformed log does not advance cursor (partial/decode failure)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  const badLog = makeLog({ data: '0x' });
  const client = {
    getChainId: async () => SEPOLIA_CHAIN_ID,
    getBlockNumber: async () => 12408000n,
    getLogs: async () => [badLog]
  };
  const records = new Map();
  const result = await scanRange(client, 12408000n, 12408000n, records, 0);
  assert.equal(result, 12408000n);
  assert.equal(records.size, 0);
  // Also verify runScan leaves persisted cursor unchanged.
  await runScan(client, dir, 12408000, 0);
  assert.equal(await loadCursor(dir), START_BLOCK);
  await rm(dir, { recursive: true, force: true });
});

test('provider range rejection splits chunk', async () => {
  const calls = [];
  const log = makeLog();
  const client = {
    getChainId: async () => SEPOLIA_CHAIN_ID,
    getBlockNumber: async () => 12408001n,
    getLogs: async ({ fromBlock, toBlock }) => {
      calls.push([fromBlock.toString(), toBlock.toString()]);
      if (fromBlock === 12408000n && toBlock === 12408001n) {
        throw new Error('range too large');
      }
      return [log];
    }
  };
  const records = new Map();
  const result = await scanRange(client, 12408000n, 12408001n, records, 0);
  assert.equal(result, 12408002n);
  assert.equal(records.size, 1);
  assert.ok(calls.length > 1);
  assert.deepEqual(calls[0], ['12408000', '12408001']);
});

test('default end uses finalized head (not latest)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  let finalizedCalled = false;
  let latestCalled = false;
  const client = {
    getChainId: async () => SEPOLIA_CHAIN_ID,
    getBlockNumber: async (opts) => {
      if (opts && opts.blockTag === 'finalized') {
        finalizedCalled = true;
        return 12408000n;
      }
      latestCalled = true;
      return 99999999n;
    },
    getLogs: async () => []
  };
  await runScan(client, dir, undefined, 0);
  assert.equal(finalizedCalled, true);
  assert.equal(latestCalled, false);
  await rm(dir, { recursive: true, force: true });
});
