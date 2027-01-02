import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';

export function readConfig(env = process.env) {
  const endpoint = env.RPC_URL;
  try {
    if (!endpoint?.trim() || !['http:', 'https:'].includes(new URL(endpoint).protocol)) throw Error();
  } catch {
    throw new Error('RPC_URL requires an HTTP or HTTPS URL');
  }
  function setting(key, fallback) {
    const value = String(env[key] ?? fallback);
    if (!/^[1-9][0-9]*$/.test(value) || Number(value) > 2147483647) {
      throw new Error('Invalid ' + key);
    }
    return Number(value);
  }
  return {
    endpoint,
    pollIntervalMs: setting('POLL_INTERVAL_MS', 15000),
    maxBlockAgeSec: setting('MAX_BLOCK_AGE_SEC', 60),
    maxRpcLatencyMs: setting('MAX_RPC_LATENCY_MS', 2500),
    timeoutMs: setting('RPC_TIMEOUT_MS', 10000)
  };
}

export function quantity(value) {
  if (typeof value !== 'string' || !/^0x(0|[1-9a-f][0-9a-f]*)$/i.test(value) || !Number.isSafeInteger(Number(value))) throw Error('Invalid quantity');
  return Number(value);
}

export function evaluate(block, nowMs, rpcLatencyMs, config) {
  const latestBlock = quantity(block.number);
  const blockAgeSec = Math.floor(nowMs / 1000) - quantity(block.timestamp);
  if (blockAgeSec < 0) throw Error('Future timestamp');
  const status = blockAgeSec > config.maxBlockAgeSec ? 'stalled'
    : rpcLatencyMs > config.maxRpcLatencyMs ? 'degraded' : 'ok';
  return { status, latestBlock, blockAgeSec, rpcLatencyMs, checkedAt: new Date(nowMs).toISOString(), consecutiveErrors: 0 };
}

export async function readHead(config, signal, fetcher = fetch) {
  const deadline = AbortSignal.timeout(config.timeoutMs);
  const response = await fetcher(config.endpoint, {
    method: 'POST', redirect: 'error',
    signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_getBlockByNumber', params: ['latest', false] })
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw Error('HTTP failure');
  }
  const data = await response.json();
  if (data.jsonrpc !== '2.0' || data.id !== 1 || data.error || !data.result) throw Error('RPC failure');
  return data.result;
}

export function createMonitor(config, { fetcher, now = Date.now, clock = () => performance.now() } = {}) {
  let consecutiveErrors = 0;
  return async function tick(signal) {
    const start = clock();
    const elapsed = () => Math.ceil(clock() - start);
    try {
      const block = await readHead(config, signal, fetcher);
      const snapshot = evaluate(block, now(), elapsed(), config);
      consecutiveErrors = 0;
      return snapshot;
    } catch {
      signal?.throwIfAborted();
      return { status: 'degraded', latestBlock: null, blockAgeSec: null, rpcLatencyMs: elapsed(),
        checkedAt: new Date(now()).toISOString(), consecutiveErrors: ++consecutiveErrors };
    }
  };
}

export async function main() {
  let config;
  try {
    const endpoint = process.env.RPC_URL;
    config = readConfig({ ...process.env, RPC_URL: endpoint });
  } catch (error) {
    console.error(JSON.stringify({ configurationError: error.message }));
    process.exitCode = 1;
    return;
  }
  const controller = new AbortController();
  const { signal } = controller;
  const stop = () => controller.abort();
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  const tick = createMonitor(config);
  try {
    while (!signal.aborted) {
      const start = performance.now();
      const snapshot = await tick(signal);
      if (signal.aborted) break;
      console.log(JSON.stringify(snapshot));
      await sleep(Math.max(1, config.pollIntervalMs - (performance.now() - start)), undefined, { signal });
    }
  } catch {
    if (!signal.aborted) throw Error('Worker stopped');
  } finally {
    process.off('SIGINT', stop);
    process.off('SIGTERM', stop);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {
    console.error('Monitor failed');
    process.exitCode = 1;
  });
}
