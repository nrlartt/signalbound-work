import { createPublicClient, http } from 'viem';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { POOL_MANAGER_ADDRESS, START_BLOCK, SEPOLIA_CHAIN_ID, INITIALIZE_EVENT, decodeInitializeLog } from './decode.mjs';

const MAX_CHUNK = 2000n;
const MAX_RETRIES = 3;

export function makeRecordKey(record) {
  return `${record.txHash}:${record.logIndex}`;
}

export async function fetchLogs(client, fromBlock, toBlock, retryDelay = 1) {
  let attempt = 0;
  while (true) {
    try {
      return await client.getLogs({
        address: POOL_MANAGER_ADDRESS,
        event: INITIALIZE_EVENT,
        fromBlock,
        toBlock
      });
    } catch (error) {
      if (attempt >= MAX_RETRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, retryDelay * 2 ** attempt));
      attempt += 1;
    }
  }
}

export async function scanRange(client, fromBlock, toBlock, records, retryDelay = 1) {
  if (toBlock < fromBlock) return fromBlock;
  let span = toBlock - fromBlock + 1n;
  if (span > MAX_CHUNK) {
    const mid = fromBlock + MAX_CHUNK - 1n;
    const cursor = await scanRange(client, fromBlock, mid, records, retryDelay);
    if (cursor <= mid) return cursor;
    return scanRange(client, mid + 1n, toBlock, records, retryDelay);
  }
  try {
    const logs = await fetchLogs(client, fromBlock, toBlock, retryDelay);
    for (const log of logs) {
      try {
        const record = decodeInitializeLog(log);
        records.set(makeRecordKey(record), record);
      } catch {
        // Partial/decode failure: do not advance past the failing range.
        return fromBlock;
      }
    }
    return toBlock + 1n;
  } catch (error) {
    const message = String(error?.message || error).toLowerCase();
    if (message.includes('range') || message.includes('span') || message.includes('too many') || message.includes('limit')) {
      if (fromBlock === toBlock) throw error;
      const mid = fromBlock + (toBlock - fromBlock) / 2n;
      const left = await scanRange(client, fromBlock, mid, records, retryDelay);
      if (left <= mid) return left;
      return scanRange(client, mid + 1n, toBlock, records, retryDelay);
    }
    throw error;
  }
}

export async function writeSnapshot(targetDir, records, nextBlock, counts, fees) {
  await mkdir(targetDir, { recursive: true });
  const recordsPath = join(targetDir, 'pools.jsonl');
  const countsPath = join(targetDir, 'hook-counts.json');
  const feesPath = join(targetDir, 'top-fees.json');
  const cursorPath = join(targetDir, 'cursor.json');
  const tempRecords = `${recordsPath}.tmp`;
  const tempCounts = `${countsPath}.tmp`;
  const tempFees = `${feesPath}.tmp`;
  const tempCursor = `${cursorPath}.tmp`;
  const lines = [...records.values()].map((record) => JSON.stringify(record)).join('\n');
  await writeFile(tempRecords, lines.length > 0 ? `${lines}\n` : '', 'utf8');
  await writeFile(tempCounts, JSON.stringify(counts, null, 2), 'utf8');
  await writeFile(tempFees, JSON.stringify(fees, null, 2), 'utf8');
  await writeFile(tempCursor, JSON.stringify({ nextBlock: nextBlock.toString() }, null, 2), 'utf8');
  await rename(tempRecords, recordsPath);
  await rename(tempCounts, countsPath);
  await rename(tempFees, feesPath);
  await rename(tempCursor, cursorPath);
}

export async function loadCursor(targetDir) {
  try {
    const raw = await readFile(join(targetDir, 'cursor.json'), 'utf8');
    const parsed = JSON.parse(raw);
    return BigInt(parsed.nextBlock);
  } catch {
    return START_BLOCK;
  }
}

export function summarize(records) {
  const counts = {};
  const feeCounts = {};
  for (const record of records.values()) {
    counts[record.hooks] = (counts[record.hooks] || 0) + 1;
    feeCounts[record.fee] = (feeCounts[record.fee] || 0) + 1;
  }
  const topFees = Object.entries(feeCounts)
    .sort((a, b) => b[1] - a[1] || Number(a[0]) - Number(b[0]))
    .slice(0, 20)
    .map(([fee, count]) => ({ fee: Number(fee), count }));
  return { counts, topFees };
}

export async function runScan(client, targetDir, endBlock, retryDelay = 1) {
  const chainId = await client.getChainId();
  if (chainId !== SEPOLIA_CHAIN_ID) throw new Error(`unexpected chain id ${chainId}`);
  const recordsMap = new Map();
  const cursor = await loadCursor(targetDir);
  const from = cursor < START_BLOCK ? START_BLOCK : cursor;
  // F1: default end is the finalized head, not the latest head.
  const head = endBlock === undefined
    ? await client.getBlockNumber({ blockTag: 'finalized' })
    : BigInt(endBlock);
  let next = from;
  while (next <= head) {
    const candidate = next + MAX_CHUNK - 1n;
    const to = candidate > head ? head : candidate;
    const before = new Map(recordsMap);
    const result = await scanRange(client, next, to, recordsMap, retryDelay);
    if (result <= next) {
      // Roll back any partial in-memory additions and stop; cursor is not advanced.
      for (const [key, value] of before) recordsMap.set(key, value);
      for (const key of recordsMap.keys()) if (!before.has(key)) recordsMap.delete(key);
      break;
    }
    next = result;
    const { counts, topFees } = summarize(recordsMap);
    await writeSnapshot(targetDir, recordsMap, next, counts, topFees);
  }
  const { counts, topFees } = summarize(recordsMap);
  const finalNext = next > head ? head + 1n : next;
  await writeSnapshot(targetDir, recordsMap, finalNext, counts, topFees);
  return recordsMap;
}

async function main() {
  const args = process.argv.slice(2);
  let targetDir = '.';
  let endBlock;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--end-block') {
      endBlock = args[i + 1];
      i += 1;
    } else if (args[i] === '--out') {
      targetDir = args[i + 1];
      i += 1;
    }
  }
  const endpoint = process.env.V4_RPC_URL;
  if (!endpoint) throw new Error('V4_RPC_URL is required');
  const client = createPublicClient({
    chain: {
      id: SEPOLIA_CHAIN_ID,
      name: 'sepolia',
      nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
      rpcUrls: { default: { http: [endpoint] } }
    },
    transport: http(endpoint)
  });
  await runScan(client, targetDir, endBlock);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
