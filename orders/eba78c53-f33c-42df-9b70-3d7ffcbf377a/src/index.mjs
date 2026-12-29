import { createPublicClient, http, parseAbiItem, decodeEventLog } from 'viem';
import { sepolia } from 'viem/chains';
import { writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

export const EVENT = parseAbiItem('event Withdrawal(address indexed src,uint256 wad)');
export const EXPECTED_CHAIN_ID = 11155111;
export const DEFAULT_FROM = 12434000n;
export const DEFAULT_PAGE_SIZE = 500;
export const DEFAULT_BUCKET = 300n;
export const MAX_PAGE_SIZE = 500;
export const CONTRACT_ADDRESS = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';

export function parseArgs(argv) {
  const out = { from: DEFAULT_FROM, to: null, bucket: DEFAULT_BUCKET, pageSize: DEFAULT_PAGE_SIZE, json: false, snapshot: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--from') out.from = BigInt(argv[++i]);
    else if (a === '--to') out.to = BigInt(argv[++i]);
    else if (a === '--bucket') out.bucket = BigInt(argv[++i]);
    else if (a === '--page-size') {
      const requested = Number(argv[++i]);
      const normalized = Number.isFinite(requested) ? Math.floor(requested) : DEFAULT_PAGE_SIZE;
      out.pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, normalized));
    }
    else if (a === '--json') out.json = true;
    else if (a === '--snapshot') out.snapshot = argv[++i];
  }
  return out;
}

export function decodeWithdrawal(log) {
  const decoded = decodeEventLog({ abi: [EVENT], data: log.data, topics: log.topics, strict: true });
  return {
    src: decoded.args.src,
    wad: decoded.args.wad,
    blockNumber: BigInt(log.blockNumber),
    transactionHash: log.transactionHash,
    logIndex: Number(log.logIndex)
  };
}

export function bucketKey(blockNumber, bucket) {
  return (blockNumber / bucket) * bucket;
}

export function median(values) {
  if (values.length === 0) return 0n;
  const sorted = [...values].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const mid = sorted.length >> 1;
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2n;
}

export async function getFinalizedBlockNumber(client) {
  const block = await client.getBlock({ blockTag: 'finalized' });
  if (!block || block.number === undefined || block.number === null) {
    throw new Error('finalized block number unavailable');
  }
  return BigInt(block.number);
}

export async function scan(client, options) {
  const chainId = await client.getChainId();
  if (chainId !== EXPECTED_CHAIN_ID) throw new Error(`unexpected chain id: ${chainId}`);
  const from = BigInt(options.from);
  const bucket = BigInt(options.bucket);
  const to = options.to === null ? await getFinalizedBlockNumber(client) : BigInt(options.to);
  if (to < from) throw new Error('empty range');
  let pageSize = Number(options.pageSize ?? DEFAULT_PAGE_SIZE);
  if (!Number.isFinite(pageSize) || pageSize < 1) pageSize = 1;
  if (pageSize > MAX_PAGE_SIZE) pageSize = MAX_PAGE_SIZE;
  const buckets = new Map();
  const seen = new Set();
  let current = from;
  while (current <= to) {
    const end = current + BigInt(pageSize) - 1n > to ? to : current + BigInt(pageSize) - 1n;
    let logs;
    try {
      logs = await client.getLogs({ address: options.address, fromBlock: current, toBlock: end, event: EVENT });
    } catch (error) {
      pageSize = Math.max(1, Math.floor(pageSize / 2));
      if (pageSize === 1 && end === current) throw error;
      continue;
    }
    for (const log of logs) {
      const key = `${log.transactionHash}:${log.logIndex}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const decoded = decodeWithdrawal(log);
      const bucketStart = bucketKey(decoded.blockNumber, bucket);
      if (!buckets.has(bucketStart)) {
        buckets.set(bucketStart, { blockStart: bucketStart, count: 0, total: 0n, values: [], withdrawers: new Map() });
      }
      const b = buckets.get(bucketStart);
      b.count += 1;
      b.total += decoded.wad;
      b.values.push(decoded.wad);
      const prev = b.withdrawers.get(decoded.src) ?? 0n;
      b.withdrawers.set(decoded.src, prev + decoded.wad);
    }
    current = end + 1n;
  }
  return [...buckets.values()]
    .sort((a, b) => (a.blockStart < b.blockStart ? -1 : 1))
    .map((b) => {
      let largest = null;
      for (const [src, total] of b.withdrawers) {
        if (largest === null || total > largest.total) largest = { src, total };
      }
      return {
        blockStart: b.blockStart.toString(),
        count: b.count,
        totalWei: b.total.toString(),
        medianWei: median(b.values).toString(),
        largestWithdrawer: largest?.src ?? null,
        largestWithdrawerTotalWei: largest ? largest.total.toString() : '0'
      };
    });
}

export async function writeSnapshot(path, snapshot) {
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.tmp`;
  await writeFile(tmp, JSON.stringify(snapshot, null, 2));
  await rename(tmp, path);
}

export function formatTable(rows) {
  const lines = ['blockStart count totalWei medianWei largestWithdrawer largestWithdrawerTotalWei'];
  for (const r of rows) {
    lines.push(`${r.blockStart} ${r.count} ${r.totalWei} ${r.medianWei} ${r.largestWithdrawer ?? '-'} ${r.largestWithdrawerTotalWei}`);
  }
  return lines.join('\n');
}

export async function main(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  const endpoint = process.env.SEPOLIA_RPC_URL;
  if (!endpoint) throw new Error('SEPOLIA_RPC_URL is required');
  const client = createPublicClient({ chain: sepolia, transport: http(endpoint) });
  const finalTo = opts.to === null ? await getFinalizedBlockNumber(client) : opts.to;
  const rows = await scan(client, {
    from: opts.from,
    to: finalTo,
    bucket: opts.bucket,
    pageSize: opts.pageSize,
    address: CONTRACT_ADDRESS
  });
  if (opts.json) console.log(JSON.stringify(rows, null, 2));
  else console.log(formatTable(rows));
  if (opts.snapshot) {
    await writeSnapshot(opts.snapshot, { nextBlock: (finalTo + 1n).toString(), records: rows });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
