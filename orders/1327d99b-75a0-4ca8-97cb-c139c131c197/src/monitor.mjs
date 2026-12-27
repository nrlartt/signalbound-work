import { parseArgs } from 'node:util';

// The RPC endpoint is supplied by the ATACAMA_SEPOLIA_RPC environment variable.
const endpoint = process.env.ATACAMA_SEPOLIA_RPC;

const DEFAULT_INTERVAL_MS = 30000;
const DEFAULT_TIMEOUT_MS = 10000;
const DEFAULT_MAX_BASEFEE_GWEI = 100;
const DEFAULT_MAX_LAG_BLOCKS = 32;
const DEFAULT_CONSECUTIVE_BAD_READS_TO_ALARM = 1;
const DEFAULT_ALARM_COOLDOWN_MS = 300000;

function readNumberEnv(name, fallback) {
  const value = process.env[name];
  if (value === undefined || value === '') return fallback;
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

export function weiToGwei(value) {
  return Number(value) / 1e9;
}

export function finalityLag(latestNumber, finalizedNumber) {
  return latestNumber - finalizedNumber;
}

export function baseFeeGwei(header) {
  return weiToGwei(header.baseFeePerGas);
}

export function shouldAlert({ baseFee, maxBaseFeeGwei, lag, maxLagBlocks }) {
  const alerts = [];
  if (baseFee > maxBaseFeeGwei) {
    alerts.push({ type: 'base_fee', value: baseFee, threshold: maxBaseFeeGwei });
  }
  if (lag > maxLagBlocks) {
    alerts.push({ type: 'finality_lag', value: lag, threshold: maxLagBlocks });
  }
  return alerts;
}

export function parseCliArgs(argv = process.argv.slice(2)) {
  const { values } = parseArgs({
    args: argv,
    options: {
      'check-once': { type: 'boolean', default: false },
      'interval-ms': { type: 'string' },
      'max-basefee-gwei': { type: 'string' },
      'max-lag-blocks': { type: 'string' },
      'mock-headers': { type: 'string' },
      'timeout-ms': { type: 'string' }
    }
  });
  return {
    checkOnce: values['check-once'],
    intervalMs: values['interval-ms'] ? Number(values['interval-ms']) : readNumberEnv('ATACAMA_INTERVAL_MS', DEFAULT_INTERVAL_MS),
    maxBaseFeeGwei: values['max-basefee-gwei'] ? Number(values['max-basefee-gwei']) : readNumberEnv('ATACAMA_MAX_BASEFEE_GWEI', DEFAULT_MAX_BASEFEE_GWEI),
    maxLagBlocks: values['max-lag-blocks'] ? Number(values['max-lag-blocks']) : readNumberEnv('ATACAMA_MAX_LAG_BLOCKS', DEFAULT_MAX_LAG_BLOCKS),
    mockHeaders: values['mock-headers'] ? JSON.parse(values['mock-headers']) : null,
    timeoutMs: values['timeout-ms'] ? Number(values['timeout-ms']) : readNumberEnv('ATACAMA_TIMEOUT_MS', DEFAULT_TIMEOUT_MS),
    consecutiveBadReadsToAlarm: readNumberEnv('ATACAMA_CONSECUTIVE_BAD_READS_TO_ALARM', DEFAULT_CONSECUTIVE_BAD_READS_TO_ALARM),
    alarmCooldownMs: readNumberEnv('ATACAMA_ALARM_COOLDOWN_MS', DEFAULT_ALARM_COOLDOWN_MS)
  };
}

export function normalizeHeader(header) {
  return {
    number: Number(header.number),
    baseFeePerGas: Number(header.baseFeePerGas)
  };
}

export async function fetchHeaders(rpcEndpoint, timeoutMs, signal) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
  const latestResponse = await fetch(rpcEndpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_getBlockByNumber', params: ['latest', false] }),
    signal: combinedSignal
  });
  const latest = await latestResponse.json();
  if (!latest || !latest.result) throw new Error('Invalid RPC response for latest block');
  const finalizedResponse = await fetch(rpcEndpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'eth_getBlockByNumber', params: ['finalized', false] }),
    signal: combinedSignal
  });
  const finalized = await finalizedResponse.json();
  if (!finalized || !finalized.result) throw new Error('Invalid RPC response for finalized block');
  return { latest: latest.result, finalized: finalized.result };
}

export async function readOnce(options) {
  const rpcEndpoint = options.endpoint || endpoint;
  const headers = options.mockHeaders || await fetchHeaders(rpcEndpoint, options.timeoutMs, options.signal);
  const latest = normalizeHeader(headers.latest);
  const finalized = normalizeHeader(headers.finalized);
  const lag = finalityLag(latest.number, finalized.number);
  const fee = baseFeeGwei(headers.latest);
  const alerts = shouldAlert({
    baseFee: fee,
    maxBaseFeeGwei: options.maxBaseFeeGwei,
    lag,
    maxLagBlocks: options.maxLagBlocks
  });
  const reading = {
    latestBlock: latest.number,
    finalizedBlock: finalized.number,
    finalityLagBlocks: lag,
    baseFeeGwei: fee
  };
  return { reading, alerts };
}

async function main() {
  const options = parseCliArgs();
  options.endpoint = endpoint;
  if (!options.endpoint && !options.mockHeaders) {
    throw new Error('Configuration error: ATACAMA_SEPOLIA_RPC is required');
  }

  let badReads = 0;
  let lastThresholdAlertAt = 0;
  let timer = null;
  let stopped = false;
  let currentController = null;

  const stop = () => {
    stopped = true;
    if (timer) clearInterval(timer);
    if (currentController) currentController.abort();
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);

  const run = async () => {
    currentController = new AbortController();
    const runOptions = { ...options, signal: currentController.signal };
    try {
      const { reading, alerts } = await readOnce(runOptions);
      badReads = 0;
      if (alerts.length > 0) {
        const now = Date.now();
        if (now - lastThresholdAlertAt >= options.alarmCooldownMs) {
          process.stdout.write(JSON.stringify({ type: 'alert', ...reading, alerts }) + '\n');
          lastThresholdAlertAt = now;
        } else {
          process.stdout.write(JSON.stringify({ type: 'reading', ...reading, suppressedAlerts: alerts }) + '\n');
        }
      } else {
        process.stdout.write(JSON.stringify({ type: 'reading', ...reading }) + '\n');
      }
    } catch (error) {
      if (stopped) return;
      badReads += 1;
      if (badReads === options.consecutiveBadReadsToAlarm) {
        process.stdout.write(JSON.stringify({ type: 'alert', reason: 'read_failure', consecutiveBadReads: badReads, message: 'RPC read failed' }) + '\n');
        badReads = 0;
        lastThresholdAlertAt = Date.now();
      }
    } finally {
      currentController = null;
    }
  };

  await run();
  if (options.checkOnce || stopped) return;
  timer = setInterval(() => {
    void run();
  }, options.intervalMs);
  await new Promise((resolve) => {
    const check = setInterval(() => {
      if (stopped) {
        clearInterval(check);
        resolve();
      }
    }, 50);
  });
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href) {
  main().catch((error) => {
    process.stderr.write(JSON.stringify({ type: 'error', message: error.message }) + '\n');
    process.exitCode = 1;
  });
}
