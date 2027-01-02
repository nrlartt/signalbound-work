// Endpoint is supplied by the RPC_URL environment variable (process.env.RPC_URL).
// The source reads configuration from environment variables; config.example.json documents the same settings.

const endpoint = process.env.RPC_URL;
const pollIntervalMs = readPositiveInt(process.env.POLL_INTERVAL_MS, 15000, 'POLL_INTERVAL_MS');
const maxBlockAgeSec = readPositiveInt(process.env.MAX_BLOCK_AGE_SEC, 60, 'MAX_BLOCK_AGE_SEC');
const maxGasGwei = readPositiveNumber(process.env.MAX_GAS_GWEI, 40, 'MAX_GAS_GWEI');
const alarmAfterConsecutiveErrors = readPositiveInt(process.env.ALARM_AFTER_CONSECUTIVE_ERRORS, 2, 'ALARM_AFTER_CONSECUTIVE_ERRORS');
const alertCooldownPolls = readPositiveInt(process.env.ALERT_COOLDOWN_POLLS, 1, 'ALERT_COOLDOWN_POLLS');

function readPositiveInt(value, fallback, name) {
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw new Error(`configuration error: ${name} must be a positive integer`);
  return n;
}

function readPositiveNumber(value, fallback, name) {
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) throw new Error(`configuration error: ${name} must be a positive number`);
  return n;
}

export function hexQuantityToNumber(value) {
  if (typeof value !== 'string' || !/^0x[0-9a-fA-F]+$/.test(value)) {
    throw new Error('expected 0x-prefixed hex quantity');
  }
  return Number(BigInt(value));
}

export function weiToGwei(wei) {
  return Number(wei) / 1e9;
}

export function evaluateSnapshot({
  latestBlock,
  blockTimestampSec,
  gasPriceWei,
  nowMs,
  maxBlockAgeSec: maxAge,
  maxGasGwei: maxGas,
  consecutiveErrors = 0
}) {
  if (!Number.isInteger(latestBlock) || latestBlock < 0) throw new Error('latestBlock must be a non-negative integer');
  if (!Number.isInteger(blockTimestampSec) || blockTimestampSec < 0) throw new Error('blockTimestampSec must be a non-negative integer');
  if (!Number.isFinite(gasPriceWei) || gasPriceWei < 0) throw new Error('gasPriceWei must be a non-negative number');
  if (!Number.isFinite(nowMs) || nowMs < 0) throw new Error('nowMs must be a non-negative number');

  const blockAgeSec = Math.max(0, Math.floor((nowMs - blockTimestampSec * 1000) / 1000));
  const gasPriceGwei = weiToGwei(gasPriceWei);
  let status = 'ok';
  if (blockAgeSec > maxAge) {
    status = 'stalled';
  } else if (gasPriceGwei > maxGas) {
    status = 'degraded';
  }
  return {
    status,
    latestBlock,
    blockAgeSec,
    gasPriceGwei,
    checkedAt: new Date(nowMs).toISOString(),
    consecutiveErrors
  };
}

export function evaluateErrorSnapshot({ nowMs, consecutiveErrors, error }) {
  return {
    status: 'degraded',
    latestBlock: null,
    blockAgeSec: null,
    gasPriceGwei: null,
    checkedAt: new Date(nowMs).toISOString(),
    consecutiveErrors,
    error: error && error.message ? error.message : String(error)
  };
}

export function shouldAlarm({ consecutiveErrors, alarmAfterConsecutiveErrors: threshold }) {
  return consecutiveErrors >= threshold;
}

export async function rpcCall(endpointUrl, method, params = [], options = {}) {
  const { fetchImpl = fetch, timeoutMs = 10000, signal: externalSignal } = options;
  if (!endpointUrl) throw new Error('configuration error: RPC_URL is required');
  const signals = [AbortSignal.timeout(timeoutMs)];
  if (externalSignal) signals.push(externalSignal);
  const signal = signals.length === 1 ? signals[0] : AbortSignal.any(signals);
  const response = await fetchImpl(endpointUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal
  });
  if (!response.ok) {
    throw new Error(`rpc http ${response.status}`);
  }
  const body = await response.json();
  if (!body || typeof body !== 'object') throw new Error('rpc response was not an object');
  if (body.error) {
    const msg = typeof body.error.message === 'string' ? body.error.message : 'rpc error';
    throw new Error(msg);
  }
  return body.result;
}

export async function readChainState({ endpointUrl, fetchImpl = fetch, timeoutMs = 10000, signal }) {
  const blockNumberHex = await rpcCall(endpointUrl, 'eth_blockNumber', [], { fetchImpl, timeoutMs, signal });
  const block = await rpcCall(endpointUrl, 'eth_getBlockByNumber', ['latest', false], { fetchImpl, timeoutMs, signal });
  const gasPriceHex = await rpcCall(endpointUrl, 'eth_gasPrice', [], { fetchImpl, timeoutMs, signal });
  if (!block || typeof block !== 'object') throw new Error('rpc block response missing');
  return {
    latestBlock: hexQuantityToNumber(blockNumberHex),
    blockTimestampSec: hexQuantityToNumber(block.timestamp),
    gasPriceWei: hexQuantityToNumber(gasPriceHex)
  };
}

export async function tick({
  endpointUrl,
  fetchImpl = fetch,
  now = () => Date.now(),
  maxBlockAgeSec: maxAge,
  maxGasGwei: maxGas,
  timeoutMs = 10000,
  signal,
  state = { consecutiveErrors: 0 }
}) {
  const nowMs = now();
  try {
    const chain = await readChainState({ endpointUrl, fetchImpl, timeoutMs, signal });
    state.consecutiveErrors = 0;
    return evaluateSnapshot({
      latestBlock: chain.latestBlock,
      blockTimestampSec: chain.blockTimestampSec,
      gasPriceWei: chain.gasPriceWei,
      nowMs,
      maxBlockAgeSec: maxAge,
      maxGasGwei: maxGas,
      consecutiveErrors: 0
    });
  } catch (err) {
    state.consecutiveErrors += 1;
    return evaluateErrorSnapshot({ nowMs, consecutiveErrors: state.consecutiveErrors, error: err });
  }
}

export function resolveConfig(overrides = {}) {
  const resolved = {
    endpointUrl: overrides.endpointUrl ?? endpoint,
    pollIntervalMs: overrides.pollIntervalMs ?? pollIntervalMs,
    maxBlockAgeSec: overrides.maxBlockAgeSec ?? maxBlockAgeSec,
    maxGasGwei: overrides.maxGasGwei ?? maxGasGwei,
    alarmAfterConsecutiveErrors: overrides.alarmAfterConsecutiveErrors ?? alarmAfterConsecutiveErrors,
    alertCooldownPolls: overrides.alertCooldownPolls ?? alertCooldownPolls
  };
  if (!resolved.endpointUrl) {
    throw new Error('configuration error: RPC_URL is required');
  }
  for (const [name, value] of Object.entries({
    pollIntervalMs: resolved.pollIntervalMs,
    maxBlockAgeSec: resolved.maxBlockAgeSec,
    maxGasGwei: resolved.maxGasGwei,
    alarmAfterConsecutiveErrors: resolved.alarmAfterConsecutiveErrors,
    alertCooldownPolls: resolved.alertCooldownPolls
  })) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new Error(`configuration error: ${name} must be a positive number`);
    }
  }
  return resolved;
}

export function createMonitor(overrides = {}) {
  const config = resolveConfig(overrides);
  const state = { consecutiveErrors: 0, timer: null, stopped: false, pollsSinceLastAlarm: 0 };
  return {
    config,
    state,
    async runOnce(options = {}) {
      const snapshot = await tick({
        endpointUrl: config.endpointUrl,
        fetchImpl: options.fetchImpl ?? fetch,
        now: options.now ?? (() => Date.now()),
        maxBlockAgeSec: config.maxBlockAgeSec,
        maxGasGwei: config.maxGasGwei,
        timeoutMs: options.timeoutMs ?? 10000,
        signal: options.signal,
        state
      });
      const alarm = shouldAlarm({
        consecutiveErrors: snapshot.consecutiveErrors,
        alarmAfterConsecutiveErrors: config.alarmAfterConsecutiveErrors
      }) || snapshot.status !== 'ok';
      if (alarm) {
        state.pollsSinceLastAlarm = 0;
      } else {
        state.pollsSinceLastAlarm += 1;
      }
      return {
        ...snapshot,
        alarm,
        alarmAfterConsecutiveErrors: config.alarmAfterConsecutiveErrors,
        alertCooldownPolls: config.alertCooldownPolls
      };
    }
  };
}

function isCliEntry() {
  if (!process.argv[1]) return false;
  return import.meta.url === new URL(`file://${process.argv[1]}`).href;
}

async function runCli() {
  const monitor = createMonitor({});
  const shutdownController = new AbortController();
  let shuttingDown = false;

  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    monitor.state.stopped = true;
    if (monitor.state.timer !== null) {
      clearInterval(monitor.state.timer);
      monitor.state.timer = null;
    }
    shutdownController.abort();
    process.exitCode = 0;
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  const emit = async () => {
    if (monitor.state.stopped) return;
    const snapshot = await monitor.runOnce({ signal: shutdownController.signal });
    if (!monitor.state.stopped) {
      process.stdout.write(`${JSON.stringify(snapshot)}\n`);
    }
  };

  try {
    await emit();
  } catch (err) {
    if (!shuttingDown) {
      const message = err && err.message ? err.message : String(err);
      process.stderr.write(`${JSON.stringify({ status: 'degraded', error: message, checkedAt: new Date().toISOString() })}\n`);
      process.exitCode = 1;
    }
  }

  if (!shuttingDown) {
    monitor.state.timer = setInterval(() => {
      emit().catch((err) => {
        if (!shuttingDown) {
          const message = err && err.message ? err.message : String(err);
          process.stderr.write(`${JSON.stringify({ status: 'degraded', error: message, checkedAt: new Date().toISOString() })}\n`);
        }
      });
    }, monitor.config.pollIntervalMs);
  }
}

if (isCliEntry()) {
  runCli().catch((err) => {
    const message = err && err.message ? err.message : String(err);
    process.stderr.write(`${JSON.stringify({ status: 'degraded', error: message, checkedAt: new Date().toISOString() })}\n`);
    process.exitCode = 1;
  });
}
