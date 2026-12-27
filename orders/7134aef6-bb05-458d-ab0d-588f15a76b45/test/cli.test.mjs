import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  CHAIN_ID,
  CONTRACT,
  START_BLOCK,
  TRANSFER_TOPIC,
  decodeTransferLog,
  parseArgs,
  runScan
} from '../src/cli.mjs';
import {
  ADDR_DST,
  ADDR_DST2,
  ADDR_SRC,
  LOG_A,
  LOG_B,
  LOG_B_RANGE_2
} from './fixtures.mjs';

test('parseArgs accepts supported flags', () => {
  const args = parseArgs(['--max-block', '12423910', '--step', '500', '--mock-logs', 'logs.json']);
  assert.equal(args.maxBlock, 12423910n);
  assert.equal(args.step, 500n);
  assert.equal(args.mockLogs, 'logs.json');
});

test('decodeTransferLog decodes fixed-width ABI words', () => {
  const decoded = decodeTransferLog(LOG_A);
  assert.equal(decoded.blockNumber, 12423900n);
  assert.equal(decoded.transactionHash, `0x${'a'.repeat(64)}`);
  assert.equal(decoded.logIndex, '0x0');
  assert.equal(decoded.src, ADDR_SRC);
  assert.equal(decoded.dst, ADDR_DST);
  assert.equal(decoded.wad, 5n);
});

test('decodeTransferLog rejects unexpected topic', () => {
  const bad = { ...LOG_A, topics: ['0x1234', LOG_A.topics[1], LOG_A.topics[2]] };
  assert.throws(() => decodeTransferLog(bad), /unexpected event topic/);
});

test('runScan handles empty ranges and summarizes accounts from mock logs', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'weth-indexer-'));
  try {
    const mockPath = path.join(dir, 'logs.json');
    await writeFile(mockPath, JSON.stringify([LOG_A, LOG_B]), 'utf8');

    const result = await runScan({
      mockLogsPath: mockPath,
      startBlock: START_BLOCK,
      maxBlock: 12423905n,
      step: 2n,
      sleepFn: async () => {}
    });

    assert.equal(result.contract, CONTRACT);
    assert.equal(result.chainId, CHAIN_ID.toString());
    assert.equal(result.startBlock, '12423900');
    assert.equal(result.endBlock, '12423905');
    assert.equal(result.transfers, '2');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('runScan restarts from snapshot and avoids duplicate logs', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'weth-indexer-'));
  try {
    const mockPath = path.join(dir, 'logs.json');
    const snapshotPath = path.join(dir, 'snapshot.json');
    await writeFile(mockPath, JSON.stringify([LOG_A, LOG_B_RANGE_2]), 'utf8');

    await runScan({
      mockLogsPath: mockPath,
      startBlock: START_BLOCK,
      maxBlock: 12423904n,
      step: 5n,
      snapshotPath,
      sleepFn: async () => {}
    });

    const result = await runScan({
      mockLogsPath: mockPath,
      startBlock: START_BLOCK,
      maxBlock: 12423910n,
      step: 5n,
      snapshotPath,
      sleepFn: async () => {}
    });

    assert.equal(result.transfers, '2');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('runScan leaves committed snapshot recoverable after partial failure', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'weth-indexer-'));
  try {
    const snapshotPath = path.join(dir, 'snapshot.json');
    const client = {
      async request({ method }) {
        if (method === 'eth_chainId') return `0x${CHAIN_ID.toString(16)}`;
        if (method === 'eth_getBlockByNumber') return { number: '0xbebc20' };
        if (method === 'eth_getLogs') throw new Error('boom');
        throw new Error('unexpected method');
      }
    };

    await assert.rejects(
      () => runScan({ client, startBlock: START_BLOCK, maxBlock: 12423910n, step: 5n, snapshotPath, retries: 1, retryDelayMs: 0, sleepFn: async () => {} }),
      /boom/
    );

    const raw = await readFile(snapshotPath, 'utf8').catch(() => null);
    assert.equal(raw, null);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
