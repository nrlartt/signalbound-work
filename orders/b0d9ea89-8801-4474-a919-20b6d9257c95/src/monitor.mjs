import { readFile } from 'node:fs/promises';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

// The Sepolia JSON-RPC endpoint is supplied by the LNGS_SEPOLIA_RPC environment variable.
const endpoint = process.env.LNGS_SEPOLIA_RPC;

const DEFAULTS = {
  pollMs: 15000,
  gasCap: 0.9,
  gapLimitSec: 30,
  timeoutMs: 10000,
  badReadsToAlarm: 1,
  checkOnce: false,
  fixtureHeaders: null
};

export class ReadFailureError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ReadFailureError';
  }
}

export function parseArgs(argv) {
  const options = { ...DEFAULTS };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check-once') {
      options.checkOnce = true;
    } else if (arg === '--poll-ms') {
      options.pollMs = Number(argv[++i]);
    } else if (arg === '--gas-cap') {
      options.gasCap = Number(argv[++i]);
    } else if (arg === '--gap-limit-sec') {
      options.gapLimitSec = Number(argv[++i]);
    } else if (arg === '--timeout-ms') {
      options.timeoutMs = Number(argv[++i]);
    } else if (arg === '--bad-reads') {
      options.badReadsToAlarm = Number(argv[++i]);
    } else if (arg === '--fixture-headers') {
      options.fixtureHeaders = argv[++i];
    }
  }
  return options;
}

export function hexToNumber(value, fieldName) {
  if (typeof value !== 'string' || !value.startsWith('0x')) {
    throw new Error(`invalid hex quantity for ${fieldName}`);
  }
  return Number(BigInt(value));
}

export function assertValidBlock(block) {
  if (!block || typeof block !== 'object') {
    throw new Error('invalid block: not an object');
  }
  for (const field of ['number', 'timestamp', 'gasUsed', 'gasLimit']) {
    const value = block[field];
    if (typeof value !== 'string' || !value.startsWith('0x')) {
      throw new Error(`invalid block: missing or invalid ${field}`);
    }
  }
  return block;
}

export function evaluateReading(current, previous, options) {
  assertValidBlock(current);
  const gasUsed = hexToNumber(current.gasUsed, 'gasUsed');
  const gasLimit = hexToNumber(current.gasLimit, 'gasLimit');
  if (gasLimit === 0) {
    throw new Error('invalid block: gasLimit is zero');
  }
  const currentTs = hexToNumber(current.timestamp, 'timestamp');
  const gasSaturation = gasUsed / gasLimit;
  const alerts = [];

  if (gasSaturation > options.gasCap) {
    alerts.push({
      type: 'gas_saturation',
      value: gasSaturation,
      threshold: options.gasCap,
      blockNumber: current.number
    });
  }

  let spacingSeconds = null;
  if (previous) {
    assertValidBlock(previous);
    const prevTs = hexToNumber(previous.timestamp, 'timestamp');
    spacingSeconds = currentTs - prevTs;
    if (spacingSeconds > options.gapLimitSec) {
      alerts.push({
        type: 'block_gap',
        value: spacingSeconds,
        threshold: options.gapLimitSec,
        blockNumber: current.number
      });
    }
  }

  return {
    blockNumber: current.number,
    timestamp: current.timestamp,
    gasSaturation,
    spacingSeconds,
    alerts
  };
}

export async function fetchLatestBlock(timeoutMs, signal) {
  const rpcEndpoint = process.env.LNGS_SEPOLIA_RPC || endpoint;
  if (!rpcEndpoint) {
    throw new Error('configuration error: LNGS_SEPOLIA_RPC is required');
  }
  const signals = [AbortSignal.timeout(timeoutMs)];
  if (signal) {
    signals.push(signal);
  }
  let response;
  try {
    response = await fetch(rpcEndpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_getBlockByNumber',
        params: ['latest', false]
      }),
      signal: AbortSignal.any(signals)
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw error;
    }
    throw new ReadFailureError('RPC request failed');
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new ReadFailureError('RPC request failed');
  }

  if (!response.ok || !payload || payload.error || !payload.result) {
    throw new ReadFailureError('RPC request failed');
  }

  return assertValidBlock(payload.result);
}

export function emitJson(record) {
  process.stdout.write(JSON.stringify(record) + '\n');
}

export function emitReading(reading) {
  emitJson({ kind: 'reading', ...reading });
}

export function emitAlerts(alerts) {
  for (const alert of alerts) {
    emitJson({ kind: 'alert', ...alert });
  }
}

export function normalizeHeaders(parsed) {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && Array.isArray(parsed.headers)) return parsed.headers;
  if (parsed && Array.isArray(parsed.blocks)) return parsed.blocks;
  if (parsed && Array.isArray(parsed.data)) return parsed.data;
  if (parsed && Array.isArray(parsed.result)) return parsed.result;
  throw new Error('invalid fixture: expected an array of block headers');
}

export async function loadFixtureHeaders(path) {
  const parsed = JSON.parse(await readFile(path, 'utf8'));
  const headers = normalizeHeaders(parsed);
  if (headers.length === 0) {
    throw new Error('invalid fixture: no block headers found');
  }
  return headers;
}

export async function runFixture(path, options) {
  const headers = await loadFixtureHeaders(path);
  let previous = null;
  for (const header of headers) {
    const reading = evaluateReading(header, previous, options);
    emitReading(reading);
    emitAlerts(reading.alerts);
    previous = header;
  }
}

export async function runOnce(options, state, signal) {
  try {
    const block = await fetchLatestBlock(options.timeoutMs, signal);
    const reading = evaluateReading(block, state.previous, options);
    state.previous = block;
    state.badReads = 0;
    emitReading(reading);
    emitAlerts(reading.alerts);
    return reading;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw error;
    }
    const message = error instanceof Error ? error.message : String(error);
    if (error instanceof ReadFailureError) {
      state.badReads += 1;
      process.stderr.write(JSON.stringify({
        kind: 'error',
        type: 'read_failure',
        consecutiveFailures: state.badReads,
        threshold: options.badReadsToAlarm,
        message
      }) + '\n');
      if (state.badReads >= options.badReadsToAlarm) {
        emitAlerts([{
          type: 'read_failure',
          consecutiveFailures: state.badReads,
          threshold: options.badReadsToAlarm,
          message
        }]);
        state.badReads = 0;
      }
    } else {
      // Data/validation error after a successful read: report but do not count as a failed read.
      process.stderr.write(JSON.stringify({
        kind: 'error',
        type: 'invalid_data',
        message
      }) + '\n');
    }
    throw error;
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.fixtureHeaders) {
    await runFixture(options.fixtureHeaders, options);
    return;
  }

  const rpcEndpoint = process.env.LNGS_SEPOLIA_RPC;
  if (!rpcEndpoint) {
    const message = 'configuration error: LNGS_SEPOLIA_RPC is required';
    process.stderr.write(JSON.stringify({ kind: 'error', type: 'config', message }) + '\n');
    process.exitCode = 1;
    return;
  }

  const state = { previous: null, badReads: 0 };
  const controller = new AbortController();
  let timer = null;

  const shutdown = () => {
    controller.abort();
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  try {
    await runOnce(options, state, controller.signal);
  } catch (error) {
    if (options.checkOnce) {
      process.exitCode = 1;
      return;
    }
  }

  if (options.checkOnce) {
    return;
  }

  timer = setInterval(() => {
    runOnce(options, state, controller.signal).catch(() => {
      // Error already logged; polling continues.
    });
  }, options.pollMs);
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  main().catch((error) => {
    if (error instanceof Error && error.name === 'AbortError') {
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(JSON.stringify({ kind: 'error', type: 'fatal', message }) + '\n');
    process.exitCode = 1;
  });
}
