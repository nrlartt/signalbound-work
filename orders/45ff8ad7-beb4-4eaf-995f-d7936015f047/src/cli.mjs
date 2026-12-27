import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  createPublicClient,
  decodeEventLog,
  http,
  parseAbiItem,
} from 'viem';

export const CHAIN_ID = 11155111;
export const CHAIN_NAME = 'sepolia';
export const USDC_ADDRESS = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
export const START_BLOCK = 12422200n;
export const DEFAULT_BATCH_BLOCKS = 2000n;
export const DEFAULT_REORG_WINDOW = 64n;
export const DEFAULT_SNAPSHOT_PATH = 'gran-sasso-snapshot.json';
export const RPC_ENV_VAR = 'RPC_URL';
export const LEGACY_RPC_ENV_VAR = 'SEPOLIA_RPC_URL';
export const TRANSFER_EVENT_SIGNATURE =
  'event Transfer(address indexed from, address indexed to, uint256 value)';

export function buildTransferEvent() {
  // Canonical signature contains only types; no field names/indexed keywords.
  return parseAbiItem(TRANSFER_EVENT_SIGNATURE);
}

export function parseArgs(argv) {
  const args = {
    toBlock: null,
    batchBlocks: DEFAULT_BATCH_BLOCKS,
    fixture: null,
    snapshot: DEFAULT_SNAPSHOT_PATH,
    reorgWindow: DEFAULT_REORG_WINDOW,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else if (arg === '--to-block') {
      args.toBlock = parseBlockArg(readArgValue(argv, i, arg), arg);
      i += 1;
    } else if (arg === '--batch-blocks') {
      args.batchBlocks = parsePositiveBigIntArg(readArgValue(argv, i, arg), arg);
      i += 1;
    } else if (arg === '--fixture') {
      args.fixture = readArgValue(argv, i, arg);
      i += 1;
    } else if (arg === '--snapshot') {
      args.snapshot = readArgValue(argv, i, arg);
      i += 1;
    } else if (arg === '--reorg-window') {
      args.reorgWindow = parseNonNegativeBigIntArg(readArgValue(argv, i, arg), arg);
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return args;
}

function readArgValue(argv, index, arg) {
  const value = argv[index + 1];
  if (value === undefined || value.startsWith('--')) {
    throw new Error(`Missing value for ${arg}`);
  }
  return value;
}

function parseBlockArg(value, name) {
  if (!/^\d+$/.test(value)) {
    throw new Error(`${name} must be a non-negative integer`);
  }
  return BigInt(value);
}

function parsePositiveBigIntArg(value, name) {
  const parsed = parseBlockArg(value, name);
  if (parsed <= 0n) {
    throw new Error(`${name} must be greater than 0`);
  }
  return parsed;
}

function parseNonNegativeBigIntArg(value, name) {
  const parsed = parseBlockArg(value, name);
  if (parsed < 0n) {
    throw new Error(`${name} must be >= 0`);
  }
  return parsed;
}

export function normalizeAddress(value, label = 'address') {
  if (typeof value !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(value)) {
    throw new Error(`Invalid ${label}: ${String(value)}`);
  }
  return value.toLowerCase();
}

export function normalizeSnapshot(raw, expected) {
  if (raw === null || raw === undefined) {
    return emptySnapshot(expected);
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Snapshot must be a JSON object');
  }
  const chainId = Number(raw.chainId);
  if (!Number.isInteger(chainId) || chainId !== expected.chainId) {
    throw new Error(
      `Snapshot chainId mismatch: expected ${expected.chainId}, got ${String(raw.chainId)}`,
    );
  }
  const contract = normalizeAddress(raw.contract, 'snapshot contract');
  if (contract !== normalizeAddress(expected.contract, 'expected contract')) {
    throw new Error('Snapshot contract mismatch');
  }
  const startBlock = parseBlockArg(String(raw.startBlock ?? expected.startBlock), 'snapshot.startBlock');
  if (startBlock !== expected.startBlock) {
    throw new Error('Snapshot startBlock mismatch');
  }
  const nextBlock = parseBlockArg(String(raw.nextBlock ?? expected.startBlock), 'snapshot.nextBlock');
  if (nextBlock < startBlock) {
    throw new Error('Snapshot nextBlock is before startBlock');
  }
  const records = normalizeRecords(raw.records);
  return {
    version: 1,
    chainId,
    contract,
    startBlock: startBlock.toString(),
    nextBlock: nextBlock.toString(),
    records,
  };
}

function normalizeRecords(rawRecords) {
  if (rawRecords === undefined) return [];
  if (!Array.isArray(rawRecords)) {
    throw new Error('Snapshot records must be an array');
  }
  const out = [];
  const seen = new Set();
  for (const record of rawRecords) {
    const normalized = normalizeRecord(record);
    if (seen.has(normalized.id)) continue;
    seen.add(normalized.id);
    out.push(normalized);
  }
  out.sort(compareRecords);
  return out;
}

function normalizeRecord(record) {
  if (record === null || typeof record !== 'object' || Array.isArray(record)) {
    throw new Error('Snapshot record must be an object');
  }
  const transactionHash = normalizeTxHash(record.transactionHash);
  const logIndex = parseNonNegativeInteger(record.logIndex, 'record.logIndex');
  const blockNumber = parseBlockArg(String(record.blockNumber), 'record.blockNumber').toString();
  const from = normalizeAddress(record.from, 'record.from');
  const to = normalizeAddress(record.to, 'record.to');
  const value = parseBlockArg(String(record.value), 'record.value').toString();
  const id = typeof record.id === 'string' && record.id.length > 0
    ? record.id
    : `${transactionHash}:${logIndex}`;
  return { id, blockNumber, transactionHash, logIndex, from, to, value };
}

function normalizeTxHash(value) {
  if (typeof value !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(value)) {
    throw new Error(`Invalid transactionHash: ${String(value)}`);
  }
  return value.toLowerCase();
}

function parseNonNegativeInteger(value, name) {
  if (typeof value === 'number') {
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`${name} must be a non-negative integer`);
    }
    return value;
  }
  if (typeof value === 'string' && /^\d+$/.test(value)) {
    return Number(value);
  }
  throw new Error(`${name} must be a non-negative integer`);
}

export function emptySnapshot(expected) {
  return {
    version: 1,
    chainId: expected.chainId,
    contract: normalizeAddress(expected.contract, 'contract'),
    startBlock: expected.startBlock.toString(),
    nextBlock: expected.startBlock.toString(),
    records: [],
  };
}

export async function loadSnapshot(snapshotPath, expected) {
  try {
    const raw = await readFile(snapshotPath, 'utf8');
    return normalizeSnapshot(JSON.parse(raw), expected);
  } catch (err) {
    if (err && typeof err === 'object' && err.code === 'ENOENT') {
      return emptySnapshot(expected);
    }
    throw err;
  }
}

export async function writeSnapshotAtomic(snapshotPath, snapshot) {
  const dir = path.dirname(snapshotPath);
  await mkdir(dir, { recursive: true });
  const tmpPath = `${snapshotPath}.tmp`;
  const payload = JSON.stringify(snapshot, null, 2) + '\n';
  await writeFile(tmpPath, payload, 'utf8');
  await rename(tmpPath, snapshotPath);
}

export function decodeTransferLog(log, event, expectedAddress) {
  const logAddress = normalizeAddress(log.address, 'log.address');
  const contract = normalizeAddress(expectedAddress, 'expected contract');
  if (logAddress !== contract) {
    throw new Error(`Log address mismatch: ${logAddress}`);
  }
  const decoded = decodeEventLog({
    abi: [event],
    data: log.data,
    topics: log.topics,
    strict: true,
  });
  if (decoded.eventName !== 'Transfer') {
    throw new Error(`Unexpected event: ${decoded.eventName}`);
  }
  const blockNumber = parseBlockArg(String(log.blockNumber), 'log.blockNumber').toString();
  const transactionHash = normalizeTxHash(log.transactionHash);
  const logIndex = parseNonNegativeInteger(log.logIndex, 'log.logIndex');
  const from = normalizeAddress(decoded.args.from, 'decoded.from');
  const to = normalizeAddress(decoded.args.to, 'decoded.to');
  const value = typeof decoded.args.value === 'bigint'
    ? decoded.args.value
    : parseBlockArg(String(decoded.args.value), 'decoded.value');
  return {
    id: `${transactionHash}:${logIndex}`,
    blockNumber,
    transactionHash,
    logIndex,
    from,
    to,
    value: value.toString(),
  };
}

function compareRecords(a, b) {
  const ab = BigInt(a.blockNumber);
  const bb = BigInt(b.blockNumber);
  if (ab < bb) return -1;
  if (ab > bb) return 1;
  if (a.logIndex < b.logIndex) return -1;
  if (a.logIndex > b.logIndex) return 1;
  if (a.transactionHash < b.transactionHash) return -1;
  if (a.transactionHash > b.transactionHash) return 1;
  return 0;
}

export function mergeRecords(existingRecords, newRecords) {
  const merged = new Map(existingRecords.map((record) => [record.id, record]));
  for (const record of newRecords) {
    // Dedupe by stable log identity; keep the first decoded record.
    if (!merged.has(record.id)) {
      merged.set(record.id, record);
    }
  }
  const out = [...merged.values()];
  out.sort(compareRecords);
  return out;
}

export function filterRecordsForRange(records, startBlock, endBlockInclusive) {
  return records.filter((record) => {
    const bn = BigInt(record.blockNumber);
    return bn >= startBlock && bn <= endBlockInclusive;
  });
}

export async function withRetry(fn, options = {}) {
  const retries = options.retries ?? 4;
  const baseDelayMs = options.baseDelayMs ?? 100;
  const maxDelayMs = options.maxDelayMs ?? 2000;
  const sleep = options.sleep ?? defaultSleep;
  let attempt = 0;
  for (;;) {
    try {
      return await fn(attempt);
    } catch (err) {
      if (attempt >= retries) {
        throw err;
      }
      const exp = 2 ** attempt;
      const delay = Math.min(maxDelayMs, baseDelayMs * exp);
      attempt += 1;
      await sleep(delay);
    }
  }
}

function defaultSleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function computeResumeBlock(snapshot, startBlock, reorgWindow) {
  const nextBlock = BigInt(snapshot.nextBlock);
  let resume = nextBlock - reorgWindow;
  if (resume < startBlock) {
    resume = startBlock;
  }
  if (resume < 0n) {
    resume = 0n;
  }
  return resume;
}

export async function scanTransfers(options) {
  const client = options.client;
  const event = options.event ?? buildTransferEvent();
  const address = normalizeAddress(options.address ?? USDC_ADDRESS, 'contract address');
  const startBlock = options.startBlock ?? START_BLOCK;
  const batchBlocks = options.batchBlocks ?? DEFAULT_BATCH_BLOCKS;
  const reorgWindow = options.reorgWindow ?? DEFAULT_REORG_WINDOW;
  const snapshotPath = options.snapshotPath ?? DEFAULT_SNAPSHOT_PATH;
  const expectedChainId = options.expectedChainId ?? CHAIN_ID;
  const sleep = options.sleep ?? defaultSleep;
  const retries = options.retries ?? 4;
  const logger = options.logger ?? null;

  if (!client || typeof client.getChainId !== 'function') {
    throw new Error('scanTransfers requires a client with getChainId()');
  }
  if (!Number.isInteger(expectedChainId) || expectedChainId <= 0) {
    throw new Error('expectedChainId must be a positive integer');
  }
  if (batchBlocks <= 0n) {
    throw new Error('batchBlocks must be greater than 0');
  }
  if (reorgWindow < 0n) {
    throw new Error('reorgWindow must be >= 0');
  }

  const actualChainId = await withRetry(() => client.getChainId(), { retries, sleep });
  const actualChainIdNumber = Number(actualChainId);
  if (!Number.isInteger(actualChainIdNumber) || actualChainIdNumber !== expectedChainId) {
    throw new Error(
      `Chain ID mismatch: expected ${expectedChainId}, got ${String(actualChainId)}`,
    );
  }

  const expected = { chainId: expectedChainId, contract: address, startBlock };
  const snapshot = await loadSnapshot(snapshotPath, expected);
  const resumeBlock = computeResumeBlock(snapshot, startBlock, reorgWindow);

  // Reorg handling: drop records at/after the resume point so the range is re-read.
  let records = snapshot.records.filter((record) => BigInt(record.blockNumber) < resumeBlock);

  const finalizedHead = await resolveToBlock(client, options.toBlock, { retries, sleep });
  if (finalizedHead < startBlock) {
    const nextSnapshot = {
      version: 1,
      chainId: expectedChainId,
      contract: address,
      startBlock: startBlock.toString(),
      nextBlock: startBlock.toString(),
      records,
    };
    await writeSnapshotAtomic(snapshotPath, nextSnapshot);
    return {
      chainId: expectedChainId,
      contract: address,
      startBlock: startBlock.toString(),
      toBlock: finalizedHead.toString(),
      nextBlock: startBlock.toString(),
      logsProcessed: records.length,
      records,
      snapshotPath,
      resumedFromBlock: resumeBlock.toString(),
    };
  }

  let cursor = resumeBlock;
  while (cursor <= finalizedHead) {
    const rangeEnd = minBigInt(cursor + batchBlocks - 1n, finalizedHead);
    if (logger) {
      logger(`Scanning blocks ${cursor.toString()}..${rangeEnd.toString()}`);
    }
    const logs = await withRetry(
      () => client.getLogs({ address, event, fromBlock: cursor, toBlock: rangeEnd }),
      { retries, sleep },
    );
    if (!Array.isArray(logs)) {
      throw new Error('RPC getLogs returned a non-array result');
    }
    const decoded = logs.map((log) => decodeTransferLog(log, event, address));
    // Persist records before advancing the committed cursor. If decoding fails,
    // the thrown error prevents cursor advancement and the previous snapshot remains.
    records = mergeRecords(records, decoded);
    const nextBlock = rangeEnd + 1n;
    const nextSnapshot = {
      version: 1,
      chainId: expectedChainId,
      contract: address,
      startBlock: startBlock.toString(),
      nextBlock: nextBlock.toString(),
      records,
    };
    await writeSnapshotAtomic(snapshotPath, nextSnapshot);
    cursor = nextBlock;
  }

  return {
    chainId: expectedChainId,
    contract: address,
    startBlock: startBlock.toString(),
    toBlock: finalizedHead.toString(),
    nextBlock: cursor.toString(),
    logsProcessed: records.length,
    records,
    snapshotPath,
    resumedFromBlock: resumeBlock.toString(),
  };
}

function minBigInt(a, b) {
  return a < b ? a : b;
}

async function resolveToBlock(client, toBlockOption, retryOptions) {
  if (toBlockOption !== null && toBlockOption !== undefined) {
    return BigInt(toBlockOption);
  }
  if (typeof client.getBlock === 'function') {
    const block = await withRetry(() => client.getBlock({ blockTag: 'finalized' }), retryOptions);
    if (block && block.number !== undefined && block.number !== null) {
      return BigInt(block.number);
    }
  }
  if (typeof client.getBlockNumber === 'function') {
    const head = await withRetry(() => client.getBlockNumber(), retryOptions);
    return BigInt(head);
  }
  throw new Error('Client must provide getBlock({blockTag:"finalized"}) or getBlockNumber()');
}

export function aggregateTransfers(records, options = {}) {
  const topN = options.topN ?? 5;
  const wallets = new Map();

  for (const record of records) {
    const value = BigInt(record.value);
    const from = normalizeAddress(record.from, 'record.from');
    const to = normalizeAddress(record.to, 'record.to');

    const fromEntry = getOrCreateWallet(wallets, from);
    fromEntry.outflow += value;
    fromEntry.transferCount += 1;
    addCounterparty(fromEntry.counterparties, to, value);

    const toEntry = getOrCreateWallet(wallets, to);
    toEntry.inflow += value;
    toEntry.transferCount += 1;
    addCounterparty(toEntry.counterparties, from, value);
  }

  const sortedAddresses = [...wallets.keys()].sort();
  const out = {};
  for (const address of sortedAddresses) {
    const entry = wallets.get(address);
    const net = entry.inflow - entry.outflow;
    out[address] = {
      inflow: entry.inflow.toString(),
      outflow: entry.outflow.toString(),
      net: net.toString(),
      transferCount: entry.transferCount,
      topCounterparties: formatTopCounterparties(entry.counterparties, topN),
    };
  }
  return out;
}

function getOrCreateWallet(wallets, address) {
  let entry = wallets.get(address);
  if (!entry) {
    entry = {
      inflow: 0n,
      outflow: 0n,
      transferCount: 0,
      counterparties: new Map(),
    };
    wallets.set(address, entry);
  }
  return entry;
}

function addCounterparty(counterparties, address, value) {
  let entry = counterparties.get(address);
  if (!entry) {
    entry = { address, transfers: 0, volume: 0n };
    counterparties.set(address, entry);
  }
  entry.transfers += 1;
  entry.volume += value;
}

function formatTopCounterparties(counterparties, topN) {
  return [...counterparties.values()]
    .sort((a, b) => {
      if (b.transfers !== a.transfers) return b.transfers - a.transfers;
      if (b.volume > a.volume) return 1;
      if (b.volume < a.volume) return -1;
      if (a.address < b.address) return -1;
      if (a.address > b.address) return 1;
      return 0;
    })
    .slice(0, topN)
    .map((entry) => ({
      address: entry.address,
      transfers: entry.transfers,
      volume: entry.volume.toString(),
    }));
}

export function buildSummary(scanResult) {
  const wallets = aggregateTransfers(scanResult.records, { topN: 5 });
  return {
    project: 'Gran Sasso subterranean physics grant ledger',
    network: CHAIN_NAME,
    chainId: scanResult.chainId,
    contract: scanResult.contract,
    event: TRANSFER_EVENT_SIGNATURE,
    startBlock: scanResult.startBlock,
    toBlock: scanResult.toBlock,
    nextBlock: scanResult.nextBlock,
    logsProcessed: scanResult.logsProcessed,
    uniqueWallets: Object.keys(wallets).length,
    wallets,
  };
}

export async function loadFixture(fixturePath) {
  const raw = await readFile(fixturePath, 'utf8');
  const parsed = JSON.parse(raw);
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Fixture must be a JSON object');
  }
  const chainId = Number(parsed.chainId ?? CHAIN_ID);
  const address = normalizeAddress(parsed.address ?? USDC_ADDRESS, 'fixture.address');
  const startBlock = parseBlockArg(String(parsed.startBlock ?? START_BLOCK), 'fixture.startBlock');
  const toBlock = parseBlockArg(String(parsed.toBlock ?? parsed.startBlock ?? START_BLOCK), 'fixture.toBlock');
  const logs = Array.isArray(parsed.logs) ? parsed.logs : [];
  return { chainId, address, startBlock, toBlock, logs };
}

export function createFixtureClient(fixture) {
  // Offline fixture client: no network calls, deterministic responses.
  return {
    async getChainId() {
      return fixture.chainId;
    },
    async getBlock({ blockTag }) {
      if (blockTag !== 'finalized') {
        throw new Error(`Unsupported blockTag in fixture client: ${String(blockTag)}`);
      }
      return { number: fixture.toBlock };
    },
    async getBlockNumber() {
      return fixture.toBlock;
    },
    async getLogs({ address, fromBlock, toBlock }) {
      const expected = normalizeAddress(fixture.address, 'fixture.address');
      const got = normalizeAddress(address, 'getLogs.address');
      if (got !== expected) {
        throw new Error(`Fixture getLogs address mismatch: ${got}`);
      }
      return fixture.logs.filter((log) => {
        const bn = BigInt(log.blockNumber);
        return bn >= BigInt(fromBlock) && bn <= BigInt(toBlock);
      });
    },
  };
}

function printUsage() {
  return [
    'Usage: node src/cli.mjs [--to-block N] [--batch-blocks N] [--snapshot PATH] [--reorg-window N] [--fixture PATH]',
    '',
    'Reads RPC endpoint from RPC_URL environment variable unless --fixture is provided.',
    'Outputs a JSON summary to stdout. Read-only: no transactions are sent.',
  ].join('\n');
}

export async function runCli(argv = process.argv.slice(2), env = process.env, io = console) {
  const args = parseArgs(argv);
  if (args.help) {
    io.log(printUsage());
    return 0;
  }

  let client;
  let toBlock = args.toBlock;
  let chainId = CHAIN_ID;
  let address = USDC_ADDRESS;
  let startBlock = START_BLOCK;

  if (args.fixture) {
    const fixture = await loadFixture(args.fixture);
    client = createFixtureClient(fixture);
    chainId = fixture.chainId;
    address = fixture.address;
    startBlock = fixture.startBlock;
    if (toBlock === null) {
      toBlock = fixture.toBlock;
    }
  } else {
    // RPC endpoint is read from an environment variable only at runtime (never inlined).
    // Literal reference required by delivery contract:
    const endpointFromProcessEnv = process.env.RPC_URL;
    const endpoint = endpointFromProcessEnv || env[RPC_ENV_VAR] || env[LEGACY_RPC_ENV_VAR];
    if (typeof endpoint !== 'string' || endpoint.trim() === '') {
      throw new Error(`${RPC_ENV_VAR} environment variable is required when --fixture is not used (also accepts ${LEGACY_RPC_ENV_VAR})`);
    }
    client = createPublicClient({ transport: http(endpoint) });
  }

  const scanResult = await scanTransfers({
    client,
    event: buildTransferEvent(),
    address,
    startBlock,
    toBlock,
    batchBlocks: args.batchBlocks,
    reorgWindow: args.reorgWindow,
    snapshotPath: args.snapshot,
    expectedChainId: chainId,
  });

  const summary = buildSummary(scanResult);
  io.log(JSON.stringify(summary, null, 2));
  return 0;
}

export function isMainModule(metaUrl, argv1 = process.argv[1]) {
  if (!argv1) return false;
  return metaUrl === pathToFileURL(argv1).href;
}

// CLI entry guard: importing this module never starts the CLI or reads RPC config.
if (isMainModule(import.meta.url, process.argv[1])) {
  runCli().catch((err) => {
    const message = err && typeof err === 'object' && 'message' in err ? err.message : String(err);
    console.error(message);
    process.exitCode = 1;
  });
}
