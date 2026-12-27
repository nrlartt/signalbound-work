import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const CONTRACT = '0xfff9976782d46cc05630d1f6ebab18b2324d6b14';
export const CHAIN_ID = 11155111n;
export const START_BLOCK = 12423900n;
export const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
export const DEFAULT_STEP = 1000n;
export const MAX_RETRIES = 5;
export const DEFAULT_RETRY_DELAY_MS = 250;

function isHexAddress(value) {
  return typeof value === 'string' && /^0x[0-9a-fA-F]{40}$/.test(value);
}

function normalizeAddress(word) {
  if (typeof word !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(word)) {
    throw new Error('invalid indexed address word');
  }
  const address = `0x${word.slice(-40).toLowerCase()}`;
  if (!isHexAddress(address)) {
    throw new Error('invalid indexed address');
  }
  return address;
}

function normalizeHexQuantity(value, name) {
  if (typeof value === 'string' && /^0x[0-9a-fA-F]+$/.test(value)) {
    return BigInt(value);
  }
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
    return BigInt(value);
  }
  if (typeof value === 'bigint' && value >= 0n) {
    return value;
  }
  throw new Error(`invalid ${name}`);
}

function normalizeLogIndex(value) {
  if (typeof value === 'string' && /^0x[0-9a-fA-F]+$/.test(value)) {
    return value.toLowerCase();
  }
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
    return `0x${value.toString(16)}`;
  }
  throw new Error('invalid logIndex');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function parseArgs(argv) {
  const args = {
    maxBlock: null,
    step: DEFAULT_STEP,
    mockLogs: null,
    snapshotPath: null
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--max-block') {
      const value = argv[i + 1];
      if (value === undefined) throw new Error('--max-block requires a value');
      args.maxBlock = BigInt(value);
      i += 1;
    } else if (arg === '--step') {
      const value = argv[i + 1];
      if (value === undefined) throw new Error('--step requires a value');
      args.step = BigInt(value);
      i += 1;
    } else if (arg === '--mock-logs') {
      const value = argv[i + 1];
      if (value === undefined) throw new Error('--mock-logs requires a value');
      args.mockLogs = value;
      i += 1;
    } else if (arg === '--snapshot') {
      const value = argv[i + 1];
      if (value === undefined) throw new Error('--snapshot requires a value');
      args.snapshotPath = value;
      i += 1;
    } else if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }

  if (args.step <= 0n) throw new Error('--step must be positive');
  if (args.maxBlock !== null && args.maxBlock < 0n) throw new Error('--max-block must be non-negative');
  return args;
}

export function decodeTransferLog(log) {
  if (!log || typeof log !== 'object') throw new Error('log must be an object');
  if (typeof log.address === 'string' && log.address.toLowerCase() !== CONTRACT) {
    throw new Error('log address does not match contract');
  }
  if (!Array.isArray(log.topics) || log.topics.length !== 3) {
    throw new Error('Transfer log must have 3 topics');
  }
  const [topic0, topic1, topic2] = log.topics;
  if (typeof topic0 !== 'string' || topic0.toLowerCase() !== TRANSFER_TOPIC) {
    throw new Error('unexpected event topic');
  }
  if (typeof log.data !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(log.data)) {
    throw new Error('invalid Transfer data word');
  }
  if (typeof log.transactionHash !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(log.transactionHash)) {
    throw new Error('invalid transactionHash');
  }

  const blockNumber = normalizeHexQuantity(log.blockNumber, 'blockNumber');
  const logIndex = normalizeLogIndex(log.logIndex);
  const src = normalizeAddress(topic1);
  const dst = normalizeAddress(topic2);
  const wad = BigInt(log.data);

  return {
    blockNumber,
    blockNumberHex: `0x${blockNumber.toString(16)}`,
    transactionHash: log.transactionHash.toLowerCase(),
    logIndex,
    src,
    dst,
    wad
  };
}

export function createJsonRpcClient(endpoint, fetchImpl = globalThis.fetch) {
  // RPC endpoint comes from the environment (RPC_URL or SEPOLIA_RPC_URL).
  if (typeof endpoint !== 'string' || endpoint.length === 0) {
    throw new Error('RPC_URL (or SEPOLIA_RPC_URL) environment variable is required');
  }
  if (typeof fetchImpl !== 'function') {
    throw new Error('fetch implementation is required');
  }
  let id = 0;
  return {
    async request({ method, params }) {
      id += 1;
      const res = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id, method, params })
      });
      if (!res.ok) {
        throw new Error(`RPC HTTP ${res.status}`);
      }
      const json = await res.json();
      if (json && typeof json === 'object' && json.error) {
        const message = typeof json.error.message === 'string' ? json.error.message : 'RPC error';
        throw new Error(message);
      }
      return json.result;
    }
  };
}

export async function rpcRequest(client, method, params, options = {}) {
  const retries = options.retries ?? MAX_RETRIES;
  const retryDelayMs = options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
  const sleepFn = options.sleepFn ?? sleep;
  let lastError;
  for (let attempt = 0; attempt < retries; attempt += 1) {
    try {
      return await client.request({ method, params });
    } catch (error) {
      lastError = error;
      if (attempt === retries - 1) break;
      const backoff = retryDelayMs * (2 ** attempt);
      await sleepFn(backoff);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

async function readSnapshot(snapshotPath) {
  try {
    const raw = await readFile(snapshotPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') throw new Error('invalid snapshot');
    const nextBlock = BigInt(parsed.nextBlock);
    const endBlock = BigInt(parsed.endBlock);
    const seen = Array.isArray(parsed.seen) ? parsed.seen : [];
    const accounts = parsed.accounts && typeof parsed.accounts === 'object' ? parsed.accounts : {};
    const counterparties = parsed.counterparties && typeof parsed.counterparties === 'object' ? parsed.counterparties : {};
    const transfers = BigInt(parsed.transfers ?? '0');
    const contract = typeof parsed.contract === 'string' ? parsed.contract : null;
    const chainId = parsed.chainId !== undefined ? BigInt(parsed.chainId) : null;
    return { nextBlock, endBlock, seen: new Set(seen), accounts, counterparties, transfers, contract, chainId };
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

async function writeSnapshotAtomic(snapshotPath, snapshot) {
  const dir = path.dirname(snapshotPath);
  await mkdir(dir, { recursive: true });
  const tmp = path.join(dir, `.${path.basename(snapshotPath)}.${process.pid}.tmp`);
  const data = JSON.stringify(snapshot, null, 2) + '\n';
  await writeFile(tmp, data, 'utf8');
  await rename(tmp, snapshotPath);
}

function ensureAccount(accounts, address) {
  if (!accounts[address]) {
    accounts[address] = { sent: '0', received: '0', transferCount: '0' };
  }
  return accounts[address];
}

function addCounterpartyVolume(counterparties, owner, peer, wad) {
  if (!counterparties[owner]) counterparties[owner] = {};
  const current = BigInt(counterparties[owner][peer] ?? '0');
  counterparties[owner][peer] = (current + wad).toString();
}

function applyTransfer(state, transfer) {
  const key = `${transfer.transactionHash}:${transfer.logIndex}`;
  if (state.seen.has(key)) return false;
  state.seen.add(key);
  state.transfers += 1n;

  const src = ensureAccount(state.accounts, transfer.src);
  src.sent = (BigInt(src.sent) + transfer.wad).toString();
  src.transferCount = (BigInt(src.transferCount) + 1n).toString();

  const dst = ensureAccount(state.accounts, transfer.dst);
  dst.received = (BigInt(dst.received) + transfer.wad).toString();
  dst.transferCount = (BigInt(dst.transferCount) + 1n).toString();

  addCounterpartyVolume(state.counterparties, transfer.src, transfer.dst, transfer.wad);
  addCounterpartyVolume(state.counterparties, transfer.dst, transfer.src, transfer.wad);
  return true;
}

function summarizeAccounts(accounts, counterparties) {
  return Object.keys(accounts).sort().map((account) => {
    const entry = accounts[account];
    const sent = BigInt(entry.sent);
    const received = BigInt(entry.received);
    const peers = counterparties[account] ?? {};
    let busiestCounterparty = null;
    let busiestCounterpartyVolume = 0n;
    for (const [peer, volumeStr] of Object.entries(peers)) {
      const volume = BigInt(volumeStr);
      if (
        busiestCounterparty === null ||
        volume > busiestCounterpartyVolume ||
        (volume === busiestCounterpartyVolume && peer < busiestCounterparty)
      ) {
        busiestCounterparty = peer;
        busiestCounterpartyVolume = volume;
      }
    }
    return {
      account,
      sent: sent.toString(),
      received: received.toString(),
      netVolume: (received - sent).toString(),
      transferCount: BigInt(entry.transferCount).toString(),
      busiestCounterparty,
      busiestCounterpartyVolume: busiestCounterparty === null ? '0' : busiestCounterpartyVolume.toString()
    };
  });
}

function summarizeBusiestCounterparties(counterparties) {
  const totals = [];
  for (const [account, peers] of Object.entries(counterparties)) {
    for (const [counterparty, volumeStr] of Object.entries(peers)) {
      totals.push({ account, counterparty, volume: volumeStr });
    }
  }
  totals.sort((a, b) => {
    const av = BigInt(a.volume);
    const bv = BigInt(b.volume);
    if (av === bv) {
      if (a.account === b.account) return a.counterparty.localeCompare(b.counterparty);
      return a.account.localeCompare(b.account);
    }
    return av > bv ? -1 : 1;
  });
  return totals.slice(0, 10);
}

async function loadMockLogs(mockLogsPath) {
  const raw = await readFile(mockLogsPath, 'utf8');
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('mock logs file must contain a JSON array');
  return parsed.map((log) => decodeTransferLog(log));
}

export async function runScan(options) {
  const {
    client = null,
    startBlock = START_BLOCK,
    maxBlock = null,
    step = DEFAULT_STEP,
    mockLogsPath = null,
    snapshotPath = null,
    retries = MAX_RETRIES,
    retryDelayMs = DEFAULT_RETRY_DELAY_MS,
    sleepFn = async () => {}
  } = options ?? {};

  if (step <= 0n) throw new Error('step must be positive');
  if (startBlock < 0n) throw new Error('startBlock must be non-negative');

  const mockTransfers = mockLogsPath ? await loadMockLogs(mockLogsPath) : null;

  let chainId = CHAIN_ID;
  let resolvedMaxBlock = maxBlock;

  if (!mockTransfers) {
    if (!client || typeof client.request !== 'function') {
      throw new Error('RPC client is required when mock logs are not provided');
    }
    const chainIdHex = await rpcRequest(client, 'eth_chainId', [], { retries, retryDelayMs, sleepFn });
    chainId = BigInt(chainIdHex);
    if (chainId !== CHAIN_ID) {
      throw new Error(`unexpected chainId ${chainId.toString()}; expected ${CHAIN_ID.toString()}`);
    }
    if (resolvedMaxBlock === null) {
      const finalized = await rpcRequest(client, 'eth_getBlockByNumber', ['finalized', false], { retries, retryDelayMs, sleepFn });
      if (finalized && typeof finalized === 'object' && finalized.number) {
        resolvedMaxBlock = BigInt(finalized.number);
      } else {
        const headHex = await rpcRequest(client, 'eth_blockNumber', [], { retries, retryDelayMs, sleepFn });
        resolvedMaxBlock = BigInt(headHex);
      }
    }
  } else if (resolvedMaxBlock === null) {
    let maxSeen = startBlock - 1n;
    for (const transfer of mockTransfers) {
      if (transfer.blockNumber > maxSeen) maxSeen = transfer.blockNumber;
    }
    resolvedMaxBlock = maxSeen >= startBlock ? maxSeen : startBlock;
  }

  if (resolvedMaxBlock < startBlock) {
    return {
      contract: CONTRACT,
      chainId: chainId.toString(),
      startBlock: startBlock.toString(),
      endBlock: resolvedMaxBlock.toString(),
      finalizedHeadUsed: maxBlock === null && !mockTransfers,
      transfers: '0',
      accounts: [],
      busiestCounterparties: [],
      notes: [
        'Read-only scan; no transactions sent, no keys held.',
        'max-block is before start-block; no range scanned.',
        'Per-account totals reflect only decoded Transfer events in the scanned range; they are not full token balances or complete treasury history.'
      ]
    };
  }

  let state = {
    nextBlock: startBlock,
    endBlock: resolvedMaxBlock,
    seen: new Set(),
    accounts: {},
    counterparties: {},
    transfers: 0n,
    contract: CONTRACT,
    chainId
  };

  if (snapshotPath) {
    const existing = await readSnapshot(snapshotPath);
    if (existing) {
      if (existing.contract && existing.contract.toLowerCase() !== CONTRACT) {
        throw new Error('snapshot contract does not match');
      }
      if (existing.chainId !== null && existing.chainId !== CHAIN_ID) {
        throw new Error('snapshot chainId does not match');
      }
      if (existing.nextBlock > resolvedMaxBlock + 1n) {
        throw new Error('snapshot cursor is ahead of requested maxBlock');
      }
      if (existing.nextBlock >= startBlock) {
        state = existing;
        state.endBlock = resolvedMaxBlock;
      }
    }
  }

  for (let from = state.nextBlock; from <= resolvedMaxBlock; from += step) {
    const to = from + step - 1n > resolvedMaxBlock ? resolvedMaxBlock : from + step - 1n;
    let transfers;
    if (mockTransfers) {
      transfers = mockTransfers.filter((t) => t.blockNumber >= from && t.blockNumber <= to);
    } else {
      const logs = await rpcRequest(client, 'eth_getLogs', [{
        address: CONTRACT,
        topics: [TRANSFER_TOPIC],
        fromBlock: `0x${from.toString(16)}`,
        toBlock: `0x${to.toString(16)}`
      }], { retries, retryDelayMs, sleepFn });
      if (!Array.isArray(logs)) throw new Error('eth_getLogs returned non-array');
      transfers = logs.map((log) => decodeTransferLog(log));
    }

    for (const transfer of transfers) {
      if (transfer.blockNumber < from || transfer.blockNumber > to) {
        throw new Error('decoded log outside requested range');
      }
      applyTransfer(state, transfer);
    }

    state.nextBlock = to + 1n;
    if (snapshotPath) {
      await writeSnapshotAtomic(snapshotPath, {
        chainId: CHAIN_ID.toString(),
        contract: CONTRACT,
        startBlock: startBlock.toString(),
        nextBlock: state.nextBlock.toString(),
        endBlock: state.endBlock.toString(),
        transfers: state.transfers.toString(),
        seen: [...state.seen].sort(),
        accounts: state.accounts,
        counterparties: state.counterparties
      });
    }
  }

  return {
    contract: CONTRACT,
    chainId: chainId.toString(),
    startBlock: startBlock.toString(),
    endBlock: resolvedMaxBlock.toString(),
    finalizedHeadUsed: maxBlock === null && !mockTransfers,
    transfers: state.transfers.toString(),
    accounts: summarizeAccounts(state.accounts, state.counterparties),
    busiestCounterparties: summarizeBusiestCounterparties(state.counterparties),
    notes: [
      'Read-only scan; no transactions sent, no keys held.',
      `Covers blocks ${startBlock.toString()}..${resolvedMaxBlock.toString()} only; logs outside this range are not included.`,
      'Per-account totals reflect only decoded Transfer events in the scanned range; they are not full token balances or complete treasury history.',
      'Reorg safety depends on the chosen max block. Default uses the finalized head when available; reorgs below the committed cursor are not detected and are not rewritten.'
    ]
  };
}

function usage() {
  return [
    'Usage: node src/cli.mjs [--max-block <num>] [--step <blocks>] [--mock-logs <file>] [--snapshot <file>]',
    '',
    'Reads Sepolia WETH9 Transfer logs for the Ston-Mali Peljesac cooperative treasury indexer.',
    'Read-only: no transactions are sent and no keys are used.',
    '',
    'Options:',
    '  --max-block <num>   Inclusive end block. Default: finalized head (or latest if unavailable).',
    '  --step <blocks>     Block window size for eth_getLogs (default: 1000).',
    '  --mock-logs <file>  Offline JSON array of raw logs; no RPC required.',
    '  --snapshot <file>   JSON snapshot file for restart/cursor persistence.',
    '  --help              Show this help.',
    '',
    'Environment:',
    '  RPC_URL             JSON-RPC endpoint (required unless --mock-logs is used).',
    '  SEPOLIA_RPC_URL     Alias for RPC_URL.'
  ].join('\n');
}

export async function main(argv = process.argv.slice(2), env = process.env, fetchImpl = globalThis.fetch) {
  const args = parseArgs(argv);
  if (args.help) {
    process.stdout.write(`${usage()}\n`);
    return 0;
  }

  // RPC endpoint is read from the environment; never hardcoded.
  const endpoint = args.mockLogs ? null : (env.RPC_URL || env.SEPOLIA_RPC_URL || process.env.RPC_URL);
  const client = args.mockLogs ? null : createJsonRpcClient(endpoint, fetchImpl);

  const result = await runScan({
    client,
    startBlock: START_BLOCK,
    maxBlock: args.maxBlock,
    step: args.step,
    mockLogsPath: args.mockLogs,
    snapshotPath: args.snapshotPath,
    retries: MAX_RETRIES,
    retryDelayMs: DEFAULT_RETRY_DELAY_MS,
    sleepFn: sleep
  });

  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  return 0;
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  main().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
  });
}
