import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Endpoint is read from the KARST_SEPOLIA_RPC environment variable (required for live RPC mode).
// config.example.json documents this setting but is not a URL source.
const endpoint = process.env.KARST_SEPOLIA_RPC;

export const DEFAULT_INTERVAL_MS = 12000;
export const DEFAULT_FEE_CEILING_GWEI = 25;
export const DEFAULT_MAX_CONSECUTIVE_BAD_READS = 3;
export const DEFAULT_ALERT_COOLDOWN_MS = 60000;
export const DEFAULT_REQUEST_TIMEOUT_MS = 10000;

export function parseArgs(argv) {
  const args = {
    checkOnce: false,
    intervalMs: undefined,
    feeCeilingGwei: undefined,
    replayHeadersPath: undefined,
    configPath: undefined
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--check-once') {
      args.checkOnce = true;
    } else if (token === '--interval-ms') {
      args.intervalMs = Number(argv[i + 1]);
      i += 1;
    } else if (token === '--fee-ceiling-gwei') {
      args.feeCeilingGwei = Number(argv[i + 1]);
      i += 1;
    } else if (token === '--replay-headers') {
      args.replayHeadersPath = argv[i + 1];
      i += 1;
    } else if (token === '--config') {
      args.configPath = argv[i + 1];
      i += 1;
    } else if (token === '--help' || token === '-h') {
      args.help = true;
    } else {
      throw new Error(`Unknown argument: ${token}`);
    }
  }
  return args;
}

export async function loadConfig(configPath) {
  if (!configPath) return {};
  const raw = await fs.readFile(configPath, 'utf8');
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Configuration file must contain a JSON object.');
  }
  return parsed;
}

function toPositiveInteger(value, name) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || !Number.isInteger(n)) {
    throw new Error(`${name} must be a positive integer.`);
  }
  return n;
}

function toNonNegativeNumber(value, name) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) {
    throw new Error(`${name} must be a non-negative number.`);
  }
  return n;
}

export function resolveSettings({ argv = [], env = process.env, config = {} } = {}) {
  const args = parseArgs(argv);
  const resolvedEndpoint = env.KARST_SEPOLIA_RPC;
  const replayHeadersPath = args.replayHeadersPath ?? (typeof config.replayHeadersPath === 'string' && !config.replayHeadersPath.includes('PLACEHOLDER') ? config.replayHeadersPath : undefined);

  if (!replayHeadersPath && !resolvedEndpoint) {
    throw new Error('Configuration error: KARST_SEPOLIA_RPC environment variable is required for live RPC mode.');
  }

  const intervalMs = toPositiveInteger(
    args.intervalMs ?? env.KARST_INTERVAL_MS ?? config.intervalMs ?? DEFAULT_INTERVAL_MS,
    'intervalMs'
  );
  const feeCeilingGwei = toNonNegativeNumber(
    args.feeCeilingGwei ?? env.KARST_FEE_CEILING_GWEI ?? config.feeCeilingGwei ?? DEFAULT_FEE_CEILING_GWEI,
    'feeCeilingGwei'
  );
  const maxConsecutiveBadReads = toPositiveInteger(
    env.KARST_MAX_CONSECUTIVE_BAD_READS ?? config.maxConsecutiveBadReads ?? DEFAULT_MAX_CONSECUTIVE_BAD_READS,
    'maxConsecutiveBadReads'
  );
  const alertCooldownMs = toPositiveInteger(
    env.KARST_ALERT_COOLDOWN_MS ?? config.alertCooldownMs ?? DEFAULT_ALERT_COOLDOWN_MS,
    'alertCooldownMs'
  );
  const requestTimeoutMs = toPositiveInteger(
    env.KARST_REQUEST_TIMEOUT_MS ?? config.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS,
    'requestTimeoutMs'
  );
  const checkOnce = args.checkOnce || String(env.KARST_CHECK_ONCE ?? config.checkOnce ?? 'false').toLowerCase() === 'true';

  return {
    endpoint: resolvedEndpoint,
    intervalMs,
    feeCeilingGwei,
    maxConsecutiveBadReads,
    alertCooldownMs,
    requestTimeoutMs,
    checkOnce,
    replayHeadersPath,
    help: Boolean(args.help)
  };
}

export function parseHexQuantity(value, name) {
  if (typeof value !== 'string' || !/^0x[0-9a-fA-F]+$/.test(value)) {
    throw new Error(`${name} must be a 0x-prefixed hex quantity.`);
  }
  return BigInt(value);
}

export function weiToGwei(weiValue) {
  const wei = typeof weiValue === 'bigint' ? weiValue : parseHexQuantity(weiValue, 'weiValue');
  return Number(wei) / 1_000_000_000;
}

export function normalizeBlock(block) {
  if (!block || typeof block !== 'object') {
    throw new Error('Block must be an object.');
  }
  const number = parseHexQuantity(block.number, 'block.number');
  const timestamp = parseHexQuantity(block.timestamp, 'block.timestamp');
  const baseFeePerGas = block.baseFeePerGas == null ? null : parseHexQuantity(block.baseFeePerGas, 'block.baseFeePerGas');
  const excessBlobGas = block.excessBlobGas == null ? null : parseHexQuantity(block.excessBlobGas, 'block.excessBlobGas');
  const hash = typeof block.hash === 'string' ? block.hash : null;
  const parentHash = typeof block.parentHash === 'string' ? block.parentHash : null;
  return { number, timestamp, baseFeePerGas, excessBlobGas, hash, parentHash, raw: block };
}

export function createInitialState() {
  return {
    previousBlock: null,
    consecutiveBadReads: 0,
    lastAlertAt: {},
    checks: 0
  };
}

export function shouldEmitAlert(state, alertKey, nowMs, cooldownMs) {
  const last = state.lastAlertAt[alertKey];
  if (typeof last === 'number' && nowMs - last < cooldownMs) {
    return false;
  }
  state.lastAlertAt[alertKey] = nowMs;
  return true;
}

export function evaluateBlock(block, state, settings, nowMs = Date.now()) {
  const current = normalizeBlock(block);
  const previous = state.previousBlock;
  const alerts = [];
  const findings = [];

  if (previous) {
    const expected = previous.number + 1n;
    if (current.number === previous.number) {
      const sameHash = current.hash && previous.hash && current.hash === previous.hash;
      if (!sameHash) {
        findings.push({ type: 'reorg_detected', reason: 'same_height_different_hash' });
      } else {
        findings.push({ type: 'duplicate_block', reason: 'same_height_same_hash' });
      }
    } else if (current.number < previous.number) {
      findings.push({ type: 'reorg_detected', reason: 'height_went_backwards' });
    } else if (current.number > expected) {
      findings.push({ type: 'reorg_detected', reason: 'skipped_height' });
    } else if (current.number === expected && previous.hash && current.parentHash && current.parentHash !== previous.hash) {
      findings.push({ type: 'reorg_detected', reason: 'parent_hash_mismatch' });
    }
  }

  let baseFeeGwei = null;
  if (current.baseFeePerGas !== null) {
    baseFeeGwei = weiToGwei(current.baseFeePerGas);
    if (baseFeeGwei > settings.feeCeilingGwei) {
      findings.push({ type: 'fee_spike', reason: 'base_fee_above_ceiling' });
    }
  }

  let excessBlobGas = null;
  if (current.excessBlobGas !== null) {
    excessBlobGas = current.excessBlobGas.toString();
  }

  for (const finding of findings) {
    if (shouldEmitAlert(state, finding.type, nowMs, settings.alertCooldownMs)) {
      alerts.push({
        type: finding.type,
        ts: new Date(nowMs).toISOString(),
        reason: finding.reason,
        blockNumber: `0x${current.number.toString(16)}`,
        blockHash: current.hash,
        parentHash: current.parentHash,
        previousBlockNumber: previous ? `0x${previous.number.toString(16)}` : null,
        previousBlockHash: previous ? previous.hash : null,
        baseFeeGwei,
        feeCeilingGwei: settings.feeCeilingGwei,
        excessBlobGas
      });
    }
  }

  const reading = {
    type: 'reading',
    ts: new Date(nowMs).toISOString(),
    blockNumber: `0x${current.number.toString(16)}`,
    blockHash: current.hash,
    parentHash: current.parentHash,
    timestamp: `0x${current.timestamp.toString(16)}`,
    baseFeeGwei,
    excessBlobGas,
    feeCeilingGwei: settings.feeCeilingGwei,
    continuity: previous ? (current.number === previous.number + 1n && (!previous.hash || !current.parentHash || current.parentHash === previous.hash) ? 'ok' : 'anomalous') : 'baseline'
  };

  state.previousBlock = current;
  state.checks += 1;
  return { reading, alerts };
}

export function evaluateBadRead(state, settings, error, nowMs = Date.now()) {
  state.consecutiveBadReads += 1;
  const alerts = [];
  const thresholdReached = state.consecutiveBadReads >= settings.maxConsecutiveBadReads;
  if (thresholdReached && shouldEmitAlert(state, 'bad_reads', nowMs, settings.alertCooldownMs)) {
    alerts.push({
      type: 'bad_reads',
      ts: new Date(nowMs).toISOString(),
      reason: 'consecutive_bad_reads_threshold_reached',
      consecutiveBadReads: state.consecutiveBadReads,
      maxConsecutiveBadReads: settings.maxConsecutiveBadReads,
      message: error instanceof Error ? error.message : String(error)
    });
  }
  return {
    reading: {
      type: 'bad_read',
      ts: new Date(nowMs).toISOString(),
      consecutiveBadReads: state.consecutiveBadReads,
      maxConsecutiveBadReads: settings.maxConsecutiveBadReads,
      message: error instanceof Error ? error.message : String(error)
    },
    alerts
  };
}

export function markGoodRead(state) {
  state.consecutiveBadReads = 0;
}

export async function fetchJsonRpc(endpointUrl, method, params, timeoutMs, externalSignal, fetchFn = fetch) {
  if (typeof endpointUrl !== 'string' || endpointUrl.length === 0) {
    throw new Error('Configuration error: RPC endpoint is missing.');
  }
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const signal = externalSignal ? AbortSignal.any([externalSignal, timeoutSignal]) : timeoutSignal;
  const response = await fetchFn(endpointUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal
  });
  if (!response.ok) {
    throw new Error(`RPC HTTP error: ${response.status}`);
  }
  const payload = await response.json();
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('RPC response must be a JSON object.');
  }
  if (payload.error) {
    const msg = typeof payload.error.message === 'string' ? payload.error.message : 'RPC error';
    throw new Error(msg);
  }
  return payload.result;
}

export async function fetchLatestBlock(endpointUrl, timeoutMs, externalSignal, fetchFn = fetch) {
  return fetchJsonRpc(endpointUrl, 'eth_getBlockByNumber', ['latest', false], timeoutMs, externalSignal, fetchFn);
}

export async function loadReplayHeaders(replayHeadersPath) {
  const raw = await fs.readFile(replayHeadersPath, 'utf8');
  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === 'object' && Array.isArray(parsed.headers)) return parsed.headers;
  throw new Error('Replay headers file must be a JSON array or an object with a headers array.');
}

function emitJsonLine(stream, value) {
  stream.write(`${JSON.stringify(value)}\n`);
}

export async function runReplayMode(settings, state, nowFn = () => Date.now(), stream = process.stdout) {
  const headers = await loadReplayHeaders(settings.replayHeadersPath);
  for (const block of headers) {
    const nowMs = nowFn();
    try {
      const result = evaluateBlock(block, state, settings, nowMs);
      markGoodRead(state);
      emitJsonLine(stream, result.reading);
      for (const alert of result.alerts) {
        emitJsonLine(stream, { ...alert, channel: 'alert' });
      }
    } catch (error) {
      const result = evaluateBadRead(state, settings, error, nowMs);
      emitJsonLine(stream, result.reading);
      for (const alert of result.alerts) {
        emitJsonLine(stream, { ...alert, channel: 'alert' });
      }
    }
  }
  return { checks: state.checks, badReads: state.consecutiveBadReads };
}

export async function runMonitor(settings, options = {}) {
  const state = options.state ?? createInitialState();
  const stream = options.stream ?? process.stdout;
  const errStream = options.errStream ?? process.stderr;
  const fetchFn = options.fetchFn ?? fetch;
  const nowFn = options.nowFn ?? (() => Date.now());
  const externalSignal = options.signal;

  if (settings.replayHeadersPath) {
    return runReplayMode(settings, state, nowFn, stream);
  }

  if (!settings.endpoint) {
    throw new Error('Configuration error: KARST_SEPOLIA_RPC environment variable is required for live RPC mode.');
  }

  let intervalHandle = null;
  let stopped = false;
  let inFlight = null;

  const stop = () => {
    stopped = true;
    if (intervalHandle) {
      clearInterval(intervalHandle);
      intervalHandle = null;
    }
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      stop();
    } else {
      externalSignal.addEventListener('abort', stop, { once: true });
    }
  }

  const checkOnceCycle = async () => {
    const nowMs = nowFn();
    try {
      inFlight = fetchLatestBlock(settings.endpoint, settings.requestTimeoutMs, externalSignal, fetchFn);
      const block = await inFlight;
      markGoodRead(state);
      const result = evaluateBlock(block, state, settings, nowMs);
      emitJsonLine(stream, result.reading);
      for (const alert of result.alerts) {
        emitJsonLine(stream, { ...alert, channel: 'alert' });
      }
    } catch (error) {
      if (externalSignal && externalSignal.aborted) {
        return;
      }
      const result = evaluateBadRead(state, settings, error, nowMs);
      emitJsonLine(stream, result.reading);
      for (const alert of result.alerts) {
        emitJsonLine(stream, { ...alert, channel: 'alert' });
      }
    } finally {
      inFlight = null;
    }
  };

  await checkOnceCycle();
  if (settings.checkOnce || stopped) {
    stop();
    if (inFlight) {
      await inFlight.catch(() => {});
    }
    return { checks: state.checks, badReads: state.consecutiveBadReads };
  }

  await new Promise((resolve) => {
    const finalize = () => {
      stop();
      resolve();
    };

    intervalHandle = setInterval(() => {
      if (stopped) {
        finalize();
        return;
      }
      checkOnceCycle().catch((error) => {
        // checkOnceCycle handles its own errors; this is a defensive guard.
        errStream.write(`${JSON.stringify({ type: 'internal_error', message: error instanceof Error ? error.message : String(error) })}\n`);
      });
    }, settings.intervalMs);

    if (externalSignal) {
      externalSignal.addEventListener('abort', finalize, { once: true });
    }
  });

  if (inFlight) {
    await inFlight.catch(() => {});
  }
  return { checks: state.checks, badReads: state.consecutiveBadReads };
}

function printHelp(stream = process.stdout) {
  stream.write([
    'karst-sepolia-header-watch - read-only Ethereum Sepolia header-continuity and blob-fee watcher',
    '',
    'Usage:',
    '  node src/monitor.mjs [--check-once] [--interval-ms <ms>] [--fee-ceiling-gwei <gwei>] [--replay-headers <file>] [--config <file>]',
    '',
    'Environment:',
    '  KARST_SEPOLIA_RPC              RPC endpoint (required for live mode; never printed)',
    '  KARST_INTERVAL_MS              Poll interval in milliseconds',
    '  KARST_FEE_CEILING_GWEI         Base fee alert ceiling in gwei',
    '  KARST_MAX_CONSECUTIVE_BAD_READS  Bad-read alarm threshold',
    '  KARST_ALERT_COOLDOWN_MS        Alert cooldown in milliseconds',
    '  KARST_REQUEST_TIMEOUT_MS       RPC request timeout in milliseconds',
    '  KARST_CHECK_ONCE               true/false',
    '',
    'The monitor is read-only: it never sends transactions and never holds keys.',
    ''
  ].join('\n'));
}

export async function main(argv = process.argv.slice(2), env = process.env) {
  const args = parseArgs(argv);
  if (args.help) {
    printHelp(process.stdout);
    return;
  }
  const config = await loadConfig(args.configPath);
  const settings = resolveSettings({ argv, env, config });

  const shutdownController = new AbortController();
  const onSignal = () => {
    shutdownController.abort();
  };
  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);

  try {
    await runMonitor(settings, {
      signal: shutdownController.signal,
      stream: process.stdout,
      errStream: process.stderr,
      fetchFn: fetch
    });
  } finally {
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
  }
}

const isDirectCli = (() => {
  const entry = process.argv[1];
  if (!entry) return false;
  return import.meta.url === pathToFileURL(path.resolve(entry)).href;
})();

if (isDirectCli) {
  main().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${JSON.stringify({ type: 'fatal', message })}\n`);
    process.exitCode = 1;
  });
}
