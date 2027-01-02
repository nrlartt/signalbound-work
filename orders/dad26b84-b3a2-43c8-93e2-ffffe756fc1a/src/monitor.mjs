import { pathToFileURL } from 'node:url';

// Endpoint is supplied by the RPC_URL environment variable.
const endpoint = process.env.RPC_URL;

const DEFAULTS = {
  POLL_INTERVAL_MS: 15000,
  MAX_BLOCK_AGE_SEC: 60,
  MAX_LAG_BLOCKS: 4,
  ALARM_AFTER_CONSECUTIVE_ERRORS: 3,
  ALARM_COOLDOWN_MS: 60000,
  REQUEST_TIMEOUT_MS: 10000
};

function readPositiveInt(name, value, fallback) {
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) {
    throw new Error(`configuration error: ${name} must be a non-negative number`);
  }
  return Math.floor(n);
}

export function readConfig(env = process.env) {
  const rpcUrl = env.RPC_URL;
  if (!rpcUrl || typeof rpcUrl !== 'string' || rpcUrl.trim() === '') {
    throw new Error('configuration error: RPC_URL is required');
  }
  return {
    endpoint: rpcUrl,
    pollIntervalMs: readPositiveInt('POLL_INTERVAL_MS', env.POLL_INTERVAL_MS, DEFAULTS.POLL_INTERVAL_MS),
    maxBlockAgeSec: readPositiveInt('MAX_BLOCK_AGE_SEC', env.MAX_BLOCK_AGE_SEC, DEFAULTS.MAX_BLOCK_AGE_SEC),
    maxLagBlocks: readPositiveInt('MAX_LAG_BLOCKS', env.MAX_LAG_BLOCKS, DEFAULTS.MAX_LAG_BLOCKS),
    alarmAfterConsecutiveErrors: readPositiveInt('ALARM_AFTER_CONSECUTIVE_ERRORS', env.ALARM_AFTER_CONSECUTIVE_ERRORS, DEFAULTS.ALARM_AFTER_CONSECUTIVE_ERRORS),
    alarmCooldownMs: readPositiveInt('ALARM_COOLDOWN_MS', env.ALARM_COOLDOWN_MS, DEFAULTS.ALARM_COOLDOWN_MS),
    requestTimeoutMs: readPositiveInt('REQUEST_TIMEOUT_MS', env.REQUEST_TIMEOUT_MS, DEFAULTS.REQUEST_TIMEOUT_MS)
  };
}

export function evaluateStatus({ latestBlock, blockTimestampSec, nowMs, maxBlockAgeSec, maxLagBlocks, peerLatestBlock, consecutiveErrors }) {
  const blockAgeSec = blockTimestampSec == null
    ? null
    : Math.max(0, Math.floor((nowMs - blockTimestampSec * 1000) / 1000));
  const lag = (peerLatestBlock != null && latestBlock != null)
    ? Math.max(0, peerLatestBlock - latestBlock)
    : 0;
  let status = 'ok';
  if (consecutiveErrors > 0) status = 'degraded';
  if (lag > maxLagBlocks) status = 'degraded';
  if (blockAgeSec != null && blockAgeSec > maxBlockAgeSec) status = 'stalled';
  return {
    status,
    latestBlock: latestBlock == null ? null : latestBlock,
    blockAgeSec,
    checkedAt: new Date(nowMs).toISOString(),
    consecutiveErrors
  };
}

export function decideAlarm({ consecutiveErrors, alarmAfterConsecutiveErrors, lastAlarmAtMs, nowMs, alarmCooldownMs }) {
  if (consecutiveErrors < alarmAfterConsecutiveErrors) {
    return { alarm: false, reason: null };
  }
  if (lastAlarmAtMs != null && (nowMs - lastAlarmAtMs) < alarmCooldownMs) {
    return { alarm: false, reason: 'cooldown' };
  }
  return { alarm: true, reason: 'consecutive_rpc_errors' };
}

async function rpcCall(rpcUrl, fetcher, body, signal, timeoutMs) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const combined = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
  const res = await fetcher(rpcUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: combined
  });
  if (!res || typeof res.json !== 'function') {
    throw new Error('invalid RPC response');
  }
  const json = await res.json();
  if (!json || json.error) {
    throw new Error('RPC error response');
  }
  return json.result;
}

export async function fetchLatestBlock(rpcUrl, fetcher = fetch, signal, timeoutMs = DEFAULTS.REQUEST_TIMEOUT_MS) {
  const result = await rpcCall(
    rpcUrl,
    fetcher,
    { jsonrpc: '2.0', id: 1, method: 'eth_getBlockByNumber', params: ['latest', false] },
    signal,
    timeoutMs
  );
  if (!result || typeof result.number !== 'string' || typeof result.timestamp !== 'string') {
    throw new Error('invalid block response');
  }
  const number = Number.parseInt(result.number, 16);
  const timestamp = Number.parseInt(result.timestamp, 16);
  if (!Number.isFinite(number) || !Number.isFinite(timestamp)) {
    throw new Error('invalid block fields');
  }
  return { number, timestamp };
}

export async function fetchPeerHead(rpcUrl, fetcher = fetch, signal, timeoutMs = DEFAULTS.REQUEST_TIMEOUT_MS) {
  const result = await rpcCall(
    rpcUrl,
    fetcher,
    { jsonrpc: '2.0', id: 2, method: 'eth_blockNumber', params: [] },
    signal,
    timeoutMs
  );
  if (typeof result !== 'string') {
    throw new Error('invalid blockNumber response');
  }
  const number = Number.parseInt(result, 16);
  if (!Number.isFinite(number)) {
    throw new Error('invalid blockNumber value');
  }
  return number;
}

export async function tick(state, cfg, fetcher = fetch, nowMs = Date.now(), signal) {
  try {
    const block = await fetchLatestBlock(cfg.endpoint, fetcher, signal, cfg.requestTimeoutMs);
    let peerHead = block.number;
    try {
      peerHead = await fetchPeerHead(cfg.endpoint, fetcher, signal, cfg.requestTimeoutMs);
    } catch {
      peerHead = block.number;
    }
    state.consecutiveErrors = 0;
    state.latestBlock = block.number;
    state.latestTimestampSec = block.timestamp;
    state.peerLatestBlock = peerHead;
    return evaluateStatus({
      latestBlock: block.number,
      blockTimestampSec: block.timestamp,
      nowMs,
      maxBlockAgeSec: cfg.maxBlockAgeSec,
      maxLagBlocks: cfg.maxLagBlocks,
      peerLatestBlock: peerHead,
      consecutiveErrors: 0
    });
  } catch {
    state.consecutiveErrors += 1;
    return {
      status: 'degraded',
      latestBlock: state.latestBlock ?? null,
      blockAgeSec: state.latestTimestampSec == null
        ? null
        : Math.max(0, Math.floor((nowMs - state.latestTimestampSec * 1000) / 1000)),
      checkedAt: new Date(nowMs).toISOString(),
      consecutiveErrors: state.consecutiveErrors
    };
  }
}

export function createInitialState() {
  return {
    consecutiveErrors: 0,
    latestBlock: null,
    latestTimestampSec: null,
    peerLatestBlock: null,
    lastAlarmAtMs: null
  };
}

async function runOnce(state, cfg, fetcher, nowMs, signal) {
  const snapshot = await tick(state, cfg, fetcher, nowMs, signal);
  console.log(JSON.stringify(snapshot));
  const alarm = decideAlarm({
    consecutiveErrors: state.consecutiveErrors,
    alarmAfterConsecutiveErrors: cfg.alarmAfterConsecutiveErrors,
    lastAlarmAtMs: state.lastAlarmAtMs,
    nowMs,
    alarmCooldownMs: cfg.alarmCooldownMs
  });
  if (alarm.alarm) {
    state.lastAlarmAtMs = nowMs;
    console.log(JSON.stringify({
      type: 'alarm',
      reason: alarm.reason,
      consecutiveErrors: state.consecutiveErrors,
      checkedAt: new Date(nowMs).toISOString()
    }));
  }
  return snapshot;
}

async function main() {
  const cfg = readConfig(process.env);
  const state = createInitialState();
  const ac = new AbortController();
  let shuttingDown = false;

  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    ac.abort();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  try {
    await runOnce(state, cfg, fetch, Date.now(), ac.signal);
    while (!ac.signal.aborted) {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, cfg.pollIntervalMs);
        if (ac.signal.aborted) {
          clearTimeout(timer);
          resolve();
          return;
        }
        ac.signal.addEventListener('abort', () => {
          clearTimeout(timer);
          reject(new Error('aborted'));
        }, { once: true });
      });
      if (ac.signal.aborted) break;
      await runOnce(state, cfg, fetch, Date.now(), ac.signal);
    }
  } catch (err) {
    if (!ac.signal.aborted) {
      const message = err && typeof err.message === 'string' && err.message.startsWith('configuration error')
        ? err.message
        : 'monitor failed';
      console.error(JSON.stringify({ error: message }));
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    const message = err && typeof err.message === 'string' && err.message.startsWith('configuration error')
      ? err.message
      : 'monitor failed';
    console.error(JSON.stringify({ error: message }));
    process.exit(1);
  });
}
