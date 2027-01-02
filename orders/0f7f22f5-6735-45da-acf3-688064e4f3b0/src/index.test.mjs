import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyLog, scan, loadSnapshot, saveSnapshot, ATTESTED, REVOKED, keyOf, readConfig } from './index.mjs';
import { encodeEventTopics, encodeAbiParameters } from 'viem';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const attester = '0x1111111111111111111111111111111111111111';
const docHash = '0x' + 'ab'.repeat(32);
const contract = '0x2222222222222222222222222222222222222222';

function makeLog(eventName, args, txHash, logIndex, blockNumber) {
  const ev = eventName === 'Attested' ? ATTESTED : REVOKED;
  const topics = encodeEventTopics({ abi: [ev], eventName, args: { attester, docHash } });
  let data;
  if (eventName === 'Attested') {
    data = encodeAbiParameters([{ type: 'string' }, { type: 'uint64' }], [args.uri, args.expiresAt]);
  } else {
    data = encodeAbiParameters([{ type: 'uint64' }], [args.revokedAt]);
  }
  return { transactionHash: txHash, logIndex: BigInt(logIndex), blockNumber: BigInt(blockNumber), data, topics };
}

test('decode attested', () => {
  const log = makeLog('Attested', { uri: 'ipfs://x', expiresAt: 100n }, '0xaaa', 0, 1);
  const state = new Map();
  applyLog(state, log);
  const r = state.get(keyOf(attester, docHash));
  assert.equal(r.revoked, false);
  assert.equal(r.uri, 'ipfs://x');
  assert.equal(r.expiresAt, '100');
  assert.equal(r.attester, attester);
  assert.equal(r.docHash, docHash);
});

test('decode revoked', () => {
  const log = makeLog('Revoked', { revokedAt: 200n }, '0xbbb', 1, 2);
  const state = new Map();
  applyLog(state, log);
  const r = state.get(keyOf(attester, docHash));
  assert.equal(r.revoked, true);
  assert.equal(r.revokedAt, '200');
});

test('empty range scan', async () => {
  const client = { getChainId: async () => 11155111, getLogs: async () => [] };
  const res = await scan({ client, address: contract, fromBlock: 1n, toBlock: 5n });
  assert.equal(res.state.size, 0);
  assert.equal(res.nextBlock, 6n);
});

test('block-chunk pagination', async () => {
  // F1/F2: verifies block-chunk pagination boundaries with a mocked RPC client.
  const calls = [];
  const log = makeLog('Attested', { uri: 'ipfs://paged', expiresAt: 77n }, '0xccc', 0, 4);
  const client = {
    getChainId: async () => 11155111,
    getLogs: async ({ fromBlock, toBlock }) => {
      calls.push({ fromBlock, toBlock });
      if (fromBlock === 3n && toBlock === 4n) return [log];
      return [];
    }
  };
  const res = await scan({
    client,
    address: contract,
    fromBlock: 1n,
    toBlock: 5n,
    chunkSize: 2n
  });
  assert.deepEqual(calls, [
    { fromBlock: 1n, toBlock: 2n },
    { fromBlock: 3n, toBlock: 4n },
    { fromBlock: 5n, toBlock: 5n }
  ]);
  assert.equal(res.state.size, 1);
  assert.equal(res.nextBlock, 6n);
  const r = res.state.get(keyOf(attester, docHash));
  assert.equal(r.uri, 'ipfs://paged');
});

test('restart and dedup', async () => {
  const log = makeLog('Attested', { uri: 'ipfs://x', expiresAt: 100n }, '0xaaa', 0, 1);
  const client = { getChainId: async () => 11155111, getLogs: async () => [log, log] };
  const res = await scan({ client, address: contract, fromBlock: 1n, toBlock: 5n });
  assert.equal(res.state.size, 1);
});

test('partial failure rpc', async () => {
  const client = {
    getChainId: async () => 11155111,
    getLogs: async () => {
      throw new Error('rpc fail');
    }
  };
  await assert.rejects(
    () => scan({ client, address: contract, fromBlock: 1n, toBlock: 5n }),
    /rpc fail/
  );
});

test('snapshot roundtrip', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'idx-'));
  try {
    const path = join(dir, 'snap.json');
    const state = new Map();
    state.set(keyOf(attester, docHash), {
      attester,
      docHash,
      uri: 'u',
      expiresAt: '1',
      revoked: false,
      revokedAt: null,
      txHash: '0xaaa',
      logIndex: 0
    });
    await saveSnapshot(path, { nextBlock: '6', records: [...state.values()] });
    const loaded = await loadSnapshot(path);
    assert.equal(loaded.nextBlock, 6n);
    assert.equal(loaded.records.size, 1);
    const r = loaded.records.get(keyOf(attester, docHash));
    assert.equal(r.uri, 'u');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('missing env validation', async () => {
  await assert.rejects(
    async () => readConfig({ CONTRACT_ADDRESS: contract, FROM_BLOCK: '1', TO_BLOCK: '2' }),
    /missing env/
  );
  await assert.rejects(
    async () => readConfig({ RPC_URL: 'http://localhost:8545', FROM_BLOCK: '1', TO_BLOCK: '2' }),
    /missing env/
  );
  await assert.rejects(
    async () => readConfig({ RPC_URL: 'http://localhost:8545', CONTRACT_ADDRESS: contract, TO_BLOCK: '2' }),
    /missing env/
  );
  await assert.rejects(
    async () => readConfig({ RPC_URL: 'http://localhost:8545', CONTRACT_ADDRESS: contract, FROM_BLOCK: '1' }),
    /missing env/
  );
});
