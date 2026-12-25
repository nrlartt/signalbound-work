import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Endpoint is supplied by the KRAFLA_SEPOLIA_RPC environment variable.
const ENDPOINT_ENV = 'KRAFLA_SEPOLIA_RPC';

export function toInt(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

export function toNum(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function parseArgs(argv) {
  const opts = {
    once: false,
    replay: null,
    window: undefined,
    feeCeilingGwei: undefined,
    pollIntervalMs: undefined,
    consecutiveBadReadsToAlarm: undefined,
    alarmCooldownMs: undefined
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--once') {
      opts.once = true;
    } else if (arg === '--replay') {
      opts.replay = argv[++i];
    } else if (arg === '--window') {
      opts.window = argv[++i];
    } else if (arg === '--fee-ceiling-gwei') {
      opts.feeCeilingGwei = argv[++i];
    } else if (arg === '--poll-interval-ms') {
      opts.pollIntervalMs = argv[++i];
    } else if (arg === '--consecutive-bad-reads') {
      opts.consecutiveBadReadsToAlarm = argv[++i];
    } else if (arg === '--alarm-cooldown-ms') {
      opts.alarmCooldownMs = argv[++i];
    }
  }
  return opts;
}

export function resolveConfig(env = process.env, cliOpts = {}) {
  return {
    window: toInt(cliOpts.window ?? env.KRAFLA_WINDOW, 10),
    feeCeilingGwei: toNum(cliOpts.feeCeilingGwei ?? env.KRAFLA_FEE_CEILING_GWEI, 30),
    pollIntervalMs: toInt(cliOpts.pollIntervalMs ?? env.KRAFLA_POLL_INTERVAL_MS, 12000),
    stallThresholdSeconds: toInt(env.KRAFLA_STALL_THRESHOLD_SECONDS, 24),
    lowActivityTxThreshold: toInt(env.KRAFLA_LOW_ACTIVITY_TX_THRESHOLD, 5),
    lowActivityBlockCount: toInt(env.KRAFLA_LOW_ACTIVITY_BLOCK_COUNT, 3),
    consecutiveBadReadsToAlarm: toInt(cliOpts.consecutiveBadReadsToAlarm ?? env.KRAFLA_CONSECUTIVE_BAD_READS_TO_ALARM, 3),
    alarmCooldownMs: toInt(cliOpts.alarmCooldownMs ?? env.KRAFLA_ALARM_COOLDOWN_MS, 60000),
    requestTimeoutMs: toInt(env.KRAFLA_REQUEST_TIMEOUT_MS, 10000)
  };
}

export function hexToNumber(value) {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') throw new TypeError('expected hex quantity string');
  return Number(BigInt(value));
}

export function hexToBigInt(value) {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number') return BigInt(value);
  if (typeof value !== 'string') throw new TypeError('expected hex quantity string');
  return BigInt(value);
}

export function baseFeeToGwei(baseFeePerGas) {
  return Number(hexToBigInt(baseFeePerGas)) / 1e9;
}

export function txCount(block) {
  if (Array.isArray(block.transactions)) return block.transactions.length;
  if (typeof block.txCount === 'number') return block.txCount;
  return 0;
}

export function analyzeBlocks(blocks, config) {
  const windowSize = config.window;
  const feeCeilingGwei = config.feeCeilingGwei;
  const stallThresholdSeconds = config.stallThresholdSeconds;
  const lowActivityTxThreshold = config.lowActivityTxThreshold;
  const lowActivityBlockCount = config.lowActivityBlockCount;

  const recent = Array.isArray(blocks) ? blocks.slice(-windowSize) : [];
  const alarms = [];

  let maxGapSeconds = 0;
  for (let i = 1; i < recent.length; i++) {
    const prev = hexToNumber(recent[i - 1].timestamp);
    const curr = hexToNumber(recent[i].timestamp);
    const gap = curr - prev;
    if (gap > maxGapSeconds) maxGapSeconds = gap;
    if (gap > stallThresholdSeconds) {
      alarms.push('STALLED_CADENCE');
    }
  }

  let maxBaseFeeGwei = 0;
  for (const block of recent) {
    if (block && block.baseFeePerGas !== undefined && block.baseFeePerGas !== null) {
      const gwei = baseFeeToGwei(block.baseFeePerGas);
      if (gwei > maxBaseFeeGwei) maxBaseFeeGwei = gwei;
    }
  }
  if (maxBaseFeeGwei > feeCeilingGwei) {
    alarms.push('ELEVATED_BASE_FEE');
  }

  let lowActivityStreak = false;
  if (recent.length >= lowActivityBlockCount) {
    for (let i = 0; i + lowActivityBlockCount <= recent.length; i++) {
      const slice = recent.slice(i, i + lowActivityBlockCount);
      const totalTx = slice.reduce((sum, block) => sum + txCount(block), 0);
      if (totalTx < lowActivityTxThreshold) {
        lowActivityStreak = true;
        break;
      }
    }
  }
  if (lowActivityStreak) {
    alarms.push('LOW_ACTIVITY_STREAK');
  }

  const uniqueAlarms = [...new Set(alarms)];
  let level = 'nominal';
  if (uniqueAlarms.length === 1) level = 'degraded';
  if (uniqueAlarms.length >= 2) level = 'critical';

  return {
    level,
    metrics: {
      blocksAnalyzed: recent.length,
      maxGapSeconds,
      maxBaseFeeGwei,
      window: windowSize,
      stallThresholdSeconds,
      feeCeilingGwei,
      lowActivityTxThreshold,
      lowActivityBlockCount
    },
    alarms: uniqueAlarms
  };
}

export function createAlarmState() {
  return {
    consecutiveBadReads: 0,
    lastAlarmAt: 0
  };
}

export function recordReadFailure(state, config, nowMs) {
  state.consecutiveBadReads += 1;
  const threshold = config.consecutiveBadReadsToAlarm;
  const cooldownMs = config.alarmCooldownMs;
  const reached = state.consecutiveBadReads >= threshold;
  const cooledDown = (nowMs - state.lastAlarmAt) >= cooldownMs;
  if (reached && cooledDown) {
    state.lastAlarmAt = nowMs;
    return {
      alarm: true,
      consecutiveBadReads: state.consecutiveBadReads,
      threshold,
      cooldownMs
    };
  }
  return {
    alarm: false,
    consecutiveBadReads: state.consecutiveBadReads,
    threshold,
    cooldownMs
  };
}

export function recordReadSuccess(state) {
  state.consecutiveBadReads = 0;
}

export function buildReadFailureSummary(failure, config) {
  return {
    level: 'critical',
    metrics: {
      consecutiveBadReads: failure.consecutiveBadReads,
      consecutiveBadReadsToAlarm: config.consecutiveBadReadsToAlarm,
      alarmCooldownMs: config.alarmCooldownMs
    },
    alarms: ['READ_FAILURE_STREAK']
  };
}

function combineSignals(externalSignal, timeoutMs) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!externalSignal) return timeoutSignal;
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([externalSignal, timeoutSignal]);
  }
  const controller = new AbortController();
  const onAbort = () => controller.abort(externalSignal.reason);
  const onTimeout = () => controller.abort(timeoutSignal.reason);
  if (externalSignal.aborted) {
    controller.abort(externalSignal.reason);
  } else {
    externalSignal.addEventListener('abort', onAbort, { once: true });
  }
  timeoutSignal.addEventListener('abort', onTimeout, { once: true });
  return controller.signal;
}

async function rpcCall(endpoint, method, params, options = {}) {
  const timeoutMs = options.timeoutMs ?? 10000;
  const signal = combineSignals(options.signal, timeoutMs);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal
  });
  if (!response.ok) {
    throw new Error(`rpc_http_${response.status}`);
  }
  const data = await response.json();
  if (data && data.error) {
    const message = typeof data.error.message === 'string' ? data.error.message : 'rpc_error';
    throw new Error(message);
  }
  return data.result;
}

export async function fetchBlocks(endpoint, count, options = {}) {
  const latestHex = await rpcCall(endpoint, 'eth_blockNumber', [], options);
  const latest = Number(BigInt(latestHex));
  const blocks = [];
  for (let i = count - 1; i >= 0; i--) {
    const number = latest - i;
    const hexNumber = '0x' + number.toString(16);
    const block = await rpcCall(endpoint, 'eth_getBlockByNumber', [hexNumber, false], options);
    if (!block) {
      throw new Error('rpc_missing_block');
    }
    blocks.push(block);
  }
  return blocks;
}

export async function loadReplayBlocks(filePath) {
  const raw = await readFile(filePath, 'utf8');
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error('replay_file_must_be_json_array');
  }
  return parsed;
}

export function formatSummary(summary) {
  return JSON.stringify(summary);
}

export function exitCodeForSummary(summary) {
  return summary.level === 'critical' ? 2 : 0;
}

async function runOnce(endpoint, config, options = {}) {
  const blocks = options.replay
    ? await loadReplayBlocks(options.replay)
    : await fetchBlocks(endpoint, config.window, { timeoutMs: config.requestTimeoutMs, signal: options.signal });
  return analyzeBlocks(blocks, config);
}

async function main() {
  const cliOpts = parseArgs(process.argv.slice(2));
  const config = resolveConfig(process.env, cliOpts);
  const endpoint = process.env.KRAFLA_SEPOLIA_RPC;

  if (cliOpts.replay) {
    try {
      const summary = await runOnce(endpoint, config, { replay: cliOpts.replay });
      process.stdout.write(formatSummary(summary) + '\n');
      if (cliOpts.once) {
        process.exit(exitCodeForSummary(summary));
      }
      // Replay is static data; in non-once mode report once and exit cleanly.
      process.exit(0);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'replay_error';
      console.error(`replay error: ${message}`);
      process.exit(1);
    }
  }

  if (!endpoint) {
    console.error('configuration error: KRAFLA_SEPOLIA_RPC is required');
    process.exit(1);
  }

  const alarmState = createAlarmState();
  let activeController = new AbortController();
  let timer = null;
  let shuttingDown = false;

  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    if (timer) clearInterval(timer);
    activeController.abort();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  const check = async () => {
    activeController = new AbortController();
    try {
      const blocks = await fetchBlocks(endpoint, config.window, {
        timeoutMs: config.requestTimeoutMs,
        signal: activeController.signal
      });
      recordReadSuccess(alarmState);
      const summary = analyzeBlocks(blocks, config);
      process.stdout.write(formatSummary(summary) + '\n');
      return summary;
    } catch (err) {
      if (shuttingDown) return null;
      const failure = recordReadFailure(alarmState, config, Date.now());
      if (failure.alarm) {
        const summary = buildReadFailureSummary(failure, config);
        process.stdout.write(formatSummary(summary) + '\n');
        return summary;
      }
      const message = err instanceof Error ? err.message : 'read_error';
      console.error(`read error: ${message}`);
      return null;
    }
  };

  const first = await check();
  if (cliOpts.once) {
    if (first) {
      process.exit(exitCodeForSummary(first));
    }
    process.exit(2);
  }

  timer = setInterval(() => {
    check().catch(() => {
      // Errors are handled inside check; this guard prevents unhandled rejections.
    });
  }, config.pollIntervalMs);
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  main().catch((err) => {
    const message = err instanceof Error ? err.message : 'unexpected_error';
    console.error(`fatal: ${message}`);
    process.exit(1);
  });
}
