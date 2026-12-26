import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { APPROVAL_EVENT, decodeApprovalLog } from './decode.mjs';

export const CHAIN_ID_SEPOLIA = 11155111;
export const USDC_SEPOLIA = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
export const ANCHOR_BLOCK = 12416000n;
export const MAX_BLOCK_RANGE = 2000n;
export const REORG_WINDOW = 32n;
export const MAX_RETRIES = 3;

export function isOversizedError(error) {
  const msg = String(error?.shortMessage ?? error?.message ?? error).toLowerCase();
  return (
    msg.includes('oversized') ||
    msg.includes('block range') ||
    msg.includes('too many') ||
    msg.includes('limit exceeded') ||
    msg.includes('response size') ||
    msg.includes('query returned more than') ||
    msg.includes('log response size') ||
    msg.includes('more than 10000')
  );
}

export function isTransientError(error) {
  const msg = String(error?.shortMessage ?? error?.message ?? error).toLowerCase();
  return (
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('502') ||
    msg.includes('504') ||
    msg.includes('fetch failed') ||
    msg.includes('network') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('temporarily') ||
    msg.includes('rate limit') ||
    msg.includes('socket') ||
    msg.includes('eai_again')
  );
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function backoffDelayMs(attempt, baseDelayMs) {
  return baseDelayMs * (2 ** attempt);
}

export async function withRetries(fn, options = {}) {
  const maxRetries = options.maxRetries ?? MAX_RETRIES;
  const baseDelayMs = options.baseDelayMs ?? 100;
  const sleepFn = options.sleepFn ?? sleep;
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt >= maxRetries || !isTransientError(error) || isOversizedError(error)) {
        throw error;
      }
      await sleepFn(backoffDelayMs(attempt, baseDelayMs));
    }
  }
  throw lastError;
}

export function logKey(record) {
  return `${record.blockNumber}:${record.txHash}:${record.logIndex}`;
}

export function normalizeSnapshot(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Invalid snapshot: expected object');
  const nextBlock = BigInt(raw.nextBlock);
  if (nextBlock < 0n) throw new Error('Invalid snapshot: nextBlock must be non-negative');
  const records = Array.isArray(raw.records) ? raw.records : [];
  const normalized = records.map((record) => {
    if (!record || typeof record !== 'object') throw new Error('Invalid snapshot record');
    const blockNumber = BigInt(record.blockNumber).toString();
    const logIndex = BigInt(record.logIndex).toString();
    const txHash = String(record.txHash).toLowerCase();
    const owner = String(record.owner).toLowerCase();
    const spender = String(record.spender).toLowerCase();
    const rawValue = BigInt(record.rawValue).toString();
    const usdc6Decimal = String(record.usdc6Decimal);
    const isRevoke = rawValue === '0';
    return { blockNumber, txHash, logIndex, owner, spender, rawValue, usdc6Decimal, isRevoke };
  });
  return { nextBlock: nextBlock.toString(), records: normalized };
}

export async function loadSnapshot(snapshotPath) {
  try {
    const content = await readFile(snapshotPath, 'utf8');
    return normalizeSnapshot(JSON.parse(content));
  } catch (error) {
    if (error && typeof error === 'object' && error.code === 'ENOENT') {
      return { nextBlock: ANCHOR_BLOCK.toString(), records: [] };
    }
    throw error;
  }
}

export async function saveSnapshotAtomic(snapshotPath, snapshot) {
  const dir = path.dirname(snapshotPath);
  await mkdir(dir, { recursive: true });
  const tmpPath = `${snapshotPath}.tmp-${process.pid}-${Date.now()}`;
  const normalized = normalizeSnapshot(snapshot);
  await writeFile(tmpPath, JSON.stringify(normalized, null, 2) + '\n', 'utf8');
  await rename(tmpPath, snapshotPath);
}

export function compareRecords(a, b) {
  const ab = BigInt(a.blockNumber);
  const bb = BigInt(b.blockNumber);
  if (ab !== bb) return ab < bb ? -1 : 1;
  const al = BigInt(a.logIndex);
  const bl = BigInt(b.logIndex);
  if (al !== bl) return al < bl ? -1 : 1;
  if (a.txHash < b.txHash) return -1;
  if (a.txHash > b.txHash) return 1;
  return 0;
}

function formatUsdc6FromString(value) {
  const v = BigInt(value);
  const whole = v / 1000000n;
  const fraction = v % 1000000n;
  return `${whole}.${fraction.toString().padStart(6, '0')}`;
}

export function buildOutputs(records) {
  const sorted = [...records].sort(compareRecords);
  const spenderCounts = new Map();
  const ownerTotals = new Map();
  for (const record of sorted) {
    spenderCounts.set(record.spender, (spenderCounts.get(record.spender) ?? 0n) + 1n);
    const owner = ownerTotals.get(record.owner) ?? { owner: record.owner, approvalCount: 0n, totalRawValue: 0n };
    owner.approvalCount += 1n;
    owner.totalRawValue += BigInt(record.rawValue);
    ownerTotals.set(record.owner, owner);
  }
  const spenderCountsOut = [...spenderCounts.entries()]
    .sort((a, b) => {
      if (a[1] !== b[1]) return a[1] > b[1] ? -1 : 1;
      return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;
    })
    .map(([spender, count]) => ({ spender, count: count.toString() }));
  const topOwners = [...ownerTotals.values()]
    .sort((a, b) => {
      if (a.totalRawValue !== b.totalRawValue) return a.totalRawValue > b.totalRawValue ? -1 : 1;
      if (a.approvalCount !== b.approvalCount) return a.approvalCount > b.approvalCount ? -1 : 1;
      return a.owner < b.owner ? -1 : a.owner > b.owner ? 1 : 0;
    })
    .slice(0, 20)
    .map((entry) => ({
      owner: entry.owner,
      approvalCount: entry.approvalCount.toString(),
      totalRawValue: entry.totalRawValue.toString(),
      totalUsdc6Decimal: formatUsdc6FromString(entry.totalRawValue)
    }));
  return { sorted, spenderCountsOut, topOwners };
}

export async function writeOutputs(outputDir, records) {
  await mkdir(outputDir, { recursive: true });
  const { sorted, spenderCountsOut, topOwners } = buildOutputs(records);
  const allowancesPath = path.join(outputDir, 'allowances.ndjson');
  const spenderPath = path.join(outputDir, 'spender-counts.json');
  const ownersPath = path.join(outputDir, 'top-owners.json');
  const ndjson = sorted.map((record) => JSON.stringify(record)).join('\n');
  await writeFile(allowancesPath, ndjson ? ndjson + '\n' : '', 'utf8');
  await writeFile(spenderPath, JSON.stringify(spenderCountsOut, null, 2) + '\n', 'utf8');
  await writeFile(ownersPath, JSON.stringify(topOwners, null, 2) + '\n', 'utf8');
  return { allowancesPath, spenderPath, ownersPath };
}

async function getLogsWithRetry(client, params, options) {
  const maxRetries = options.maxRetries ?? MAX_RETRIES;
  const baseDelayMs = options.baseDelayMs ?? 100;
  const sleepFn = options.sleepFn ?? sleep;
  return withRetries(() => client.getLogs(params), { maxRetries, baseDelayMs, sleepFn });
}

export async function fetchLogsAdaptive(client, params, options = {}) {
  const { address, event, fromBlock, toBlock } = params;
  if (fromBlock > toBlock) return [];
  try {
    const logs = await getLogsWithRetry(client, { address, event, fromBlock, toBlock }, options);
    return logs;
  } catch (error) {
    if (isOversizedError(error) && fromBlock < toBlock) {
      const mid = fromBlock + ((toBlock - fromBlock) / 2n);
      const left = await fetchLogsAdaptive(client, { address, event, fromBlock, toBlock: mid }, options);
      const right = await fetchLogsAdaptive(client, { address, event, fromBlock: mid + 1n, toBlock }, options);
      return left.concat(right);
    }
    throw error;
  }
}

export async function scanApprovals(options) {
  const client = options.client;
  if (!client) throw new Error('client is required');
  const outputDir = options.outputDir;
  if (!outputDir) throw new Error('outputDir is required');
  const expectedChainId = options.expectedChainId ?? CHAIN_ID_SEPOLIA;
  const address = options.address ?? USDC_SEPOLIA;
  const anchorBlock = options.anchorBlock ?? ANCHOR_BLOCK;
  const maxBlockRange = options.maxBlockRange ?? MAX_BLOCK_RANGE;
  const reorgWindow = options.reorgWindow ?? REORG_WINDOW;
  const maxRetries = options.maxRetries ?? MAX_RETRIES;
  const baseDelayMs = options.baseDelayMs ?? 100;
  const sleepFn = options.sleepFn ?? sleep;
  const event = options.event ?? APPROVAL_EVENT;

  const chainId = await client.getChainId();
  if (Number(chainId) !== Number(expectedChainId)) {
    throw new Error(`Unexpected chain ID: expected ${expectedChainId}, got ${chainId}`);
  }

  let endBlock;
  if (options.endBlock !== undefined && options.endBlock !== null) {
    endBlock = BigInt(options.endBlock);
  } else {
    const finalized = await client.getBlock({ blockTag: 'finalized' });
    if (!finalized || finalized.number === undefined || finalized.number === null) {
      throw new Error('Could not determine finalized tip');
    }
    endBlock = BigInt(finalized.number);
  }
  if (endBlock < anchorBlock) {
    throw new Error(`endBlock ${endBlock.toString()} is before anchor block ${anchorBlock.toString()}`);
  }

  await mkdir(outputDir, { recursive: true });
  const snapshotPath = path.join(outputDir, 'snapshot.json');
  const loaded = await loadSnapshot(snapshotPath);
  const savedNext = BigInt(loaded.nextBlock);
  let nextBlock = savedNext;
  if (savedNext > anchorBlock) {
    nextBlock = savedNext - reorgWindow;
    if (nextBlock < anchorBlock) nextBlock = anchorBlock;
  } else {
    nextBlock = anchorBlock;
  }

  const recordsByKey = new Map();
  for (const record of loaded.records) {
    const key = logKey(record);
    const blockNumber = BigInt(record.blockNumber);
    if (blockNumber < nextBlock) {
      recordsByKey.set(key, record);
    }
  }

  // Persist the normalized/rewound cursor before scanning so a crash does not advance past unscanned ranges.
  await saveSnapshotAtomic(snapshotPath, {
    nextBlock: nextBlock.toString(),
    records: [...recordsByKey.values()].sort(compareRecords)
  });

  let scannedRanges = 0n;
  while (nextBlock <= endBlock) {
    const toBlock = nextBlock + maxBlockRange - 1n <= endBlock ? nextBlock + maxBlockRange - 1n : endBlock;
    const logs = await fetchLogsAdaptive(
      client,
      { address, event, fromBlock: nextBlock, toBlock },
      { maxRetries, baseDelayMs, sleepFn }
    );

    // Decode the full batch before mutating state or advancing the cursor.
    const decodedBatch = [];
    for (const log of logs) {
      decodedBatch.push(decodeApprovalLog(log));
    }

    for (const record of decodedBatch) {
      recordsByKey.set(logKey(record), record);
    }

    nextBlock = toBlock + 1n;
    scannedRanges += 1n;
    await saveSnapshotAtomic(snapshotPath, {
      nextBlock: nextBlock.toString(),
      records: [...recordsByKey.values()].sort(compareRecords)
    });
  }

  const outputs = await writeOutputs(outputDir, [...recordsByKey.values()]);
  return {
    chainId: Number(chainId),
    anchorBlock: anchorBlock.toString(),
    endBlock: endBlock.toString(),
    nextBlock: nextBlock.toString(),
    scannedRanges: scannedRanges.toString(),
    recordCount: recordsByKey.size,
    outputDir,
    outputs
  };
}
