import { createPublicClient, http, parseAbiItem, decodeEventLog, encodeEventTopics } from 'viem';
import { sepolia } from 'viem/chains';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

export const EXPECTED_CHAIN_ID = 11155111;
export const DEPOSITED = parseAbiItem('event Deposited(address,uint256)');
export const WITHDRAWN = parseAbiItem('event Withdrawn(address,uint256)');
export const EVENTS = [DEPOSITED, WITHDRAWN];
export const DEPOSITED_TOPIC = encodeEventTopics({ abi: [DEPOSITED] })[0];
export const WITHDRAWN_TOPIC = encodeEventTopics({ abi: [WITHDRAWN] })[0];

function netKey(address) {
  return String(address).toLowerCase();
}

function dedupeKey(log) {
  return `${String(log.transactionHash).toLowerCase()}:${String(log.logIndex)}`;
}

export function decodeVaultLog(log) {
  const topic0 = log.topics?.[0];
  let event;
  if (topic0 === DEPOSITED_TOPIC) event = DEPOSITED;
  else if (topic0 === WITHDRAWN_TOPIC) event = WITHDRAWN;
  else throw new Error(`unknown event topic: ${String(topic0)}`);
  const decoded = decodeEventLog({ abi: [event], data: log.data, topics: log.topics, strict: true });
  const args = decoded.args;
  return {
    eventName: decoded.eventName,
    address: args[0],
    amount: args[1],
  };
}

export function applyLog(records, log) {
  const key = dedupeKey(log);
  if (records.has(key)) return false;
  const decoded = decodeVaultLog(log);
  const addr = netKey(decoded.address);
  const existing = records.get(addr);
  const rec = existing || { address: addr, netDeposits: 0n, deposits: 0, withdrawals: 0 };
  if (decoded.eventName === 'Deposited') {
    rec.netDeposits = rec.netDeposits + decoded.amount;
    rec.deposits = rec.deposits + 1;
  } else if (decoded.eventName === 'Withdrawn') {
    rec.netDeposits = rec.netDeposits - decoded.amount;
    rec.withdrawals = rec.withdrawals + 1;
  } else {
    throw new Error(`unknown event: ${decoded.eventName}`);
  }
  records.set(addr, rec);
  records.set(key, { id: key, seen: true });
  return true;
}

export async function loadSnapshot(path) {
  try {
    const raw = await readFile(path, 'utf8');
    const obj = JSON.parse(raw);
    const records = new Map();
    for (const r of (obj.records || [])) {
      if (r && r.address) {
        records.set(String(r.address).toLowerCase(), {
          address: String(r.address).toLowerCase(),
          netDeposits: BigInt(r.netDeposits),
          deposits: Number(r.deposits),
          withdrawals: Number(r.withdrawals),
        });
      } else if (r && r.id) {
        records.set(String(r.id), { id: String(r.id), seen: true });
      }
    }
    const nextBlock = obj.nextBlock === null || obj.nextBlock === undefined ? null : BigInt(obj.nextBlock);
    return { nextBlock, records };
  } catch (e) {
    if (e && e.code === 'ENOENT') return { nextBlock: null, records: new Map() };
    throw e;
  }
}

export async function saveSnapshot(path, nextBlock, records) {
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.tmp`;
  const serializable = [...records.values()].map((r) => {
    if (r && r.address && typeof r.netDeposits === 'bigint') {
      return {
        address: r.address,
        netDeposits: r.netDeposits.toString(),
        deposits: r.deposits,
        withdrawals: r.withdrawals,
      };
    }
    return r;
  });
  const obj = {
    nextBlock: nextBlock.toString(),
    records: serializable,
  };
  await writeFile(tmp, JSON.stringify(obj));
  await rename(tmp, path);
}

export async function runIndexer({ client, address, fromBlock, toBlock, snapshotPath, retryDelay = 0, chunkSize = 1000n }) {
  const chainId = await client.getChainId();
  if (chainId !== EXPECTED_CHAIN_ID) {
    throw new Error(`chain id mismatch: expected ${EXPECTED_CHAIN_ID}, got ${chainId}`);
  }
  const snap = await loadSnapshot(snapshotPath);
  const records = snap.records;
  let cursor = snap.nextBlock !== null ? snap.nextBlock : BigInt(fromBlock);
  const end = BigInt(toBlock);
  const step = BigInt(chunkSize);
  if (step <= 0n) throw new Error('chunkSize must be positive');
  while (cursor <= end) {
    const chunkEnd = cursor + step - 1n < end ? cursor + step - 1n : end;
    let logs;
    try {
      logs = await client.getLogs({
        address,
        events: EVENTS,
        fromBlock: cursor,
        toBlock: chunkEnd,
      });
    } catch (e) {
      if (retryDelay > 0) await new Promise((r) => setTimeout(r, retryDelay));
      throw e;
    }
    for (const log of logs) {
      applyLog(records, log);
    }
    await saveSnapshot(snapshotPath, chunkEnd + 1n, records);
    cursor = chunkEnd + 1n;
  }
  return { records, nextBlock: cursor };
}

export function toSnapshot(records, nextBlock) {
  const out = [];
  for (const v of records.values()) {
    if (v && v.address && typeof v.netDeposits === 'bigint') {
      out.push({
        address: v.address,
        netDeposits: v.netDeposits.toString(),
        deposits: v.deposits,
        withdrawals: v.withdrawals,
      });
    }
  }
  out.sort((a, b) => a.address.localeCompare(b.address));
  return {
    nextBlock: nextBlock.toString(),
    records: out,
  };
}

export function readConfig(env = process.env) {
  // RPC endpoint is read from an environment variable (never hardcoded).
  const endpoint = process.env.RPC_URL;
  const rpcUrl = env === process.env ? endpoint : env.RPC_URL;
  const contractAddress = env.CONTRACT_ADDRESS;
  const fromBlock = env.FROM_BLOCK;
  const toBlock = env.TO_BLOCK;
  if (!rpcUrl || !contractAddress || fromBlock === undefined || fromBlock === '' || toBlock === undefined || toBlock === '') {
    throw new Error('missing env: RPC_URL, CONTRACT_ADDRESS, FROM_BLOCK, TO_BLOCK');
  }
  return {
    rpcUrl,
    contractAddress,
    fromBlock: BigInt(fromBlock),
    toBlock: BigInt(toBlock),
    snapshotPath: env.SNAPSHOT_PATH || 'snapshot.json',
  };
}

export async function main(env = process.env) {
  const config = readConfig(env);
  const client = createPublicClient({ chain: sepolia, transport: http(config.rpcUrl) });
  const { records, nextBlock } = await runIndexer({
    client,
    address: config.contractAddress,
    fromBlock: config.fromBlock,
    toBlock: config.toBlock,
    snapshotPath: config.snapshotPath,
  });
  const snapshot = toSnapshot(records, nextBlock);
  process.stdout.write(`${JSON.stringify(snapshot)}\n`);
  return snapshot;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(e.message || String(e));
    process.exit(1);
  });
}
