import { readFileSync } from 'node:fs';

// The RPC endpoint is supplied by the SOLAR_SEPOLIA_RPC environment variable.
const endpoint = process.env.SOLAR_SEPOLIA_RPC;

function loadConfig() {
  let cfg = {};
  try {
    cfg = JSON.parse(readFileSync(new URL('../config.example.json', import.meta.url), 'utf8'));
  } catch {
    cfg = {};
  }
  return cfg;
}

export function parseArgs(argv) {
  const out = { single: false, replayFile: null, window: 15, baseFeeCapGwei: 35 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--single') out.single = true;
    else if (a === '--replay-file') out.replayFile = argv[++i];
    else if (a === '--window') out.window = Number(argv[++i]);
    else if (a === '--base-fee-cap-gwei') out.baseFeeCapGwei = Number(argv[++i]);
  }
  return out;
}

export function hexToNumber(h) {
  return Number(BigInt(h));
}

export function gwei(n) {
  return n / 1e9;
}

export function evaluateBlocks(blocks, opts = {}) {
  const window = opts.window ?? 15;
  const blockTimeDelaySeconds = opts.blockTimeDelaySeconds ?? 26;
  const baseFeeCapGwei = opts.baseFeeCapGwei ?? 35;
  const utilizationThreshold = opts.utilizationThreshold ?? 0.9;
  const utilizationStreak = opts.utilizationStreak ?? 3;
  const slice = Array.isArray(blocks) ? blocks.slice(-window) : [];
  const checks = [];

  let maxDelay = 0;
  for (let i = 1; i < slice.length; i++) {
    const delay = hexToNumber(slice[i].timestamp) - hexToNumber(slice[i - 1].timestamp);
    if (delay > maxDelay) maxDelay = delay;
    if (delay > blockTimeDelaySeconds) checks.push('block_time_delay');
  }

  let maxBaseFeeGwei = 0;
  for (const b of slice) {
    const fee = gwei(hexToNumber(b.baseFeePerGas));
    if (fee > maxBaseFeeGwei) maxBaseFeeGwei = fee;
    if (fee > baseFeeCapGwei) {
      checks.push('base_fee_surge');
      break;
    }
  }

  let streak = 0;
  let maxStreak = 0;
  for (const b of slice) {
    const used = hexToNumber(b.gasUsed);
    const limit = hexToNumber(b.gasLimit);
    const u = limit === 0 ? 0 : used / limit;
    if (u > utilizationThreshold) {
      streak += 1;
      if (streak > maxStreak) maxStreak = streak;
    } else {
      streak = 0;
    }
  }
  if (maxStreak >= utilizationStreak) checks.push('high_utilization_streak');

  const triggered = [...new Set(checks)];
  const status = triggered.length === 0 ? 'healthy' : (triggered.length >= 2 ? 'critical' : 'warning');
  return {
    status,
    metrics: {
      blocksEvaluated: slice.length,
      maxBlockDelaySeconds: maxDelay,
      maxBaseFeeGwei,
      maxUtilizationStreak: maxStreak
    },
    triggered
  };
}

async function rpcCall(ep, method, params, options = {}) {
  const timeoutMs = options.timeoutMs ?? 10000;
  const res = await fetch(ep, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal: options.signal ?? AbortSignal.timeout(timeoutMs)
  });
  const json = await res.json();
  if (json.error) throw new Error(json.error.message || 'RPC error');
  return json.result;
}

export async function fetchLatestBlocks(ep, n, options = {}) {
  // F1/F2 fix: fetch latest block number, then assemble the last N block headers.
  const latestHex = await rpcCall(ep, 'eth_blockNumber', [], options);
  const latest = Number(BigInt(latestHex));
  const count = Math.max(1, Number(n) || 1);
  const blocks = [];
  for (let i = 0; i < count; i++) {
    const number = latest - (count - 1 - i);
    if (number < 0) continue;
    const hex = '0x' + number.toString(16);
    const block = await rpcCall(ep, 'eth_getBlockByNumber', [hex, false], options);
    if (block) blocks.push(block);
  }
  return blocks;
}

async function runOnce(args, cfg, ep) {
  let blocks;
  if (args.replayFile) {
    blocks = JSON.parse(readFileSync(args.replayFile, 'utf8'));
  } else {
    blocks = await fetchLatestBlocks(ep, args.window, { timeoutMs: 10000 });
  }
  return evaluateBlocks(blocks, {
    window: args.window,
    baseFeeCapGwei: args.baseFeeCapGwei,
    blockTimeDelaySeconds: cfg.blockTimeDelaySeconds ?? 26,
    utilizationThreshold: cfg.utilizationThreshold ?? 0.9,
    utilizationStreak: cfg.utilizationStreak ?? 3
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cfg = loadConfig();
  const ep = endpoint;
  if (!ep) {
    console.error('configuration error: SOLAR_SEPOLIA_RPC not set');
    process.exit(1);
  }

  const pollIntervalMs = Number(cfg.pollIntervalMs ?? 30000);
  const consecutiveBadReadsToAlarm = Number(cfg.consecutiveBadReadsToAlarm ?? 3);
  const alarmCooldownMs = Number(cfg.alarmCooldownMs ?? 300000);
  let badReads = 0;
  let lastAlarmAt = 0;
  let stopped = false;
  let timer = null;

  const shutdown = () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  const emit = (obj) => {
    console.log(JSON.stringify({ ts: new Date().toISOString(), ...obj }));
  };

  const tick = async () => {
    try {
      const r = await runOnce(args, cfg, ep);
      badReads = 0;
      emit(r);
      if (args.single) {
        if (r.status === 'critical') process.exit(2);
        process.exit(0);
      }
    } catch (err) {
      badReads += 1;
      const now = Date.now();
      const alarm = badReads >= consecutiveBadReadsToAlarm && (now - lastAlarmAt >= alarmCooldownMs);
      if (alarm) lastAlarmAt = now;
      emit({
        status: 'critical',
        error: 'rpc_read_failed',
        message: err instanceof Error ? err.message : 'unknown error',
        consecutiveBadReads: badReads,
        alarm
      });
      if (args.single) process.exit(2);
    }
  };

  await tick();
  if (!args.single && !stopped) {
    const schedule = () => {
      timer = setTimeout(async () => {
        await tick();
        if (!stopped) schedule();
      }, pollIntervalMs);
      if (typeof timer.unref === 'function') timer.unref();
    };
    schedule();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : 'fatal error');
    process.exit(1);
  });
}
