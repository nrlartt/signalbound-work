import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decodeLog, applyEvent, scanRange, buildSnapshot, validateEnv, runIndexer } from '../src/indexer.mjs';
import { ADDR, ADDR2, CONTRACT, BADGE, TX1, TX2, TX3, makeLog } from './fixtures.mjs';

test('decode log', () => {
  const log = makeLog('BadgeIssued', ADDR, BADGE, { metadata: 'm', issuedAt: 5n }, TX1, 0);
  const d = decodeLog(log);
  assert.equal(d.eventName, 'BadgeIssued');
  assert.equal(d.args.recipient.toLowerCase(), ADDR.toLowerCase());
  assert.equal(d.args.badgeId, BADGE);
  assert.equal(d.args.metadata, 'm');
  assert.equal(d.args.issuedAt, 5n);
});

test('empty range', async () => {
  const client = { getLogs: async () => [], getChainId: async () => 11155111 };
  const r = await scanRange(client, { address: CONTRACT, fromBlock: 1n, toBlock: 5n });
  assert.equal(r.state.size, 0);
  assert.equal(r.nextBlock, 6n);
});

test('duplicate logs dedup by txHash+logIndex', async () => {
  const log = makeLog('BadgeIssued', ADDR, BADGE, { metadata: 'm', issuedAt: 5n }, TX1, 0);
  const client = { getLogs: async () => [log, log], getChainId: async () => 11155111 };
  const r = await scanRange(client, { address: CONTRACT, fromBlock: 1n, toBlock: 5n });
  assert.equal(r.state.size, 1);
  const snap = buildSnapshot(r.state, r.nextBlock);
  assert.equal(snap.records.length, 1);
  assert.equal(snap.records[0].issuedAt, '5');
});

test('restart from cursor uses persisted snapshot', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  try {
    const path = join(dir, 'snap.json');
    const log = makeLog('BadgeIssued', ADDR, BADGE, { metadata: 'm', issuedAt: 5n }, TX1, 0);
    const client = { getLogs: async () => [log], getChainId: async () => 11155111 };
    const env = { RPC_URL: 'http://rpc.local', CONTRACT_ADDRESS: CONTRACT, FROM_BLOCK: '1', TO_BLOCK: '5' };
    const snap1 = await runIndexer(env, () => client, { cursorPath: path, chunkSize: 10n, retryDelay: 0 });
    assert.equal(snap1.records.length, 1);
    assert.equal(snap1.nextBlock, '6');

    // Second run should not require new logs and should preserve state.
    const client2 = { getLogs: async () => { throw new Error('should not fetch'); }, getChainId: async () => 11155111 };
    const snap2 = await runIndexer(env, () => client2, { cursorPath: path, chunkSize: 10n, retryDelay: 0 });
    assert.equal(snap2.records.length, 1);
    assert.equal(snap2.records[0].recipient, ADDR.toLowerCase());
    assert.equal(snap2.nextBlock, '6');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('partial failure (RPC error) surfaces and does not advance past failed chunk', async () => {
  let calls = 0;
  const client = {
    getLogs: async () => {
      calls++;
      if (calls === 1) throw new Error('rpc fail');
      return [];
    },
    getChainId: async () => 11155111
  };
  await assert.rejects(
    () => scanRange(client, { address: CONTRACT, fromBlock: 1n, toBlock: 5n, retryDelay: 0 }),
    /rpc fail/
  );
  assert.equal(calls, 1);
});

test('missing env validation', () => {
  assert.throws(() => validateEnv({}), /RPC_URL is required/);
  assert.throws(() => validateEnv({ RPC_URL: 'http://rpc.local' }), /CONTRACT_ADDRESS is required/);
  assert.throws(() => validateEnv({ RPC_URL: 'http://rpc.local', CONTRACT_ADDRESS: CONTRACT }), /FROM_BLOCK is required/);
  assert.throws(() => validateEnv({ RPC_URL: 'http://rpc.local', CONTRACT_ADDRESS: CONTRACT, FROM_BLOCK: '1' }), /TO_BLOCK is required/);
});

test('revoked badge updates state', () => {
  const state = new Map();
  const l1 = makeLog('BadgeIssued', ADDR, BADGE, { metadata: 'm', issuedAt: 5n }, TX1, 0);
  applyEvent(state, l1);
  const l2 = makeLog('BadgeRevoked', ADDR, BADGE, { revokedAt: 9n }, TX2, 1);
  applyEvent(state, l2);
  const rec = [...state.values()][0];
  assert.equal(rec.revokedAt, '9');
  assert.equal(rec.issuedAt, '5');
  const snap = buildSnapshot(state, 10n);
  assert.equal(snap.summary.active, 0);
  assert.equal(snap.summary.revoked, 1);
});

// F1 correction: pagination test scanning a range larger than one chunk.
test('paginated scan across multiple chunks (F1)', async () => {
  const log1 = makeLog('BadgeIssued', ADDR, BADGE, { metadata: 'm1', issuedAt: 5n }, TX1, 0);
  const log2 = makeLog('BadgeIssued', ADDR2, BADGE, { metadata: 'm2', issuedAt: 6n }, TX3, 1);
  let calls = 0;
  const seenRanges = [];
  const client = {
    getLogs: async ({ fromBlock, toBlock }) => {
      calls++;
      seenRanges.push({ fromBlock: fromBlock.toString(), toBlock: toBlock.toString() });
      if (fromBlock === 1n && toBlock === 3n) return [log1];
      if (fromBlock === 4n && toBlock === 6n) return [log2];
      return [];
    },
    getChainId: async () => 11155111
  };
  const r = await scanRange(client, { address: CONTRACT, fromBlock: 1n, toBlock: 6n, chunkSize: 3n });
  assert.equal(calls, 2);
  assert.deepEqual(seenRanges, [
    { fromBlock: '1', toBlock: '3' },
    { fromBlock: '4', toBlock: '6' }
  ]);
  assert.equal(r.state.size, 2);
  assert.equal(r.nextBlock, 7n);
  const snap = buildSnapshot(r.state, r.nextBlock);
  assert.equal(snap.records.length, 2);
  assert.equal(snap.summary.total, 2);
  assert.equal(snap.summary.active, 2);
  assert.equal(snap.summary.revoked, 0);
});
