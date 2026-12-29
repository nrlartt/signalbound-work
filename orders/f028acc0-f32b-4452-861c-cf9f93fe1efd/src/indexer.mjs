import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  createPublicClient,
  decodeEventLog,
  encodeAbiParameters,
  encodeEventTopics,
  http,
  parseAbiItem,
} from 'viem';

// RPC endpoint is read from an environment variable; never compiled into source.
// Supported keys: SEPOLIA_RPC_URL (preferred) or RPC_URL.
const endpoint = process.env.RPC_URL;

export const CHAIN_ID = 11155111;
export const CHAIN_NAME = 'Ethereum Sepolia';
export const USDC_ADDRESS = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
export const USDC_ADDRESS_NORMALIZED = USDC_ADDRESS.toLowerCase();
export const DEFAULT_START_BLOCK = 12433400n;
export const DEFAULT_RANGE = 2000n;
export const DEFAULT_RETRIES = 3;
export const DEFAULT_RETRY_DELAY_MS = 250;
export const MAX_LARGEST_TRANSFERS = 10;

export const TRANSFER_EVENT = parseAbiItem(
  'event Transfer(address indexed from, address indexed to, uint256 value)',
);

export const TRANSFER_ABI = [TRANSFER_EVENT];

export function normalizeAddress(value) {
  if (typeof value !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(value)) {
    throw new Error(`Invalid address: ${String(value)}`);
  }
  return value.toLowerCase();
}

export function isTransientRpcError(error) {
  if (!error || typeof error !== 'object') return false;
  const message = String(error.message || error);
  const code = error.code;
  const status = error.status;
  if (code === 'ETIMEDOUT' || code === 'ECONNRESET' || code === 'ECONNREFUSED' || code === 'EAI_AGAIN') {
    return true;
  }
  if (status === 429 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  return /timeout|rate limit|429|502|503|504|fetch failed|network|temporar|socket|econnreset|etimedout/i.test(
    message,
  );
}

export async function withRetry(fn, options = {}) {
  const retries = options.retries ?? DEFAULT_RETRIES;
  const delayMs = options.delayMs ?? 0;
  const shouldRetry = options.shouldRetry ?? isTransientRpcError;
  const sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;
      const retryable = attempt < retries && shouldRetry(error);
      if (!retryable) {
        throw error;
      }
      if (delayMs > 0) {
        await sleep(delayMs);
      }
    }
  }
  throw lastError;
}

export function parseDecimalBlock(value, name) {
  if (typeof value === 'bigint') {
    if (value < 0n) throw new Error(`${name} must not be negative`);
    return value;
  }
  if (typeof value === 'number') {
    if (!Number.isInteger(value) || value < 0) throw new Error(`${name} must be a non-negative integer`);
    return BigInt(value);
  }
  if (typeof value === 'string' && /^[0-9]+$/.test(value)) {
    return BigInt(value);
  }
  throw new Error(`${name} must be a non-negative decimal integer`);
}

export function makeLogKey(log) {
  const blockHash = String(log.blockHash ?? 'no-block-hash').toLowerCase();
  const txHash = String(log.transactionHash ?? 'no-tx-hash').toLowerCase();
  const logIndex = String(log.logIndex ?? 'no-log-index');
  return `${blockHash}:${txHash}:${logIndex}`;
}

export function decodeTransferLog(log) {
  const decoded = decodeEventLog({
    abi: TRANSFER_ABI,
    data: log.data,
    topics: log.topics,
    strict: true,
  });

  if (decoded.eventName !== 'Transfer') {
    throw new Error(`Unexpected event: ${decoded.eventName}`);
  }

  const from = normalizeAddress(decoded.args.from);
  const to = normalizeAddress(decoded.args.to);
  const value = decoded.args.value;
  if (typeof value !== 'bigint') {
    throw new Error('Decoded transfer value is not a bigint');
  }

  return {
    key: makeLogKey(log),
    blockNumber: parseDecimalBlock(log.blockNumber, 'log.blockNumber'),
    blockHash: log.blockHash ?? null,
    transactionHash: log.transactionHash ?? null,
    logIndex: log.logIndex ?? null,
    from,
    to,
    value,
  };
}

export function createEmptySnapshot(options = {}) {
  const startBlock = parseDecimalBlock(options.startBlock ?? DEFAULT_START_BLOCK, 'startBlock');
  return {
    version: 1,
    chainId: options.chainId ?? CHAIN_ID,
    contract: normalizeAddress(options.contract ?? USDC_ADDRESS),
    startBlock: startBlock.toString(),
    nextBlock: startBlock.toString(),
    totals: {},
    largestTransfers: [],
    seen: [],
  };
}

export function normalizeSnapshot(raw, options = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Snapshot must be a JSON object');
  }
  const expectedChainId = options.chainId ?? CHAIN_ID;
  const expectedContract = normalizeAddress(options.contract ?? USDC_ADDRESS);
  const chainId = Number(raw.chainId);
  if (chainId !== expectedChainId) {
    throw new Error(`Snapshot chainId ${String(raw.chainId)} does not match expected ${expectedChainId}`);
  }
  const contract = normalizeAddress(raw.contract ?? expectedContract);
  if (contract !== expectedContract) {
    throw new Error(`Snapshot contract ${contract} does not match expected ${expectedContract}`);
  }

  const startBlock = parseDecimalBlock(raw.startBlock ?? options.startBlock ?? DEFAULT_START_BLOCK, 'snapshot.startBlock');
  const nextBlock = parseDecimalBlock(raw.nextBlock ?? startBlock, 'snapshot.nextBlock');
  if (nextBlock < startBlock) {
    throw new Error('Snapshot nextBlock is before startBlock');
  }

  const totals = {};
  const rawTotals = raw.totals && typeof raw.totals === 'object' && !Array.isArray(raw.totals) ? raw.totals : {};
  for (const [address, entry] of Object.entries(rawTotals)) {
    const normalized = normalizeAddress(address);
    const received = parseDecimalBlock(entry?.received ?? '0', `totals.${address}.received`);
    const sent = parseDecimalBlock(entry?.sent ?? '0', `totals.${address}.sent`);
    totals[normalized] = {
      received: received.toString(),
      sent: sent.toString(),
    };
  }

  const largestTransfers = Array.isArray(raw.largestTransfers)
    ? raw.largestTransfers.map((item, index) => {
        if (!item || typeof item !== 'object') {
          throw new Error(`largestTransfers[${index}] must be an object`);
        }
        return {
          blockNumber: parseDecimalBlock(item.blockNumber, `largestTransfers[${index}].blockNumber`).toString(),
          transactionHash: item.transactionHash == null ? null : String(item.transactionHash),
          logIndex: item.logIndex == null ? null : Number(item.logIndex),
          from: normalizeAddress(item.from),
          to: normalizeAddress(item.to),
          value: parseDecimalBlock(item.value, `largestTransfers[${index}].value`).toString(),
        };
      })
    : [];

  const seen = Array.isArray(raw.seen) ? raw.seen.map((key) => String(key)) : [];

  return {
    version: 1,
    chainId: expectedChainId,
    contract: expectedContract,
    startBlock: startBlock.toString(),
    nextBlock: nextBlock.toString(),
    totals,
    largestTransfers,
    seen,
  };
}

export async function loadSnapshot(snapshotPath, options = {}) {
  try {
    const content = await readFile(snapshotPath, 'utf8');
    return normalizeSnapshot(JSON.parse(content), options);
  } catch (error) {
    if (error && typeof error === 'object' && error.code === 'ENOENT') {
      return createEmptySnapshot(options);
    }
    throw error;
  }
}

export async function saveSnapshotAtomic(snapshotPath, snapshot) {
  const dir = path.dirname(snapshotPath);
  await mkdir(dir, { recursive: true });
  const tmpPath = path.join(
    dir,
    `${path.basename(snapshotPath)}.tmp-${process.pid}-${Date.now()}`,
  );
  const normalized = normalizeSnapshot(snapshot, {
    chainId: snapshot.chainId,
    contract: snapshot.contract,
    startBlock: snapshot.startBlock,
  });
  await writeFile(tmpPath, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
  await rename(tmpPath, snapshotPath);
  return normalized;
}

function compareLargestTransfers(a, b) {
  const av = BigInt(a.value);
  const bv = BigInt(b.value);
  if (av > bv) return -1;
  if (av < bv) return 1;
  const ab = BigInt(a.blockNumber);
  const bb = BigInt(b.blockNumber);
  if (ab > bb) return -1;
  if (ab < bb) return 1;
  const al = a.logIndex == null ? -1 : Number(a.logIndex);
  const bl = b.logIndex == null ? -1 : Number(b.logIndex);
  if (al > bl) return -1;
  if (al < bl) return 1;
  return 0;
}

export function applyTransfer(snapshot, transfer) {
  if (snapshot.seen.includes(transfer.key)) {
    return { applied: false, snapshot };
  }

  const totals = { ...snapshot.totals };
  const fromEntry = totals[transfer.from] ?? { received: '0', sent: '0' };
  const toEntry = totals[transfer.to] ?? { received: '0', sent: '0' };

  totals[transfer.from] = {
    received: fromEntry.received,
    sent: (BigInt(fromEntry.sent) + transfer.value).toString(),
  };
  totals[transfer.to] = {
    received: (BigInt((totals[transfer.to] ?? toEntry).received) + transfer.value).toString(),
    sent: (totals[transfer.to] ?? toEntry).sent,
  };

  const nextLargest = [...snapshot.largestTransfers, {
    blockNumber: transfer.blockNumber.toString(),
    transactionHash: transfer.transactionHash,
    logIndex: transfer.logIndex,
    from: transfer.from,
    to: transfer.to,
    value: transfer.value.toString(),
  }]
    .sort(compareLargestTransfers)
    .slice(0, MAX_LARGEST_TRANSFERS);

  return {
    applied: true,
    snapshot: {
      ...snapshot,
      totals,
      largestTransfers: nextLargest,
      seen: [...snapshot.seen, transfer.key],
    },
  };
}

export function sortLogs(logs) {
  return [...logs].sort((a, b) => {
    const ab = parseDecimalBlock(a.blockNumber, 'log.blockNumber');
    const bb = parseDecimalBlock(b.blockNumber, 'log.blockNumber');
    if (ab < bb) return -1;
    if (ab > bb) return 1;
    const al = a.logIndex == null ? -1 : BigInt(a.logIndex);
    const bl = b.logIndex == null ? -1 : BigInt(b.logIndex);
    if (al < bl) return -1;
    if (al > bl) return 1;
    const at = String(a.transactionHash ?? '');
    const bt = String(b.transactionHash ?? '');
    if (at < bt) return -1;
    if (at > bt) return 1;
    return 0;
  });
}

export function buildReport(snapshot, options = {}) {
  const normalized = normalizeSnapshot(snapshot, {
    chainId: snapshot.chainId ?? options.chainId ?? CHAIN_ID,
    contract: snapshot.contract ?? options.contract ?? USDC_ADDRESS,
    startBlock: snapshot.startBlock ?? options.startBlock ?? DEFAULT_START_BLOCK,
  });

  const totals = {};
  for (const [address, entry] of Object.entries(normalized.totals).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    totals[address] = {
      received: entry.received,
      sent: entry.sent,
    };
  }

  const largestTransfers = [...normalized.largestTransfers].sort(compareLargestTransfers);

  return {
    chainId: normalized.chainId,
    contract: normalized.contract,
    event: 'Transfer(address indexed from, address indexed to, uint256 value)',
    fromBlock: normalized.startBlock,
    toBlock: options.toBlock == null
      ? (BigInt(normalized.nextBlock) > BigInt(normalized.startBlock)
        ? (BigInt(normalized.nextBlock) - 1n).toString()
        : null)
      : parseDecimalBlock(options.toBlock, 'toBlock').toString(),
    nextBlock: normalized.nextBlock,
    transferCount: Array.isArray(normalized.seen) ? normalized.seen.length : 0,
    addressCount: Object.keys(totals).length,
    totals,
    largestTransfers,
  };
}

export function createRpcClient(endpoint) {
  if (typeof endpoint !== 'string' || endpoint.trim() === '') {
    throw new Error('RPC endpoint must be a non-empty string');
  }
  return createPublicClient({
    transport: http(endpoint),
  });
}

export async function getFinalizedBlockNumber(client) {
  const block = await client.getBlock({ blockTag: 'finalized' });
  if (!block || block.number == null) {
    throw new Error('RPC did not return a finalized block number');
  }
  return parseDecimalBlock(block.number, 'finalizedBlockNumber');
}

export function createReplayClient(replay) {
  if (!replay || typeof replay !== 'object') {
    throw new Error('Replay data must be an object');
  }
  const chainId = Number(replay.chainId ?? CHAIN_ID);
  const logs = Array.isArray(replay.logs) ? replay.logs : [];
  const finalizedBlockNumber = parseDecimalBlock(
    replay.finalizedBlockNumber ?? replay.finalizedBlock ?? replay.toBlock ?? DEFAULT_START_BLOCK,
    'replay.finalizedBlockNumber',
  );

  return {
    async getChainId() {
      return chainId;
    },
    async getBlock({ blockTag }) {
      if (blockTag !== 'finalized') {
        throw new Error(`Replay client only supports finalized block tag, got: ${String(blockTag)}`);
      }
      return { number: finalizedBlockNumber };
    },
    async getLogs({ address, fromBlock, toBlock }) {
      const normalizedAddress = normalizeAddress(address);
      const from = parseDecimalBlock(fromBlock, 'fromBlock');
      const to = parseDecimalBlock(toBlock, 'toBlock');
      return logs.filter((log) => {
        const logAddress = normalizeAddress(log.address);
        const blockNumber = parseDecimalBlock(log.blockNumber, 'log.blockNumber');
        return logAddress === normalizedAddress && blockNumber >= from && blockNumber <= to;
      });
    },
  };
}

export async function scanTransfers(options) {
  const client = options?.client;
  if (!client) {
    throw new Error('scanTransfers requires a client');
  }

  const expectedChainId = options.chainId ?? CHAIN_ID;
  const contract = normalizeAddress(options.address ?? USDC_ADDRESS);
  const startBlock = parseDecimalBlock(options.startBlock ?? DEFAULT_START_BLOCK, 'startBlock');
  const range = parseDecimalBlock(options.range ?? DEFAULT_RANGE, 'range');
  if (range <= 0n) {
    throw new Error('range must be greater than zero');
  }
  const retries = options.retries ?? DEFAULT_RETRIES;
  const delayMs = options.delayMs ?? 0;
  const sleep = options.sleep;
  const snapshotPath = options.snapshotPath;

  const chainId = await withRetry(() => client.getChainId(), { retries, delayMs, sleep });
  if (Number(chainId) !== Number(expectedChainId)) {
    throw new Error(`Unexpected chainId ${String(chainId)}; expected ${String(expectedChainId)}`);
  }

  const finalizedHead = options.untilBlock == null
    ? await withRetry(() => getFinalizedBlockNumber(client), { retries, delayMs, sleep })
    : parseDecimalBlock(options.untilBlock, 'untilBlock');

  if (finalizedHead < startBlock) {
    throw new Error(`untilBlock ${finalizedHead.toString()} is before startBlock ${startBlock.toString()}`);
  }

  let snapshot = snapshotPath
    ? await loadSnapshot(snapshotPath, { chainId: expectedChainId, contract, startBlock })
    : createEmptySnapshot({ chainId: expectedChainId, contract, startBlock });

  snapshot = normalizeSnapshot(snapshot, { chainId: expectedChainId, contract, startBlock });

  let nextBlock = parseDecimalBlock(snapshot.nextBlock, 'snapshot.nextBlock');
  if (nextBlock < startBlock) {
    nextBlock = startBlock;
  }

  if (nextBlock > finalizedHead + 1n) {
    nextBlock = finalizedHead + 1n;
    snapshot = { ...snapshot, nextBlock: nextBlock.toString() };
    if (snapshotPath) {
      await saveSnapshotAtomic(snapshotPath, snapshot);
    }
  }

  while (nextBlock <= finalizedHead) {
    const maxTo = nextBlock + range - 1n;
    const toBlock = maxTo < finalizedHead ? maxTo : finalizedHead;

    const logs = await withRetry(
      () => client.getLogs({
        address: contract,
        fromBlock: nextBlock,
        toBlock,
        events: TRANSFER_ABI,
      }),
      { retries, delayMs, sleep },
    );

    const orderedLogs = sortLogs(logs);
    let working = { ...snapshot, nextBlock: nextBlock.toString() };

    for (const log of orderedLogs) {
      const transfer = decodeTransferLog(log);
      const result = applyTransfer(working, transfer);
      working = result.snapshot;
    }

    working = {
      ...working,
      nextBlock: (toBlock + 1n).toString(),
    };
    snapshot = normalizeSnapshot(working, { chainId: expectedChainId, contract, startBlock });
    if (snapshotPath) {
      await saveSnapshotAtomic(snapshotPath, snapshot);
    }
    nextBlock = parseDecimalBlock(snapshot.nextBlock, 'snapshot.nextBlock');
  }

  const report = buildReport(snapshot, {
    chainId: expectedChainId,
    contract,
    startBlock,
    toBlock: finalizedHead,
  });

  return { snapshot, report };
}

export function parseArgs(argv) {
  const args = Array.isArray(argv) ? argv : [];
  const options = {
    untilBlock: null,
    range: DEFAULT_RANGE,
    replay: null,
    snapshot: null,
    help: false,
  };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
      continue;
    }
    if (arg === '--until-block') {
      i += 1;
      if (i >= args.length) throw new Error('--until-block requires a value');
      options.untilBlock = parseDecimalBlock(args[i], '--until-block');
      continue;
    }
    if (arg === '--range') {
      i += 1;
      if (i >= args.length) throw new Error('--range requires a value');
      options.range = parseDecimalBlock(args[i], '--range');
      if (options.range <= 0n) throw new Error('--range must be greater than zero');
      continue;
    }
    if (arg === '--replay') {
      i += 1;
      if (i >= args.length) throw new Error('--replay requires a path');
      options.replay = String(args[i]);
      continue;
    }
    if (arg === '--snapshot') {
      i += 1;
      if (i >= args.length) throw new Error('--snapshot requires a path');
      options.snapshot = String(args[i]);
      continue;
    }
    throw new Error(`Unknown argument: ${arg}`);
  }

  return options;
}

export function usageText() {
  return [
    'Usage: node src/cli.mjs [--until-block <n>] [--range <blocks>] [--replay <json>] [--snapshot <path>]',
    '',
    'Reads Sepolia USDC Transfer logs for the Salar de Uyuni research grant desk.',
    'RPC endpoint (live mode): SEPOLIA_RPC_URL or RPC_URL environment variable.',
    'Replay mode (--replay) reads a local JSON fixture and makes no network calls.',
  ].join('\n');
}

export async function loadReplayFile(replayPath) {
  const content = await readFile(replayPath, 'utf8');
  return JSON.parse(content);
}

export async function runCli(argv = process.argv.slice(2), env = process.env, io = console) {
  const options = parseArgs(argv);
  if (options.help) {
    io.log(usageText());
    return { exitCode: 0 };
  }

  let client;
  if (options.replay) {
    const replay = await loadReplayFile(options.replay);
    client = createReplayClient(replay);
  } else {
    const endpoint = env.SEPOLIA_RPC_URL || env.RPC_URL || process.env.RPC_URL;
    if (typeof endpoint !== 'string' || endpoint.trim() === '') {
      throw new Error('SEPOLIA_RPC_URL (or RPC_URL) environment variable is required unless --replay is provided');
    }
    client = createRpcClient(endpoint);
  }

  const { report } = await scanTransfers({
    client,
    chainId: CHAIN_ID,
    address: USDC_ADDRESS,
    startBlock: DEFAULT_START_BLOCK,
    untilBlock: options.untilBlock,
    range: options.range,
    snapshotPath: options.snapshot,
    retries: DEFAULT_RETRIES,
    delayMs: DEFAULT_RETRY_DELAY_MS,
  });

  io.log(JSON.stringify(report, null, 2));
  return { exitCode: 0, report };
}
