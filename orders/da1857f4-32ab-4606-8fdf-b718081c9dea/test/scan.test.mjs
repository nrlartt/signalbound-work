import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scanRange, loadCursor, saveSnapshot, recordId, START_BLOCK } from '../src/index.mjs';
import { encodeEventTopics, encodeAbiParameters } from 'viem';
import { parseAbiItem } from 'viem';

const event = parseAbiItem('event Approval(address indexed owner, address indexed spender, uint256 value)');

function makeLog(value, logIndex = 0n) {
  const owner = '0x1111111111111111111111111111111111111111';
  const spender = '0x2222222222222222222222222222222222222222';
  const topics = encodeEventTopics({ abi: [event], args: { owner, spender } });
  const data = encodeAbiParameters([{ type: 'uint256' }], [value]);
  return { blockNumber: 12414000n, transactionHash: '0x' + 'ab'.repeat(32), logIndex, data, topics };
}

test('scanRange divides wide spans', async () => {
  const calls = [];
  const client = { async getLogs({ fromBlock, toBlock }) { calls.push([fromBlock, toBlock]); return []; } };
  await scanRange(client, 12414000n, 12414000n + 4000n, () => {});
  assert.ok(calls.every(([a, b]) => b - a + 1n <= 2000n));
  assert.ok(calls.length >= 2);
});

test('scanRange retries then succeeds', async () => {
  let attempts = 0;
  const client = { async getLogs() { attempts++; if (attempts < 3) throw new Error('transient'); return [makeLog(7n)]; } };
  const records = [];
  await scanRange(client, 12414000n, 12414000n, (r) => records.push(r));
  assert.equal(records.length, 1);
  assert.equal(attempts, 3);
});

test('scanRange rejects after retries exhausted', async () => {
  const client = { async getLogs() { throw new Error('boom'); } };
  await assert.rejects(() => scanRange(client, 12414000n, 12414000n, () => {}), /boom/);
});

test('duplicate logs are deduplicated by record id', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  try {
    const records = new Map();
    const r = { blockNumber: 1, txHash: '0x' + 'ab'.repeat(32), logIndex: 0, owner: '0x1', spender: '0x2', rawValue: '5', isRevoke: false };
    records.set(recordId(r), r);
    records.set(recordId(r), r);
    await saveSnapshot(dir, 12414001n, records);
    const loaded = await loadCursor(join(dir, 'cursor.json'));
    assert.equal(loaded.records.size, 1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('cursor restarts from persisted next block', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  try {
    const records = new Map();
    await saveSnapshot(dir, 12414005n, records);
    const loaded = await loadCursor(join(dir, 'cursor.json'));
    assert.equal(loaded.nextBlock, 12414005n);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
