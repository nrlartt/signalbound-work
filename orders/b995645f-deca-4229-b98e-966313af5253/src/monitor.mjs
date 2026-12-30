import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const POLL_INTERVAL_MS = 120000;
export const DEFAULT_FAILURE_THRESHOLD = 3;
export const DEFAULT_STALE_THRESHOLD = 3;
export const DEFAULT_REQUEST_TIMEOUT_MS = 10000;

function normalizePositiveInteger(value, defaultValue, name) {
  if (value === undefined || value === null) return defaultValue;
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return value;
}

export function loadConfig(configPath) {
  const raw = readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('configuration must be a JSON object');
  }
  if (typeof parsed.contractAddress !== 'string' || parsed.contractAddress.trim() === '') {
    throw new Error('configuration requires contractAddress');
  }
  return {
    contractAddress: parsed.contractAddress.trim(),
    failureThreshold: normalizePositiveInteger(parsed.failureThreshold, DEFAULT_FAILURE_THRESHOLD, 'failureThreshold'),
    staleThreshold: normalizePositiveInteger(parsed.staleThreshold, DEFAULT_STALE_THRESHOLD, 'staleThreshold'),
    requestTimeoutMs: normalizePositiveInteger(parsed.requestTimeoutMs, DEFAULT_REQUEST_TIMEOUT_MS, 'requestTimeoutMs'),
    pollIntervalMs: normalizePositiveInteger(parsed.pollIntervalMs, POLL_INTERVAL_MS, 'pollIntervalMs')
  };
}

export function rpcBody(method, params) {
  return JSON.stringify({ jsonrpc: '2.0', id: 1, method, params });
}

function combineSignals(signals) {
  const active = signals.filter(Boolean);
  if (active.length === 0) return undefined;
  if (active.length === 1) return active[0];
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any(active);
  }
  const controller = new AbortController();
  const onAbort = () => {
    const reasonSignal = active.find((s) => s.aborted);
    controller.abort(reasonSignal ? reasonSignal.reason : undefined);
  };
  for (const s of active) {
    if (s.aborted) {
      onAbort();
      return controller.signal;
    }
    s.addEventListener('abort', onAbort, { once: true });
  }
  return controller.signal;
}

function isHexString(value) {
  return typeof value === 'string' && /^0[xX][0-9a-fA-F]+$/.test(value);
}

export async function pollOnce({
  endpoint,
  contractAddress,
  fetchImpl = fetch,
  requestTimeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
  signal
}) {
  const timeoutSignal = AbortSignal.timeout(requestTimeoutMs);
  const requestSignal = combineSignals([signal, timeoutSignal]);
  try {
    const blockResponse = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: rpcBody('eth_getBlockByNumber', ['latest', false]),
      signal: requestSignal
    });
    if (!blockResponse.ok) {
      return { ok: false, error: `block RPC HTTP ${blockResponse.status}` };
    }
    const blockJson = await blockResponse.json();

    const codeResponse = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: rpcBody('eth_getCode', [contractAddress, 'latest']),
      signal: requestSignal
    });
    if (!codeResponse.ok) {
      return { ok: false, error: `code RPC HTTP ${codeResponse.status}` };
    }
    const codeJson = await codeResponse.json();

    let blockNumber = blockJson?.result?.number;
    if (blockNumber === undefined && typeof blockJson?.result === 'string') {
      blockNumber = blockJson.result;
    }
    if (blockNumber === undefined && blockJson?.result?.blockNumber !== undefined) {
      blockNumber = blockJson.result.blockNumber;
    }
    const code = codeJson?.result;
    if (!isHexString(blockNumber)) {
      return { ok: false, error: 'invalid block response: missing hex block number' };
    }
    if (typeof code !== 'string') {
      return { ok: false, error: 'invalid code response: missing bytecode string' };
    }
    return { ok: true, blockNumber, code };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export function createMonitorState(config) {
  return {
    config,
    consecutiveFailures: 0,
    consecutiveStale: 0,
    lastBlockNumber: null,
    failureAlerted: false,
    staleAlerted: false
  };
}

export function processPoll(state, result, emit = (line) => console.log(JSON.stringify(line))) {
  const events = [];
  const record = (event) => {
    events.push(event);
    emit(event);
  };

  if (!result.ok) {
    state.consecutiveStale = 0;
    if (state.staleAlerted) {
      record({ type: 'recovery', condition: 'stale-block', at: new Date().toISOString() });
      state.staleAlerted = false;
    }
    state.consecutiveFailures += 1;
    if (state.consecutiveFailures >= state.config.failureThreshold && !state.failureAlerted) {
      record({
        type: 'alert',
        condition: 'rpc-failure',
        consecutive: state.consecutiveFailures,
        error: result.error,
        at: new Date().toISOString()
      });
      state.failureAlerted = true;
    }
    return events;
  }

  state.consecutiveFailures = 0;
  if (state.failureAlerted) {
    record({ type: 'recovery', condition: 'rpc-failure', at: new Date().toISOString() });
    state.failureAlerted = false;
  }

  if (state.lastBlockNumber === null) {
    state.lastBlockNumber = result.blockNumber;
    state.consecutiveStale = 1;
  } else if (result.blockNumber === state.lastBlockNumber) {
    state.consecutiveStale += 1;
    if (state.consecutiveStale >= state.config.staleThreshold && !state.staleAlerted) {
      record({
        type: 'alert',
        condition: 'stale-block',
        consecutive: state.consecutiveStale,
        blockNumber: result.blockNumber,
        at: new Date().toISOString()
      });
      state.staleAlerted = true;
    }
  } else {
    state.lastBlockNumber = result.blockNumber;
    state.consecutiveStale = 1;
    if (state.staleAlerted) {
      record({ type: 'recovery', condition: 'stale-block', at: new Date().toISOString() });
      state.staleAlerted = false;
    }
  }

  return events;
}

export function makeReading(result) {
  const reading = {
    type: 'reading',
    ok: result.ok,
    blockNumber: result.ok ? result.blockNumber : null,
    at: new Date().toISOString()
  };
  if (result.ok) {
    reading.codePresent = typeof result.code === 'string' && result.code !== '0x';
  } else {
    reading.error = result.error;
  }
  return reading;
}

export async function runMonitor({
  endpoint,
  config,
  fetchImpl = fetch,
  intervalMs = config.pollIntervalMs ?? POLL_INTERVAL_MS,
  onEvent = (line) => console.log(JSON.stringify(line)),
  signal
}) {
  const state = createMonitorState(config);
  let timer = null;
  let stopped = false;

  const stop = () => {
    stopped = true;
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  };

  if (signal) {
    if (signal.aborted) {
      stop();
    } else {
      signal.addEventListener('abort', stop, { once: true });
    }
  }

  const tick = async () => {
    if (stopped) return;
    const result = await pollOnce({
      endpoint,
      contractAddress: config.contractAddress,
      fetchImpl,
      requestTimeoutMs: config.requestTimeoutMs,
      signal
    });
    if (stopped) return;
    onEvent(makeReading(result));
    processPoll(state, result, onEvent);
  };

  await tick();
  if (!stopped) {
    timer = setInterval(() => {
      tick().catch(() => {
        // pollOnce handles expected errors; this guards unexpected defects.
      });
    }, intervalMs);
  }

  return {
    state,
    stop
  };
}

function isConfigPathLike(value) {
  return typeof value === 'string' && value.length > 0 && value !== '--' && (value.endsWith('.json') || value.includes('/') || value.includes('\\'));
}

function resolveConfigPath(argv) {
  const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const defaultPath = path.join(projectRoot, 'config.example.json');
  const envPath = process.env.MONITOR_CONFIG;
  if (isConfigPathLike(envPath)) {
    return envPath;
  }
  const rawArg = argv[2];
  if (isConfigPathLike(rawArg)) {
    return rawArg;
  }
  return defaultPath;
}

async function main() {
  // MONITOR_ENDPOINT environment variable supplies the Sepolia JSON-RPC endpoint.
  const endpoint = process.env.MONITOR_ENDPOINT;
  if (!endpoint) {
    console.error('configuration error: MONITOR_ENDPOINT is required');
    process.exit(1);
  }

  const configPath = resolveConfigPath(process.argv);

  let config;
  try {
    config = loadConfig(configPath);
  } catch (error) {
    console.error(`configuration error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }

  const controller = new AbortController();
  let monitor = null;
  const shutdown = () => {
    controller.abort();
    if (monitor) {
      monitor.stop();
    }
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  monitor = await runMonitor({
    endpoint,
    config,
    intervalMs: config.pollIntervalMs,
    signal: controller.signal,
    onEvent: (event) => console.log(JSON.stringify(event))
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(`fatal error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
}
