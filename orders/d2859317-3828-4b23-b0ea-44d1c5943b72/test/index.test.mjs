import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { decodeApprovalLog, formatUsdc6 } from '../src/decode.mjs';
import {
  fetchLogsAdaptive,
  scanApprovals,
  withRetries
} from '../src/scanner.mjs';
import {
  ANCHOR_BLOCK,
  CHAIN_ID_SEPOLIA,
  LOG_1,
  LOG_2,
  LOG_3_REVOKE,
  LOG_4,
  OWNER_A,
  OWNER_B,
  SPENDER_X,
  SPENDER_Y,
  USDC_SEPOLIA,
  APPROVAL_EVENT,
  makeStubClient
} from './fixtures.mjs';

async function makeTempDir() {
  return mkdtemp(path.join(os.tmpdir(), 'ozone-indexer-'));
}

function readNdjson(content) {
  return content.trim() === '' ? [] : content.trim().split('\n').map((line) => JSON.parse(line));
}

test('decodeApprovalLog decodes a fixed Approval log and formats USDC decimals', () => {
  const decoded = decodeApprovalLog(LOG_1);
  assert.equal(decoded.blockNumber, '12416000');
  assert.equal(decoded.txHash, '0x1111111111111111111111111111111111111111111111111111111111111111');
  assert.equal(decoded.logIndex, '0');
  assert.equal(decoded.owner, OWNER_A);
  assert.equal(decoded.spender, SPENDER_X);
  assert.equal(decoded.rawValue, '1000000');
  assert.equal(decoded.usdc6Decimal, '1.000000');
  assert.equal(decoded.isRevoke, false);
  assert.equal(formatUsdc6(0n), '0.000000');
  assert.equal(formatUsdc6(123456789n), '123.456789');
});

test('decodeApprovalLog marks zero-value approvals as revokes', () => {
  const decoded = decodeApprovalLog(LOG_3_REVOKE);
  assert.equal(decoded.isRevoke, true);
  assert.equal(decoded.rawValue, '0');
  assert.equal(decoded.usdc6Decimal, '0.000000');
});

test('scanApprovals scans empty ranges, writes outputs, and persists atomic snapshot', async () => {
  const outputDir = await makeTempDir();
  const client = makeStubClient({
    finalizedBlock: 12418000n,
    logsByRange: {
      '12416000:12418000': []
    }
  });

  const result = await scanApprovals({
    client,
    outputDir,
    expectedChainId: CHAIN_ID_SEPOLIA,
    address: USDC_SEPOLIA,
    anchorBlock: ANCHOR_BLOCK,
    endBlock: 12418000n,
    maxBlockRange: 2000n,
    reorgWindow: 0n,
    baseDelayMs: 1,
    sleepFn: async () => {}
  });

  assert.equal(result.recordCount, 0);
  assert.equal(result.nextBlock, '12418001');
  const snapshot = JSON.parse(await readFile(path.join(outputDir, 'snapshot.json'), 'utf8'));
  assert.equal(snapshot.nextBlock, '12418001');
  assert.deepEqual(snapshot.records, []);
  const allowances = readNdjson(await readFile(path.join(outputDir, 'allowances.ndjson'), 'utf8'));
  assert.deepEqual(allowances, []);
  const spenderCounts = JSON.parse(await readFile(path.join(outputDir, 'spender-counts.json'), 'utf8'));
  assert.deepEqual(spenderCounts, []);
  const topOwners = JSON.parse(await readFile(path.join(outputDir, 'top-owners.json'), 'utf8'));
  assert.deepEqual(topOwners, []);
});

test('scanApprovals deduplicates duplicate logs in one scan (F1)', async () => {
  const outputDir = await makeTempDir();
  const client = makeStubClient({
    finalizedBlock: 12416010n,
    logsByRange: {
      '12416000:12416010': [LOG_1, LOG_1, LOG_2]
    }
  });

  const result = await scanApprovals({
    client,
    outputDir,
    expectedChainId: CHAIN_ID_SEPOLIA,
    address: USDC_SEPOLIA,
    anchorBlock: ANCHOR_BLOCK,
    endBlock: 12416010n,
    maxBlockRange: 2000n,
    reorgWindow: 0n,
    baseDelayMs: 1,
    sleepFn: async () => {}
  });

  assert.equal(result.recordCount, 2);
  const allowances = readNdjson(await readFile(path.join(outputDir, 'allowances.ndjson'), 'utf8'));
  assert.equal(allowances.length, 2);
  assert.deepEqual(allowances.map((r) => r.txHash), [LOG_1.transactionHash, LOG_2.transactionHash]);
  const spenderCounts = JSON.parse(await readFile(path.join(outputDir, 'spender-counts.json'), 'utf8'));
  assert.deepEqual(spenderCounts, [{ spender: SPENDER_X, count: '2' }]);
});

test('scanApprovals resumes from saved snapshot without duplicating records (F1)', async () => {
  const outputDir = await makeTempDir();
  const client1 = makeStubClient({
    finalizedBlock: 12416010n,
    logsByRange: {
      '12416000:12416001': [LOG_1],
      '12416002:12416003': []
    }
  });

  const first = await scanApprovals({
    client: client1,
    outputDir,
    expectedChainId: CHAIN_ID_SEPOLIA,
    address: USDC_SEPOLIA,
    anchorBlock: ANCHOR_BLOCK,
    endBlock: 12416003n,
    maxBlockRange: 2n,
    reorgWindow: 0n,
    baseDelayMs: 1,
    sleepFn: async () => {}
  });
  assert.equal(first.recordCount, 1);
  assert.equal(first.nextBlock, '12416004');

  const client2 = makeStubClient({
    finalizedBlock: 12416010n,
    logsByRange: {
      '12416004:12416005': [LOG_2],
      '12416006:12416007': []
    }
  });

  const second = await scanApprovals({
    client: client2,
    outputDir,
    expectedChainId: CHAIN_ID_SEPOLIA,
    address: USDC_SEPOLIA,
    anchorBlock: ANCHOR_BLOCK,
    endBlock: 12416007n,
    maxBlockRange: 2n,
    reorgWindow: 0n,
    baseDelayMs: 1,
    sleepFn: async () => {}
  });

  assert.equal(second.recordCount, 2);
  assert.equal(second.nextBlock, '12416008');
  const allowances = readNdjson(await readFile(path.join(outputDir, 'allowances.ndjson'), 'utf8'));
  assert.equal(allowances.length, 2);
  assert.deepEqual(allowances.map((r) => r.blockNumber), ['12416000', '12416005']);
  // Resume should not re-scan the already committed first range.
  const scannedRanges = client2.calls.filter((c) => c.method === 'getLogs').map((c) => `${c.fromBlock}:${c.toBlock}`);
  assert.deepEqual(scannedRanges, ['12416004:12416005', '12416006:12416007']);
});

test('fetchLogsAdaptive halves oversized windows and merges results (F2)', async () => {
  const oversized = new Error('query returned more than 10000 results');
  const client = makeStubClient({
    finalizedBlock: 12416010n,
    logsByRange: {
      '12416000:12416001': () => { throw oversized; },
      '12416000:12416000': [LOG_1],
      '12416001:12416001': [LOG_2]
    }
  });

  const logs = await fetchLogsAdaptive(client, {
    address: USDC_SEPOLIA,
    event: APPROVAL_EVENT,
    fromBlock: 12416000n,
    toBlock: 12416001n
  }, { maxRetries: 0, baseDelayMs: 1, sleepFn: async () => {} });

  assert.equal(logs.length, 2);
  assert.deepEqual(
    client.calls.filter((c) => c.method === 'getLogs').map((c) => `${c.fromBlock}:${c.toBlock}`),
    ['12416000:12416001', '12416000:12416000', '12416001:12416001']
  );
});

test('withRetries retries transient RPC errors with exponential backoff (F2)', async () => {
  const sleeps = [];
  let attempts = 0;
  const result = await withRetries(async () => {
    attempts += 1;
    if (attempts < 3) {
      throw new Error('429 rate limit');
    }
    return 'ok';
  }, {
    maxRetries: 3,
    baseDelayMs: 7,
    sleepFn: async (ms) => { sleeps.push(ms); }
  });

  assert.equal(result, 'ok');
  assert.equal(attempts, 3);
  assert.deepEqual(sleeps, [7, 14]);
});

test('scanApprovals retries transient RPC errors and applies adaptive halving (F2)', async () => {
  const outputDir = await makeTempDir();
  const sleeps = [];
  const oversized = new Error('block range is too wide');
  const client = makeStubClient({
    finalizedBlock: 12416001n,
    logsByRange: {
      '12416000:12416001': () => { throw oversized; },
      '12416000:12416000': [LOG_1],
      '12416001:12416001': []
    },
    failOnce: {
      fromBlock: 12416000n,
      toBlock: 12416000n,
      error: new Error('timeout while fetching logs')
    }
  });

  const result = await scanApprovals({
    client,
    outputDir,
    expectedChainId: CHAIN_ID_SEPOLIA,
    address: USDC_SEPOLIA,
    anchorBlock: ANCHOR_BLOCK,
    endBlock: 12416001n,
    maxBlockRange: 2000n,
    reorgWindow: 0n,
    maxRetries: 3,
    baseDelayMs: 7,
    sleepFn: async (ms) => { sleeps.push(ms); }
  });

  assert.equal(result.recordCount, 1);
  assert.deepEqual(sleeps, [7]);
  const getLogsCalls = client.calls.filter((c) => c.method === 'getLogs').map((c) => `${c.fromBlock}:${c.toBlock}`);
  assert.deepEqual(getLogsCalls, [
    '12416000:12416001',
    '12416000:12416000',
    '12416000:12416000',
    '12416001:12416001'
  ]);
});

test('scanApprovals leaves committed snapshot on partial failure and completes on retry (F2)', async () => {
  const outputDir = await makeTempDir();
  const clientFail = makeStubClient({
    finalizedBlock: 12416003n,
    logsByRange: {
      '12416000:12416001': [LOG_1],
      '12416002:12416003': () => { throw new Error('socket hang up'); }
    }
  });

  await assert.rejects(
    () => scanApprovals({
      client: clientFail,
      outputDir,
      expectedChainId: CHAIN_ID_SEPOLIA,
      address: USDC_SEPOLIA,
      anchorBlock: ANCHOR_BLOCK,
      endBlock: 12416003n,
      maxBlockRange: 2n,
      reorgWindow: 0n,
      maxRetries: 0,
      baseDelayMs: 1,
      sleepFn: async () => {}
    }),
    /socket hang up/
  );

  const snapshotAfterFail = JSON.parse(await readFile(path.join(outputDir, 'snapshot.json'), 'utf8'));
  assert.equal(snapshotAfterFail.nextBlock, '12416002');
  assert.equal(snapshotAfterFail.records.length, 1);
  assert.equal(snapshotAfterFail.records[0].txHash, LOG_1.transactionHash);

  const clientRetry = makeStubClient({
    finalizedBlock: 12416003n,
    logsByRange: {
      '12416002:12416003': [LOG_2]
    }
  });

  const result = await scanApprovals({
    client: clientRetry,
    outputDir,
    expectedChainId: CHAIN_ID_SEPOLIA,
    address: USDC_SEPOLIA,
    anchorBlock: ANCHOR_BLOCK,
    endBlock: 12416003n,
    maxBlockRange: 2n,
    reorgWindow: 0n,
    maxRetries: 0,
    baseDelayMs: 1,
    sleepFn: async () => {}
  });

  assert.equal(result.recordCount, 2);
  assert.equal(result.nextBlock, '12416004');
  const allowances = readNdjson(await readFile(path.join(outputDir, 'allowances.ndjson'), 'utf8'));
  assert.deepEqual(allowances.map((r) => r.blockNumber), ['12416000', '12416005']);
  const getLogsCalls = clientRetry.calls.filter((c) => c.method === 'getLogs').map((c) => `${c.fromBlock}:${c.toBlock}`);
  assert.deepEqual(getLogsCalls, ['12416002:12416003']);
});

test('scanApprovals rejects wrong chain ID before scanning', async () => {
  const outputDir = await makeTempDir();
  const client = makeStubClient({
    chainId: 1,
    finalizedBlock: 12416010n,
    logsByRange: {}
  });

  await assert.rejects(
    () => scanApprovals({
      client,
      outputDir,
      expectedChainId: CHAIN_ID_SEPOLIA,
      address: USDC_SEPOLIA,
      anchorBlock: ANCHOR_BLOCK,
      endBlock: 12416010n,
      maxBlockRange: 2000n,
      reorgWindow: 0n,
      baseDelayMs: 1,
      sleepFn: async () => {}
    }),
    /Unexpected chain ID/
  );
});
