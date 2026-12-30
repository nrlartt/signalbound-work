import { createPublicClient, http, parseAbiItem, decodeEventLog } from 'viem';
import { sepolia } from 'viem/chains';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Read-only indexer: scans only the requested block range on the configured chain.
// It does not send transactions, hold keys, or write onchain.
// It does not verify finality or detect chain reorgs beyond deduped log IDs,
// and a partial scan must not be treated as complete WETH unwrap history.

export const WETH_ADDRESS = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
export const EXPECTED_CHAIN_ID = 11155111;
export const WITHDRAWAL_EVENT = parseAbiItem('event Withdrawal(address indexed src, uint256 wad)');
export const DEFAULT_WINDOW_SIZE = 2000n;

export function parseArgs(argv) {
  const opts = {
    rpc: process.env.SEPOLIA_RPC_URL,
    start: null,
    end: null,
    snapshot: null
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--rpc') opts.rpc = argv[++i];
    else if (arg === '--start') opts.start = BigInt(argv[++i]);
    else if (arg === '--end') opts.end = BigInt(argv[++i]);
    else if (arg === '--snapshot') opts.snapshot = argv[++i];
  }
  if (!opts.rpc) throw new Error('RPC endpoint is required (--rpc or SEPOLIA_RPC_URL)');
  if (opts.start === null) throw new Error('--start block is required');
  if (opts.end === null) throw new Error('--end block is required');
  if (opts.end < opts.start) throw new Error('--end must be >= --start');
  return opts;
}

export function decodeWithdrawal(log) {
  const decoded = decodeEventLog({
    abi: [WITHDRAWAL_EVENT],
    data: log.data,
    topics: log.topics,
    strict: true
  });
  return { src: decoded.args.src, wad: decoded.args.wad };
}

export function logKey(log) {
  const block = log.blockNumber === undefined || log.blockNumber === null ? '' : log.blockNumber.toString();
  const tx = log.transactionHash === undefined || log.transactionHash === null ? '' : String(log.transactionHash);
  const index = log.logIndex === undefined || log.logIndex === null ? '' : log.logIndex.toString();
  return `${block}:${tx}:${index}`;
}

export async function loadSnapshot(snapshotPath) {
  try {
    const raw = await readFile(snapshotPath, 'utf8');
    const data = JSON.parse(raw);
    const nextBlock = BigInt(data.nextBlock);
    const records = new Map();
    for (const record of data.records || []) {
      records.set(record.src, {
        src: record.src,
        withdrawals: Number(record.withdrawals),
        totalWad: BigInt(record.totalWad)
      });
    }
    const seen = new Set(Array.isArray(data.seen) ? data.seen : []);
    return { nextBlock, records, seen };
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return { nextBlock: null, records: new Map(), seen: new Set() };
    }
    throw err;
  }
}

export async function saveSnapshotAtomic(snapshotPath, snapshot) {
  const dir = path.dirname(snapshotPath);
  await mkdir(dir, { recursive: true });
  const tmp = path.join(dir, `.tmp-${process.pid}-${Date.now()}.json`);
  const data = {
    nextBlock: snapshot.nextBlock.toString(),
    records: [...snapshot.records.values()].map((record) => ({
      src: record.src,
      withdrawals: record.withdrawals,
      totalWad: record.totalWad.toString()
    })),
    seen: [...snapshot.seen]
  };
  await writeFile(tmp, JSON.stringify(data), 'utf8');
  await rename(tmp, snapshotPath);
}

export function applyLogs(logs, records, seen) {
  const decoded = [];
  const batchSeen = new Set();
  for (const log of logs) {
    const key = logKey(log);
    if (seen.has(key) || batchSeen.has(key)) continue;
    const { src, wad } = decodeWithdrawal(log);
    batchSeen.add(key);
    decoded.push({ key, src, wad });
  }
  for (const item of decoded) {
    const existing = records.get(item.src) || { src: item.src, withdrawals: 0, totalWad: 0n };
    existing.withdrawals += 1;
    existing.totalWad = existing.totalWad + item.wad;
    records.set(item.src, existing);
    seen.add(item.key);
  }
}

export function isRangeTooLargeError(err) {
  const msg = String(err && err.message ? err.message : err).toLowerCase();
  return (
    msg.includes('too large') ||
    msg.includes('block range') ||
    msg.includes('range too wide') ||
    msg.includes('response size exceeded') ||
    msg.includes('query returned more than')
  );
}

export async function scanRange({ client, address, event, fromBlock, toBlock, windowSize = DEFAULT_WINDOW_SIZE, onLogs }) {
  let cursor = fromBlock;
  while (cursor <= toBlock) {
    const windowEnd = cursor + windowSize - 1n;
    const chunkEnd = windowEnd < toBlock ? windowEnd : toBlock;
    let logs;
    try {
      logs = await client.getLogs({
        address,
        event,
        fromBlock: cursor,
        toBlock: chunkEnd
      });
    } catch (err) {
      if (chunkEnd > cursor && isRangeTooLargeError(err)) {
        const mid = cursor + (chunkEnd - cursor) / 2n;
        await scanRange({ client, address, event, fromBlock: cursor, toBlock: mid, windowSize, onLogs });
        await scanRange({ client, address, event, fromBlock: mid + 1n, toBlock: chunkEnd, windowSize, onLogs });
        cursor = chunkEnd + 1n;
        continue;
      }
      throw err;
    }
    await onLogs(logs, cursor, chunkEnd);
    cursor = chunkEnd + 1n;
  }
}

export function formatOutput(records) {
  return [...records.values()]
    .map((record) => ({
      src: record.src,
      withdrawals: record.withdrawals,
      totalWad: record.totalWad.toString()
    }))
    .sort((a, b) => {
      const diff = BigInt(b.totalWad) - BigInt(a.totalWad);
      if (diff > 0n) return 1;
      if (diff < 0n) return -1;
      const aSrc = a.src.toLowerCase();
      const bSrc = b.src.toLowerCase();
      if (aSrc < bSrc) return -1;
      if (aSrc > bSrc) return 1;
      return 0;
    });
}

export async function runIndexer({ client, startBlock, endBlock, windowSize = DEFAULT_WINDOW_SIZE, snapshotPath = null }) {
  const chainId = await client.getChainId();
  if (chainId !== EXPECTED_CHAIN_ID) {
    throw new Error(`Unexpected chainId ${chainId}, expected ${EXPECTED_CHAIN_ID}`);
  }
  if (endBlock < startBlock) {
    throw new Error('endBlock must be >= startBlock');
  }

  let state = { nextBlock: null, records: new Map(), seen: new Set() };
  if (snapshotPath) {
    state = await loadSnapshot(snapshotPath);
  }

  const from = state.nextBlock !== null && state.nextBlock > startBlock ? state.nextBlock : startBlock;
  if (from > endBlock) {
    return formatOutput(state.records);
  }

  await scanRange({
    client,
    address: WETH_ADDRESS,
    event: WITHDRAWAL_EVENT,
    fromBlock: from,
    toBlock: endBlock,
    windowSize,
    onLogs: async (logs, _cursor, chunkEnd) => {
      applyLogs(logs, state.records, state.seen);
      state.nextBlock = chunkEnd + 1n;
      if (snapshotPath) {
        await saveSnapshotAtomic(snapshotPath, state);
      }
    }
  });

  return formatOutput(state.records);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const client = createPublicClient({ chain: sepolia, transport: http(opts.rpc) });
  const result = await runIndexer({
    client,
    startBlock: opts.start,
    endBlock: opts.end,
    windowSize: DEFAULT_WINDOW_SIZE,
    snapshotPath: opts.snapshot
  });
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
}

const isMain = process.argv[1] ? import.meta.url === pathToFileURL(process.argv[1]).href : false;
if (isMain) {
  main().catch((err) => {
    console.error(err && err.message ? err.message : err);
    process.exit(1);
  });
}
