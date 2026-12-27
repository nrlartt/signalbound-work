import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export const DEFAULTS = {
  cadenceMs: 30000,
  staleSec: 120,
  minTxs: 1,
  timeoutMs: 10000,
  consecutiveBadReadsToAlarm: 1
};

export class ConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConfigurationError';
    this.isConfigurationError = true;
  }
}

export function parseArgs(argv = process.argv.slice(2)) {
  const options = {
    checkOnce: false,
    cadenceMs: DEFAULTS.cadenceMs,
    staleSec: DEFAULTS.staleSec,
    minTxs: DEFAULTS.minTxs,
    timeoutMs: DEFAULTS.timeoutMs,
    sampleHeaders: false,
    sampleHeadersPath: null,
    consecutiveBadReadsToAlarm: DEFAULTS.consecutiveBadReadsToAlarm
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check-once') {
      options.checkOnce = true;
    } else if (arg === '--cadence-ms') {
      options.cadenceMs = Number(argv[++i]);
    } else if (arg === '--stale-sec') {
      options.staleSec = Number(argv[++i]);
    } else if (arg === '--min-txs') {
      options.minTxs = Number(argv[++i]);
    } else if (arg === '--timeout-ms') {
      options.timeoutMs = Number(argv[++i]);
    } else if (arg === '--sample-headers') {
      options.sampleHeaders = true;
      if (argv[i + 1] && !argv[i + 1].startsWith('--')) {
        options.sampleHeadersPath = argv[++i];
      }
    } else {
      throw new ConfigurationError(`Unknown argument: ${arg}`);
    }
  }

  if (!Number.isFinite(options.cadenceMs) || options.cadenceMs <= 0) {
    throw new ConfigurationError('cadence-ms must be a positive number');
  }
  if (!Number.isFinite(options.staleSec) || options.staleSec < 0) {
    throw new ConfigurationError('stale-sec must be a non-negative number');
  }
  if (!Number.isFinite(options.minTxs) || options.minTxs < 0) {
    throw new ConfigurationError('min-txs must be a non-negative number');
  }
  if (!Number.isFinite(options.timeoutMs) || options.timeoutMs <= 0) {
    throw new ConfigurationError('timeout-ms must be a positive number');
  }
  if (!Number.isFinite(options.consecutiveBadReadsToAlarm) || options.consecutiveBadReadsToAlarm <= 0) {
    throw new ConfigurationError('consecutiveBadReadsToAlarm must be a positive number');
  }
  return options;
}

export function hexToNumber(value) {
  if (typeof value !== 'string' || !value.startsWith('0x')) {
    throw new Error('expected 0x-prefixed hex quantity');
  }
  return Number(BigInt(value));
}

export function buildReading(block, nowMs = Date.now()) {
  const timestampSeconds = hexToNumber(block.timestamp);
  const transactionCount = Array.isArray(block.transactions)
    ? block.transactions.length
    : hexToNumber(block.transactionCount ?? '0x0');
  const wallClock = Math.floor(nowMs / 1000);
  return {
    type: 'reading',
    blockNumber: hexToNumber(block.number),
    blockTimestamp: timestampSeconds,
    wallClock,
    blockAgeSeconds: wallClock - timestampSeconds,
    transactionCount
  };
}

export function evaluateReading(reading, thresholds) {
  const alerts = [];
  if (reading.blockAgeSeconds > thresholds.staleSec) {
    alerts.push({
      type: 'alert',
      reason: 'stale-block',
      blockNumber: reading.blockNumber,
      blockAgeSeconds: reading.blockAgeSeconds,
      thresholdSeconds: thresholds.staleSec
    });
  }
  if (reading.transactionCount < thresholds.minTxs) {
    alerts.push({
      type: 'alert',
      reason: 'low-transaction-count',
      blockNumber: reading.blockNumber,
      transactionCount: reading.transactionCount,
      threshold: thresholds.minTxs
    });
  }
  return alerts;
}

export function evaluateFailure(consecutiveFailures, threshold = DEFAULTS.consecutiveBadReadsToAlarm) {
  if (consecutiveFailures >= threshold) {
    return [{
      type: 'alert',
      reason: 'read-failure',
      consecutiveFailures,
      threshold
    }];
  }
  return [];
}

export function getEndpoint() {
  // The RPC endpoint is supplied by the PELJESAC_SEPOLIA_RPC environment variable.
  const endpoint = process.env.PELJESAC_SEPOLIA_RPC;
  if (!endpoint) {
    throw new ConfigurationError('Configuration error: PELJESAC_SEPOLIA_RPC is required');
  }
  return endpoint;
}

export async function fetchLatestBlock(endpoint, timeoutMs = DEFAULTS.timeoutMs, externalSignal = null) {
  if (!endpoint) {
    throw new ConfigurationError('Configuration error: PELJESAC_SEPOLIA_RPC is required');
  }
  const signals = [AbortSignal.timeout(timeoutMs)];
  if (externalSignal) {
    signals.push(externalSignal);
  }
  const response = await fetch(endpoint, {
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
  const body = await response.json();
  if (!response.ok) {
    throw new Error(`RPC HTTP ${response.status}`);
  }
  if (body.error) {
    const detail = body.error.message ?? String(body.error.code ?? 'unknown');
    throw new Error(`RPC error: ${detail}`);
  }
  if (!body.result) {
    throw new Error('RPC response missing block result');
  }
  return body.result;
}

export async function readSampleHeaders(sampleHeadersPath = null) {
  if (sampleHeadersPath) {
    try {
      const text = await readFile(sampleHeadersPath, 'utf8');
      return JSON.parse(text);
    } catch (error) {
      const message = error && typeof error.message === 'string' ? error.message : String(error);
      throw new ConfigurationError(`Configuration error: unable to read sample headers: ${message}`);
    }
  }
  const nowSeconds = Math.floor(Date.now() / 1000);
  return {
    number: '0x' + (16).toString(16),
    timestamp: '0x' + (nowSeconds - 30).toString(16),
    transactions: ['0x' + (1).toString(16), '0x' + (2).toString(16)]
  };
}

export async function monitorOnce(options = {}) {
  const block = options.sampleHeaders
    ? await readSampleHeaders(options.sampleHeadersPath ?? null)
    : await fetchLatestBlock(options.endpoint, options.timeoutMs ?? DEFAULTS.timeoutMs, options.signal ?? null);
  const reading = buildReading(block, options.nowMs ?? Date.now());
  const alerts = evaluateReading(reading, {
    staleSec: options.staleSec ?? DEFAULTS.staleSec,
    minTxs: options.minTxs ?? DEFAULTS.minTxs
  });
  return { reading, alerts };
}

export function emitResult(result, output = process.stdout) {
  output.write(`${JSON.stringify(result.reading)}\n`);
  for (const alert of result.alerts) {
    output.write(`${JSON.stringify(alert)}\n`);
  }
}

async function runCli() {
  const options = parseArgs(process.argv.slice(2));
  const endpoint = options.sampleHeaders ? null : getEndpoint();

  let timer = null;
  let stopped = false;
  let consecutiveFailures = 0;
  let ticking = false;
  const shutdownController = new AbortController();

  const stop = () => {
    stopped = true;
    shutdownController.abort();
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  };

  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);

  const tick = async () => {
    if (stopped || ticking) {
      return;
    }
    ticking = true;
    let block;
    try {
      block = options.sampleHeaders
        ? await readSampleHeaders(options.sampleHeadersPath ?? null)
        : await fetchLatestBlock(endpoint, options.timeoutMs ?? DEFAULTS.timeoutMs, shutdownController.signal);
    } catch (error) {
      if (stopped) {
        ticking = false;
        return;
      }
      const message = error && typeof error.message === 'string' ? error.message : String(error);
      if (error && error.isConfigurationError) {
        process.stderr.write(`${JSON.stringify({ type: 'error', message })}\n`);
        ticking = false;
        return;
      }
      consecutiveFailures += 1;
      const failureAlerts = evaluateFailure(consecutiveFailures, options.consecutiveBadReadsToAlarm);
      for (const alert of failureAlerts) {
        process.stdout.write(`${JSON.stringify(alert)}\n`);
      }
      process.stderr.write(`${JSON.stringify({ type: 'error', message })}\n`);
      ticking = false;
      return;
    }

    try {
      const reading = buildReading(block, options.nowMs ?? Date.now());
      const alerts = evaluateReading(reading, {
        staleSec: options.staleSec ?? DEFAULTS.staleSec,
        minTxs: options.minTxs ?? DEFAULTS.minTxs
      });
      consecutiveFailures = 0;
      emitResult({ reading, alerts });
    } catch (error) {
      // The read succeeded; do not count processing/validation errors as read failures.
      consecutiveFailures = 0;
      if (stopped) {
        return;
      }
      const message = error && typeof error.message === 'string' ? error.message : String(error);
      process.stderr.write(`${JSON.stringify({ type: 'error', message })}\n`);
    } finally {
      ticking = false;
    }
  };

  await tick();
  if (options.checkOnce || stopped) {
    stop();
    return;
  }

  timer = setInterval(() => {
    void tick();
  }, options.cadenceMs);

  await new Promise((resolve) => {
    const check = setInterval(() => {
      if (stopped) {
        clearInterval(check);
        resolve();
      }
    }, 50);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli().catch((error) => {
    const message = error && typeof error.message === 'string' ? error.message : String(error);
    process.stderr.write(`${JSON.stringify({ type: 'error', message })}\n`);
    process.exitCode = 1;
  });
}
