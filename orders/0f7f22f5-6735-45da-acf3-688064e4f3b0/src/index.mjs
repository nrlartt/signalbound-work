import { createPublicClient, http, parseAbiItem, decodeEventLog } from 'viem';
import { sepolia } from 'viem/chains';
import { writeFile, readFile, mkdir, rename } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

export const ATTESTED = parseAbiItem('event Attested(address indexed attester, bytes32 indexed docHash, string uri, uint64 expiresAt)');
export const REVOKED = parseAbiItem('event Revoked(address indexed attester, bytes32 indexed docHash, uint64 revokedAt)');

export function keyOf(attester, docHash) {
  return attester.toLowerCase() + ':' + docHash.toLowerCase();
}

export function applyLog(state, log) {
  const decoded = decodeEventLog({
    abi: [ATTESTED, REVOKED],
    data: log.data,
    topics: log.topics,
    strict: true
  });
  const attester = decoded.args.attester;
  const docHash = decoded.args.docHash;
  const k = keyOf(attester, docHash);
  if (decoded.eventName === 'Attested') {
    state.set(k, {
      attester,
      docHash,
      uri: decoded.args.uri,
      expiresAt: decoded.args.expiresAt.toString(),
      revoked: false,
      revokedAt: null,
      txHash: log.transactionHash,
      logIndex: Number(log.logIndex)
    });
  } else {
    const prev = state.get(k);
    const record = {
      attester,
      docHash,
      uri: prev ? prev.uri : null,
      expiresAt: prev ? prev.expiresAt : null,
      revoked: true,
      revokedAt: decoded.args.revokedAt.toString(),
      txHash: log.transactionHash,
      logIndex: Number(log.logIndex)
    };
    state.set(k, record);
  }
  return state;
}

export async function scan({ client, address, fromBlock, toBlock, chunkSize = 1000n, onLog }) {
  const chainId = await client.getChainId();
  if (chainId !== 11155111) throw new Error('wrong chain: ' + chainId);
  let cursor = fromBlock;
  const seen = new Set();
  const state = new Map();
  while (cursor <= toBlock) {
    const end = cursor + chunkSize - 1n > toBlock ? toBlock : cursor + chunkSize - 1n;
    const logs = await client.getLogs({ address, fromBlock: cursor, toBlock: end, events: [ATTESTED, REVOKED] });
    for (const log of logs) {
      const id = log.transactionHash + ':' + String(log.logIndex);
      if (seen.has(id)) continue;
      seen.add(id);
      applyLog(state, log);
      if (onLog) onLog(log);
    }
    cursor = end + 1n;
  }
  return { state, nextBlock: toBlock + 1n };
}

export async function loadSnapshot(path) {
  try {
    const raw = await readFile(path, 'utf8');
    const j = JSON.parse(raw);
    const records = new Map(
      (j.records || []).map((r) => [keyOf(r.attester, r.docHash), r])
    );
    return { records, nextBlock: BigInt(j.nextBlock) };
  } catch (e) {
    if (e && e.code === 'ENOENT') return { records: new Map(), nextBlock: null };
    throw e;
  }
}

export async function saveSnapshot(path, snapshot) {
  await mkdir(dirname(path), { recursive: true });
  const tmp = path + '.tmp';
  await writeFile(tmp, JSON.stringify(snapshot, null, 2));
  await rename(tmp, path);
}

export function readConfig(env = process.env) {
  // RPC endpoint is read from an environment variable and never hardcoded.
  const endpoint = process.env.RPC_URL;
  const rpcUrl = env === process.env ? endpoint : env.RPC_URL;
  const address = env.CONTRACT_ADDRESS;
  const fromBlock = env.FROM_BLOCK;
  const toBlock = env.TO_BLOCK;
  if (!rpcUrl || !address || !fromBlock || !toBlock) {
    throw new Error('missing env: RPC_URL, CONTRACT_ADDRESS, FROM_BLOCK, TO_BLOCK are required');
  }
  return { rpcUrl, address, fromBlock: BigInt(fromBlock), toBlock: BigInt(toBlock) };
}

export async function main(env = process.env) {
  const cfg = readConfig(env);
  const client = createPublicClient({ chain: sepolia, transport: http(cfg.rpcUrl) });
  const { state, nextBlock } = await scan({
    client,
    address: cfg.address,
    fromBlock: cfg.fromBlock,
    toBlock: cfg.toBlock
  });
  const snapshot = { nextBlock: nextBlock.toString(), records: [...state.values()] };
  process.stdout.write(JSON.stringify(snapshot, null, 2) + '\n');
  return snapshot;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  main().catch((e) => {
    console.error(e.message || e);
    process.exit(1);
  });
}
