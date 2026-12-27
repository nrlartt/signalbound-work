import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import {
  aggregateTransfers,
  buildTransferEvent,
  createFixtureClient,
  decodeTransferLog,
  loadSnapshot,
  scanTransfers,
} from '../src/cli.mjs';

import {
  ALICE,
  BOB,
  CAROL,
  FIXTURE_CHAIN_ID,
  FIXTURE_CONTRACT,
  FIXTURE_LOGS,
  FIXTURE_START_BLOCK,
  FIXTURE_TO_BLOCK,
  TX1,
  makeFixture,
  makeTransferLog,
} from './fixtures.mjs';

test('decodes a USDC Transfer log into a normalized record', () => {
  const event = buildTransferEvent();
  const record = decodeTransferLog(FIXTURE_LOGS[0], event, FIXTURE_CONTRACT);
  assert.equal(record.blockNumber, '12422200');
  assert.equal(record.transactionHash, TX1);
  assert.equal(record.logIndex, 0);
  assert.equal(record.from, ALICE);
  assert.equal(record.to, BOB);
  assert.equal(record.value, '1000000');
  assert.equal(record.id, `${TX1}:0`);
});

test('aggregates per-wallet inflows, outflows, and top counterparties', () => {
  const event = buildTransferEvent();
  const records = FIXTURE_LOGS.map((log) => decodeTransferLog(log, event, FIXTURE_CONTRACT));
  const wallets = aggregateTransfers(records, { topN: 5 });

  assert.equal(wallets[ALICE].outflow, '1500000');
  assert.equal(wallets[ALICE].inflow, '0');
  assert.equal(wallets[ALICE].net, '-1500000');
  assert.equal(wallets[ALICE].transferCount, 2);
  assert.equal(wallets[ALICE].topCounterparties[0].address, BOB);

  assert.equal(wallets[BOB].inflow, '1000000');
  assert.equal(wallets[BOB].outflow, '250000');
  assert.equal(wallets[BOB].net, '750000');

  assert.equal(wallets[CAROL].inflow, '750000');
  assert.equal(wallets[CAROL].outflow, '0');
  assert.equal(wallets[CAROL].net, '750000');
});

test('empty range advances cursor and persists snapshot', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'gs-indexer-'));
  try {
    const fixture = makeFixture({ logs: [] });
    const client = createFixtureClient(fixture);
    const snapshotPath = path.join(dir, 'snap.json');
    const result = await scanTransfers({
      client,
      address: FIXTURE_CONTRACT,
      startBlock: FIXTURE_START_BLOCK,
      toBlock: FIXTURE_TO_BLOCK,
      batchBlocks: 3n,
      reorgWindow: 0n,
      snapshotPath,
      expectedChainId: FIXTURE_CHAIN_ID,
      sleep: async () => {},
      retries: 0,
    });
    assert.equal(result.logsProcessed, 0);
    assert.equal(result.nextBlock, '12422211');
    const snap = JSON.parse(await readFile(snapshotPath, 'utf8'));
    assert.deepEqual(snap.records, []);
    assert.equal(snap.nextBlock, '12422211');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('restart resumes from snapshot without duplicating records', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'gs-indexer-'));
  try {
    const fixture = makeFixture();
    const client = createFixtureClient(fixture);
    const snapshotPath = path.join(dir, 'snap.json');
    const opts = {
      client,
      address: FIXTURE_CONTRACT,
      startBlock: FIXTURE_START_BLOCK,
      toBlock: FIXTURE_TO_BLOCK,
      batchBlocks: 2n,
      reorgWindow: 0n,
      snapshotPath,
      expectedChainId: FIXTURE_CHAIN_ID,
      sleep: async () => {},
      retries: 0,
    };
    const first = await scanTransfers(opts);
    assert.equal(first.logsProcessed, 3);
    const second = await scanTransfers(opts);
    assert.equal(second.logsProcessed, 3);
    const snap = JSON.parse(await readFile(snapshotPath, 'utf8'));
    assert.equal(snap.records.length, 3);
    const ids = new Set(snap.records.map((r) => r.id));
    assert.equal(ids.size, 3);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('duplicate logs are deduped by transaction hash and log index', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'gs-indexer-'));
  try {
    const duped = makeFixture({ logs: [FIXTURE_LOGS[0], FIXTURE_LOGS[0], FIXTURE_LOGS[1]] });
    const client = createFixtureClient(duped);
    const result = await scanTransfers({
      client,
      address: FIXTURE_CONTRACT,
      startBlock: FIXTURE_START_BLOCK,
      toBlock: FIXTURE_TO_BLOCK,
      batchBlocks: 10n,
      reorgWindow: 0n,
      snapshotPath: path.join(dir, 'snap.json'),
      expectedChainId: FIXTURE_CHAIN_ID,
      sleep: async () => {},
      retries: 0,
    });
    assert.equal(result.logsProcessed, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('retries transient RPC failures and completes scan', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'gs-indexer-'));
  try {
    const fixture = makeFixture();
    const base = createFixtureClient(fixture);
    let calls = 0;
    const client = {
      ...base,
      async getLogs(args) {
        calls += 1;
        if (calls === 1) {
          throw new Error('transient RPC error');
        }
        return base.getLogs(args);
      },
    };
    const result = await scanTransfers({
      client,
      address: FIXTURE_CONTRACT,
      startBlock: FIXTURE_START_BLOCK,
      toBlock: FIXTURE_TO_BLOCK,
      batchBlocks: 2n,
      reorgWindow: 0n,
      snapshotPath: path.join(dir, 'snap.json'),
      expectedChainId: FIXTURE_CHAIN_ID,
      sleep: async () => {},
      retries: 2,
    });
    assert.equal(result.logsProcessed, 3);
    assert.ok(calls > 1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('decode/partial failure does not advance cursor past last committed range', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'gs-indexer-'));
  try {
    const badLog = makeTransferLog({
      blockNumber: 12422203n,
      logIndex: 0,
      transactionHash: '0x' + '44'.repeat(32),
      from: ALICE,
      to: BOB,
      value: 1n,
    });
    // Corrupt data to force decode failure in the second batch.
    badLog.data = '0x1234';
    const fixture = makeFixture({
      logs: [FIXTURE_LOGS[0], badLog],
      toBlock: '12422205',
    });
    const client = createFixtureClient(fixture);
    const snapshotPath = path.join(dir, 'snap.json');

    await assert.rejects(
      () => scanTransfers({
        client,
        address: FIXTURE_CONTRACT,
        startBlock: FIXTURE_START_BLOCK,
        toBlock: 12422205n,
        batchBlocks: 2n,
        reorgWindow: 0n,
        snapshotPath,
        expectedChainId: FIXTURE_CHAIN_ID,
        sleep: async () => {},
        retries: 0,
      }),
      /./,
    );

    // First batch (12422200-12422201) was committed; bad batch (12422202-12422203) was not.
    const snap = await loadSnapshot(snapshotPath, {
      chainId: FIXTURE_CHAIN_ID,
      contract: FIXTURE_CONTRACT,
      startBlock: FIXTURE_START_BLOCK,
    });
    assert.equal(snap.records.length, 1);
    assert.equal(snap.records[0].blockNumber, '12422200');
    assert.equal(snap.nextBlock, '12422202');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
