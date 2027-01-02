import { createPublicClient, http, parseAbiItem, decodeEventLog } from 'viem';
import { sepolia } from 'viem/chains';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

// Event signatures use types only (no field names/indexed keywords in signature string for parseAbiItem canonical form).
export const BADGE_ISSUED = parseAbiItem('event BadgeIssued(address indexed recipient, bytes32 indexed badgeId, string metadata, uint64 issuedAt)');
export const BADGE_REVOKED = parseAbiItem('event BadgeRevoked(address indexed recipient, bytes32 indexed badgeId, uint64 revokedAt)');
export const EVENTS = [BADGE_ISSUED, BADGE_REVOKED];

// RPC endpoint is read from environment variable RPC_URL (never hardcoded).
export function rpcUrlFromEnv() {
  const endpoint = process.env.RPC_URL;
  return endpoint;
}

export function validateEnv(env) {
  const rpcUrl = env.RPC_URL;
  const contractAddress = env.CONTRACT_ADDRESS;
  const fromBlock = env.FROM_BLOCK;
  const toBlock = env.TO_BLOCK;
  if (!rpcUrl) throw new Error('RPC_URL is required');
  if (!contractAddress) throw new Error('CONTRACT_ADDRESS is required');
  if (fromBlock === undefined || fromBlock === null || fromBlock === '') throw new Error('FROM_BLOCK is required');
  if (toBlock === undefined || toBlock === null || toBlock === '') throw new Error('TO_BLOCK is required');
  const from = BigInt(fromBlock);
  const to = BigInt(toBlock);
  if (from < 0n) throw new Error('FROM_BLOCK must be nonnegative');
  if (to < from) throw new Error('TO_BLOCK must be >= FROM_BLOCK');
  return { rpcUrl, contractAddress, fromBlock: from, toBlock: to };
}

export function decodeLog(log) {
  const decoded = decodeEventLog({ abi: EVENTS, data: log.data, topics: log.topics, strict: true });
  return { eventName: decoded.eventName, args: decoded.args };
}

export function applyEvent(state, log) {
  const { eventName, args } = decodeLog(log);
  const recipient = args.recipient.toLowerCase();
  const badgeId = args.badgeId;
  const key = recipient + ':' + badgeId;
  if (eventName === 'BadgeIssued') {
    state.set(key, {
      recipient,
      badgeId,
      metadata: args.metadata,
      issuedAt: args.issuedAt.toString(),
      revokedAt: null,
      txHash: log.transactionHash,
      logIndex: Number(log.logIndex)
    });
  } else if (eventName === 'BadgeRevoked') {
    const existing = state.get(key);
    if (existing) {
      existing.revokedAt = args.revokedAt.toString();
      existing.revokedTxHash = log.transactionHash;
      existing.revokedLogIndex = Number(log.logIndex);
      state.set(key, existing);
    } else {
      state.set(key, {
        recipient,
        badgeId,
        metadata: null,
        issuedAt: null,
        revokedAt: args.revokedAt.toString(),
        txHash: log.transactionHash,
        logIndex: Number(log.logIndex)
      });
    }
  }
  return state;
}

export async function scanRange(client, params) {
  const { address, fromBlock, toBlock, chunkSize = 1000n, retryDelay = 0 } = params;
  const seen = new Set();
  const state = new Map();
  let cursor = fromBlock;
  while (cursor <= toBlock) {
    const endCandidate = cursor + chunkSize - 1n;
    const end = endCandidate > toBlock ? toBlock : endCandidate;
    let logs;
    let attempts = 0;
    while (true) {
      try {
        logs = await client.getLogs({ address, fromBlock: cursor, toBlock: end, events: EVENTS });
        break;
      } catch (e) {
        attempts++;
        if (retryDelay <= 0 || attempts >= 3) throw e;
        await new Promise((r) => setTimeout(r, retryDelay));
      }
    }
    for (const log of logs) {
      const dedupKey = log.transactionHash + ':' + String(log.logIndex);
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);
      applyEvent(state, log);
    }
    cursor = end + 1n;
  }
  return { state, nextBlock: toBlock + 1n };
}

export function buildSnapshot(state, nextBlock) {
  const records = [...state.values()].sort((a, b) => {
    if (a.recipient < b.recipient) return -1;
    if (a.recipient > b.recipient) return 1;
    if (a.badgeId < b.badgeId) return -1;
    if (a.badgeId > b.badgeId) return 1;
    return 0;
  });
  const active = records.filter((r) => r.revokedAt === null).length;
  const revoked = records.filter((r) => r.revokedAt !== null).length;
  return {
    nextBlock: nextBlock.toString(),
    summary: { total: records.length, active, revoked },
    records
  };
}

export async function loadCursor(path) {
  try {
    const raw = await readFile(path, 'utf8');
    const parsed = JSON.parse(raw);
    const records = new Map((parsed.records || []).map((r) => [r.recipient + ':' + r.badgeId, r]));
    return { records, nextBlock: BigInt(parsed.nextBlock) };
  } catch (e) {
    if (e && e.code === 'ENOENT') return { records: new Map(), nextBlock: null };
    throw e;
  }
}

export async function saveSnapshotAtomic(path, snapshot) {
  await mkdir(dirname(path), { recursive: true });
  const tmp = path + '.tmp';
  await writeFile(tmp, JSON.stringify(snapshot, null, 2) + '\n');
  await rename(tmp, path);
}

export async function runIndexer(env, clientFactory, opts = {}) {
  const { rpcUrl, contractAddress, fromBlock, toBlock } = validateEnv(env);
  const client = clientFactory
    ? clientFactory(rpcUrl)
    : createPublicClient({ chain: sepolia, transport: http(rpcUrl) });
  const chainId = await client.getChainId();
  if (chainId !== 11155111) throw new Error('unexpected chainId: ' + chainId);
  const cursorPath = opts.cursorPath || null;
  let start = fromBlock;
  let state = new Map();
  if (cursorPath) {
    const loaded = await loadCursor(cursorPath);
    if (loaded.nextBlock !== null && loaded.nextBlock > start) {
      start = loaded.nextBlock;
      state = loaded.records;
    }
  }
  if (start > toBlock) {
    const snap = buildSnapshot(state, toBlock + 1n);
    if (cursorPath) await saveSnapshotAtomic(cursorPath, snap);
    return snap;
  }
  const { state: newState, nextBlock } = await scanRange(client, {
    address: contractAddress,
    fromBlock: start,
    toBlock,
    chunkSize: opts.chunkSize,
    retryDelay: opts.retryDelay
  });
  for (const [k, v] of newState) state.set(k, v);
  const snap = buildSnapshot(state, nextBlock);
  if (cursorPath) await saveSnapshotAtomic(cursorPath, snap);
  return snap;
}
