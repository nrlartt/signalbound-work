import { createPublicClient, http } from 'viem';
import { sepolia } from 'viem/chains';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  decodeModifyLiquidity,
  CHAIN_ID,
  POOL_MANAGER,
  START_BLOCK,
  MAX_WINDOW,
  MODIFY_LIQUIDITY_EVENT
} from './decode.mjs';

export async function scanRange(client, fromBlock, toBlock, onLog) {
  const logs = await client.getLogs({
    address: POOL_MANAGER,
    event: MODIFY_LIQUIDITY_EVENT,
    fromBlock,
    toBlock
  });
  for (const log of logs) {
    onLog(decodeModifyLiquidity(log));
  }
  return logs.length;
}

export async function runScan({
  client,
  fromBlock,
  toBlock,
  onLog,
  retry = 3,
  delay = 250,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms))
}) {
  // F1: default delay is positive so transient RPC retries back off unless caller explicitly disables it.
  let cursor = fromBlock;
  let window = MAX_WINDOW;
  while (cursor <= toBlock) {
    const remaining = toBlock - cursor + 1n;
    if (window > remaining) window = remaining;
    const end = cursor + window - 1n;
    let attempt = 0;
    let ok = false;
    while (attempt < retry && !ok) {
      try {
        await scanRange(client, cursor, end, onLog);
        ok = true;
      } catch (e) {
        const msg = String(e && e.message ? e.message : e);
        if (/too large|range/i.test(msg)) {
          if (window <= 1n) {
            throw new Error('block window cannot be reduced below 1 block');
          }
          window = window / 2n;
          if (window < 1n) window = 1n;
          break;
        }
        attempt++;
        if (attempt >= retry) throw e;
        if (delay > 0) await sleep(delay * attempt);
      }
    }
    if (ok) {
      cursor = end + 1n;
      window = MAX_WINDOW;
    }
  }
  return cursor;
}

export async function main() {
  const rpcUrl = process.env.LIQ_RPC_URL;
  if (!rpcUrl) {
    console.error('LIQ_RPC_URL is required');
    process.exit(1);
  }
  const args = process.argv.slice(2);
  let toBlock = null;
  let outDir = './out';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--to-block') {
      const value = args[++i];
      if (value === undefined) {
        console.error('--to-block requires a value');
        process.exit(1);
      }
      toBlock = BigInt(value);
    } else if (args[i] === '--out') {
      const value = args[++i];
      if (value === undefined) {
        console.error('--out requires a value');
        process.exit(1);
      }
      outDir = value;
    }
  }

  const client = createPublicClient({ chain: sepolia, transport: http(rpcUrl) });
  const chainId = await client.getChainId();
  if (chainId !== CHAIN_ID) {
    console.error('chain id mismatch', chainId);
    process.exit(1);
  }
  const head = toBlock !== null ? toBlock : await client.getBlockNumber({ blockTag: 'finalized' });

  await mkdir(outDir, { recursive: true });
  const records = [];
  const seen = new Set();
  await runScan({
    client,
    fromBlock: START_BLOCK,
    toBlock: head,
    onLog: (r) => {
      const key = r.txHash + ':' + String(r.logIndex);
      if (seen.has(key)) return;
      seen.add(key);
      records.push(r);
    },
    delay: 250
  });

  const poolTallies = new Map();
  const providerCounts = new Map();
  for (const r of records) {
    const t = poolTallies.get(r.poolId) || { adds: 0, removes: 0 };
    if (r.isAdd) t.adds++;
    else t.removes++;
    poolTallies.set(r.poolId, t);
    providerCounts.set(r.sender, (providerCounts.get(r.sender) || 0) + 1);
  }

  const topProviders = [...providerCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 20)
    .map(([sender, count]) => ({ sender, count }));

  const ndjson = records.map((r) => JSON.stringify(r)).join('\n') + (records.length ? '\n' : '');
  await writeFile(join(outDir, 'liquidity.ndjson'), ndjson);
  await writeFile(join(outDir, 'pool-tallies.json'), JSON.stringify(Object.fromEntries(poolTallies), null, 2));
  await writeFile(join(outDir, 'top-providers.json'), JSON.stringify(topProviders, null, 2));
  console.log('done', records.length);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err && err.message ? err.message : err);
    process.exit(1);
  });
}
