import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  CHAIN_ID,
  DEFAULT_START_BLOCK,
  USDC_ADDRESS,
  applyTransfer,
  createReplayClient,
  decodeTransferLog,
  loadSnapshot,
  normalizeSnapshot,
  scanTransfers,
} from '../src/indexer.mjs';
import { ADDRESS_A, ADDRESS_B, CHAIN_ID as FX_CHAIN_ID, LOG_1, LOG_2, START_BLOCK, USDC_ADDRESS as FX_USDC } from './fixtures.mjs';

function makeReplay(logs, finalizedBlockNumber) {
  return {
    chainId: FX_CHAIN_ID,
    finalizedBlockNumber: finalizedBlockNumber.toString(),
    logs,
  };
}

test('decodes a Transfer log', () => {
  const decoded = decodeTransferLog(LOG_1);
  assert.equal(decoded.from, ADDRESS_A);
  assert.equal(decoded.to, ADDRESS_B);
  assert.equal(decoded.value, 1000000n);
});

test('restart resumes from snapshot cursor', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'uyuni-'));
  const snapshotPath = path.join(dir, 'snap.json');
  const replay = makeReplay([LOG_1, LOG_2], 12433401n);
  const client = createReplayClient(replay);
  await scanTransfers({ client, chainId: CHAIN_ID, address: USDC_ADDRESS, startBlock: DEFAULT_START_BLOCK, range: 1n, snapshotPath, retries: 0, delayMs: 0 });
  const second = await scanTransfers({ client, chainId: CHAIN_ID, address: USDC_ADDRESS, startBlock: DEFAULT_START_BLOCK, range: 1n, snapshotPath, retries: 0, delayMs: 0 });
  assert.equal(second.report.transferCount, 2);
  await rm(dir, { recursive: true, force: true });
});

test('duplicate logs are not double counted', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'uyuni-'));
  const snapshotPath = path.join(dir, 'snap.json');
  const replay = makeReplay([LOG_1, { ...LOG_1 }], 12433400n);
  const client = createReplayClient(replay);
  const { report } = await scanTransfers({ client, chainId: CHAIN_ID, address: USDC_ADDRESS, startBlock: DEFAULT_START_BLOCK, range: 10n, snapshotPath, retries: 0, delayMs: 0 });
  assert.equal(report.transferCount, 1);
  await rm(dir, { recursive: true, force: true });
});

test('partial RPC failure leaves last committed range recoverable', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'uyuni-'));
  const snapshotPath = path.join(dir, 'snap.json');
  let calls = 0;
  const client = {
    async getChainId() { return CHAIN_ID; },
    async getBlock() { return { number: 12433401n }; },
    async getLogs({ fromBlock }) {
      calls += 1;
      if (calls === 2) throw new Error('transient boom');
      return fromBlock === 12433400n ? [LOG_1] : [LOG_2];
    },
  };
  await assert.rejects(() => scanTransfers({ client, chainId: CHAIN_ID, address: USDC_ADDRESS, startBlock: DEFAULT_START_BLOCK, range: 1n, snapshotPath, retries: 0, delayMs: 0 }));
  const snap = await loadSnapshot(snapshotPath);
  assert.equal(snap.nextBlock, '12433401');
  await rm(dir, { recursive: true, force: true });
});

test('empty range advances cursor', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'uyuni-'));
  const snapshotPath = path.join(dir, 'snap.json');
  const replay = makeReplay([], 12433400n);
  const client = createReplayClient(replay);
  const { snapshot } = await scanTransfers({ client, chainId: CHAIN_ID, address: USDC_ADDRESS, startBlock: DEFAULT_START_BLOCK, range: 10n, snapshotPath, retries: 0, delayMs: 0 });
  assert.equal(snapshot.nextBlock, '12433401');
  await rm(dir, { recursive: true, force: true });
});
