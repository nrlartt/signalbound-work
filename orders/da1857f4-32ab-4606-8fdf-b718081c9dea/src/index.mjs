import { createPublicClient, http } from 'viem';
import { sepolia } from 'viem/chains';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeApprovalLog } from './decode.mjs';

export const CONTRACT_ADDRESS = '0x779877A7B0D9E8603169DdbD7836e478b4624789';
export const START_BLOCK = 12414000n;
export const MAX_SPAN = 2000n;
export const EXPECTED_CHAIN_ID = 11155111;
export const MAX_RETRIES = 3;

export function parseArgs(argv) {
  const args = { toBlock: null, outDir: './out' };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--to-block') { args.toBlock = BigInt(argv[++i]); }
    else if (argv[i] === '--out') { args.outDir = argv[++i]; }
  }
  return args;
}

export async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

export async function withRetries(fn, retries = MAX_RETRIES, baseDelay = 100) {
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try { return await fn(); }
    catch (e) {
      lastErr = e;
      if (i < retries) await sleep(baseDelay * (2 ** i));
    }
  }
  throw lastErr;
}

export async function fetchLogs(client, fromBlock, toBlock) {
  return withRetries(() => client.getLogs({
    address: CONTRACT_ADDRESS,
    fromBlock,
    toBlock,
    event: { type: 'event', name: 'Approval', inputs: [
      { type: 'address', name: 'owner', indexed: true },
      { type: 'address', name: 'spender', indexed: true },
      { type: 'uint256', name: 'value', indexed: false }
    ] }
  }));
}

export async function scanRange(client, fromBlock, toBlock, onLog) {
  if (toBlock - fromBlock + 1n > MAX_SPAN) {
    const mid = fromBlock + MAX_SPAN - 1n;
    await scanRange(client, fromBlock, mid, onLog);
    await scanRange(client, mid + 1n, toBlock, onLog);
    return;
  }
  let logs;
  try {
    logs = await fetchLogs(client, fromBlock, toBlock);
  } catch (e) {
    if (toBlock > fromBlock) {
      const mid = fromBlock + (toBlock - fromBlock) / 2n;
      await scanRange(client, fromBlock, mid, onLog);
      await scanRange(client, mid + 1n, toBlock, onLog);
      return;
    }
    throw e;
  }
  for (const log of logs) {
    try { onLog(decodeApprovalLog(log)); }
    catch (e) { throw e; }
  }
}

export async function loadCursor(path) {
  try {
    const raw = await readFile(path, 'utf8');
    const obj = JSON.parse(raw);
    return { nextBlock: BigInt(obj.nextBlock), records: new Map((obj.records || []).map(r => [r.id, r])) };
  } catch { return { nextBlock: START_BLOCK, records: new Map() }; }
}

export function recordId(r) { return `${r.txHash}-${r.logIndex}`; }

export async function saveSnapshot(outDir, cursor, records) {
  await mkdir(outDir, { recursive: true });
  const arr = [...records.values()];
  const lines = arr.map(r => JSON.stringify(r)).join('\n') + (arr.length ? '\n' : '');
  await writeFile(join(outDir, 'approvals.jsonl'), lines, 'utf8');
  const counts = {};
  for (const r of arr) counts[r.spender] = (counts[r.spender] || 0) + 1;
  await writeFile(join(outDir, 'spender-counts.json'), JSON.stringify(counts, null, 2), 'utf8');
  const ownerCounts = {};
  for (const r of arr) ownerCounts[r.owner] = (ownerCounts[r.owner] || 0) + 1;
  const top = Object.entries(ownerCounts).sort((a,b) => b[1]-a[1]).slice(0,20).map(([owner,count]) => ({owner,count}));
  await writeFile(join(outDir, 'top-owners.json'), JSON.stringify(top, null, 2), 'utf8');
  const tmp = join(outDir, '.cursor.tmp');
  await writeFile(tmp, JSON.stringify({ nextBlock: cursor.toString(), records: arr.map(r => ({...r, id: recordId(r)})) }), 'utf8');
  await writeFile(join(outDir, 'cursor.json'), await readFile(tmp, 'utf8'), 'utf8');
}

export async function main(argv = process.argv.slice(2), clientFactory) {
  const { toBlock: toBlockArg, outDir } = parseArgs(argv);
  const endpoint = process.env.LINK_RPC_URL;
  if (!endpoint) throw new Error('LINK_RPC_URL is required');
  const client = clientFactory ? clientFactory(endpoint) : createPublicClient({ chain: sepolia, transport: http(endpoint) });
  const chainId = await client.getChainId();
  if (chainId !== EXPECTED_CHAIN_ID) throw new Error(`chain id mismatch: ${chainId}`);
  const head = await client.getBlockNumber({ blockTag: 'finalized' });
  const toBlock = toBlockArg !== null ? toBlockArg : head;
  const cursorPath = join(outDir, 'cursor.json');
  const { nextBlock: startNext, records } = await loadCursor(cursorPath);
  let cursor = startNext < START_BLOCK ? START_BLOCK : startNext;
  if (cursor > toBlock) { await saveSnapshot(outDir, cursor, records); return; }
  await scanRange(client, cursor, toBlock, (r) => {
    records.set(recordId(r), r);
  });
  const nextBlock = toBlock + 1n;
  await saveSnapshot(outDir, nextBlock, records);
}

if (import.meta.url === fileURLToPath(process.argv[1] ? new URL(process.argv[1], 'file:') : import.meta.url)) {
  main().catch(e => { console.error(e); process.exit(1); });
}
