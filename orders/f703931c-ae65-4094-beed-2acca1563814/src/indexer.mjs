import { createPublicClient, http, parseAbiItem, decodeEventLog } from 'viem';
import { sepolia } from 'viem/chains';
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

export const USDC_ADDRESS = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
export const EXPECTED_CHAIN_ID = 11155111;
export const APPROVAL_EVENT = parseAbiItem('event Approval(address indexed owner, address indexed spender, uint256 value)');
export const DEFAULT_WINDOW_SIZE = 1000n;

export function makeClient(rpcUrl) {
  return createPublicClient({ chain: sepolia, transport: http(rpcUrl) });
}

export async function scanRange(client, fromBlock, toBlock) {
  const logs = await client.getLogs({
    address: USDC_ADDRESS,
    event: APPROVAL_EVENT,
    fromBlock,
    toBlock,
  });
  const out = [];
  for (const log of logs) {
    const decoded = decodeEventLog({
      abi: [APPROVAL_EVENT],
      data: log.data,
      topics: log.topics,
      strict: true,
    });
    out.push({
      owner: decoded.args.owner,
      spender: decoded.args.spender,
      value: decoded.args.value,
      blockNumber: BigInt(log.blockNumber),
      logIndex: BigInt(log.logIndex ?? 0),
      transactionHash: log.transactionHash,
    });
  }
  return out;
}

export async function scanWithRetry(client, fromBlock, toBlock, retries = 3, delayMs = 0) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await scanRange(client, fromBlock, toBlock);
    } catch (err) {
      lastError = err;
      if (attempt < retries && delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError;
}

export function pairKey(owner, spender) {
  return `${owner.toLowerCase()}:${spender.toLowerCase()}`;
}

export function mergeAllowances(records, logs) {
  const map = new Map(records.map((r) => [pairKey(r.owner, r.spender), { ...r }]));
  for (const log of logs) {
    const key = pairKey(log.owner, log.spender);
    const prev = map.get(key);
    const isNewer =
      !prev ||
      log.blockNumber > prev.blockNumber ||
      (log.blockNumber === prev.blockNumber && log.logIndex > (prev.logIndex ?? 0n));
    if (isNewer) {
      map.set(key, {
        owner: log.owner,
        spender: log.spender,
        allowance: log.value,
        blockNumber: log.blockNumber,
        logIndex: log.logIndex,
      });
    }
  }
  return [...map.values()];
}

export function formatOutput(records) {
  return records
    .filter((r) => r.allowance !== 0n)
    .map((r) => ({
      owner: r.owner,
      spender: r.spender,
      allowance: r.allowance.toString(),
      blockNumber: r.blockNumber.toString(),
    }));
}

export async function loadCursor(path) {
  try {
    const raw = await readFile(path, 'utf8');
    const parsed = JSON.parse(raw);
    const nextBlock = BigInt(parsed.nextBlock);
    const records = Array.isArray(parsed.records)
      ? parsed.records.map((r) => ({
          owner: String(r.owner),
          spender: String(r.spender),
          allowance: BigInt(r.allowance),
          blockNumber: BigInt(r.blockNumber),
          logIndex: BigInt(r.logIndex ?? 0),
        }))
      : [];
    return { nextBlock, records };
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return { nextBlock: null, records: [] };
    }
    throw err;
  }
}

export async function saveCursor(path, nextBlock, records) {
  await mkdir(dirname(path), { recursive: true });
  const snapshot = {
    nextBlock: nextBlock.toString(),
    records: records.map((r) => ({
      owner: r.owner,
      spender: r.spender,
      allowance: r.allowance.toString(),
      blockNumber: r.blockNumber.toString(),
      logIndex: (r.logIndex ?? 0n).toString(),
    })),
  };
  const tmp = `${path}.tmp`;
  await writeFile(tmp, JSON.stringify(snapshot), 'utf8');
  await rename(tmp, path);
}

export async function runIndexer({
  rpcUrl,
  startBlock,
  endBlock,
  cursorPath,
  clientFactory = makeClient,
  windowSize = DEFAULT_WINDOW_SIZE,
  retries = 3,
  delayMs = 0,
}) {
  if (!rpcUrl) throw new Error('RPC URL is required');
  const client = clientFactory(rpcUrl);
  const chainId = await client.getChainId();
  if (Number(chainId) !== EXPECTED_CHAIN_ID) {
    throw new Error(`Unexpected chainId ${String(chainId)}; expected ${EXPECTED_CHAIN_ID}`);
  }

  const start = BigInt(startBlock);
  const end = BigInt(endBlock);
  if (end < start) throw new Error('endBlock must be >= startBlock');

  const cursor = await loadCursor(cursorPath);
  let next = cursor.nextBlock !== null ? cursor.nextBlock : start;
  let records = cursor.records;

  while (next <= end) {
    const windowEnd = next + windowSize - 1n;
    const to = windowEnd > end ? end : windowEnd;
    const logs = await scanWithRetry(client, next, to, retries, delayMs);
    records = mergeAllowances(records, logs);
    const nextBlock = to + 1n;
    await saveCursor(cursorPath, nextBlock, records);
    next = nextBlock;
  }

  const result = formatOutput(records);
  process.stdout.write(JSON.stringify(result) + '\n');
  return result;
}

async function main() {
  const rpcUrl = process.env.SEPOLIA_RPC_URL;
  const startBlock = process.argv[2];
  const endBlock = process.argv[3];
  const cursorPath = process.argv[4] || './cursor.json';
  if (!rpcUrl) {
    throw new Error('SEPOLIA_RPC_URL environment variable is required');
  }
  if (startBlock === undefined || endBlock === undefined) {
    throw new Error('Usage: node src/indexer.mjs <startBlock> <endBlock> [cursorPath]');
  }
  await runIndexer({ rpcUrl, startBlock, endBlock, cursorPath });
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
