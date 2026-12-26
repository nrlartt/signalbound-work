import { readFile } from 'node:fs/promises';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const endpoint = process.env.ARCTIC_SEPOLIA_RPC;

function envNumber(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

const DEFAULT_DEPTH = envNumber('MONITOR_DEPTH', 14);
const DEFAULT_MAX_FEE_GWEI = envNumber('MONITOR_MAX_FEE_GWEI', 32);
const DEFAULT_POLL_INTERVAL_MS = envNumber('MONITOR_POLL_INTERVAL_MS', 30000);
const BAD_READS_TO_ALARM = Math.max(1, Math.floor(envNumber('MONITOR_BAD_READS_TO_ALARM', 3)));
const REARM_AFTER_MS = envNumber('MONITOR_REARM_AFTER_MS', 300000);

export function parseArgs(argv) {
  const options = {
    checkOnce: false,
    replayJson: null,
    depth: DEFAULT_DEPTH,
    maxFeeGwei: DEFAULT_MAX_FEE_GWEI,
    pollIntervalMs: DEFAULT_POLL_INTERVAL_MS
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check-once') {
      options.checkOnce = true;
    } else if (arg === '--replay-json') {
      options.replayJson = argv[++i] ?? null;
    } else if (arg === '--depth') {
      const v = Number(argv[++i]);
      if (Number.isFinite(v) && v > 0) options.depth = Math.floor(v);
    } else if (arg === '--max-fee-gwei') {
      const v = Number(argv[++i]);
      if (Number.isFinite(v) && v >= 0) options.maxFeeGwei = v;
    } else if (arg === '--poll-interval-ms') {
      const v = Number(argv[++i]);
      if (Number.isFinite(v) && v > 0) options.pollIntervalMs = Math.floor(v);
    }
  }
  return options;
}

export function hexToNumber(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'bigint') return Number(value);
  if (typeof value !== 'string') return null;
  const s = value.trim();
  if (s === '') return null;
  try {
    if (s.startsWith('0x') || s.startsWith('0X')) return Number(BigInt(s));
    if (/^-?\d+$/.test(s)) return Number(s);
    return Number(BigInt(s));
  } catch {
    return null;
  }
}

export function hexToGwei(value) {
  const wei = hexToNumber(value);
  if (wei === null) return null;
  return wei / 1e9;
}

function isBlockLike(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return (
    value.number !== undefined ||
    value.hash !== undefined ||
    value.timestamp !== undefined ||
    value.baseFeePerGas !== undefined ||
    value.transactions !== undefined
  );
}

function normalizeBlock(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (Object.prototype.hasOwnProperty.call(value, 'result')) {
    const r = value.result;
    if (isBlockLike(r)) return r;
  }
  if (isBlockLike(value)) return value;
  if (Object.prototype.hasOwnProperty.call(value, 'result')) {
    const r = value.result;
    if (r && typeof r === 'object' && !Array.isArray(r)) return r;
  }
  return value;
}

function getTxCount(block) {
  const txs = block?.transactions;
  if (Array.isArray(txs)) return txs.length;
  if (typeof txs === 'number' && Number.isFinite(txs)) return txs;
  if (typeof txs === 'string') {
    const n = hexToNumber(txs);
    if (n !== null) return n;
  }
  const tc = block?.transactionCount;
  if (typeof tc === 'number' && Number.isFinite(tc)) return tc;
  if (typeof tc === 'string') {
    const n = hexToNumber(tc);
    if (n !== null) return n;
  }
  return null;
}

export function evaluateWindow(blocks, options = {}) {
  const depth = Number(options.depth ?? DEFAULT_DEPTH);
  const maxFeeGwei = Number(options.maxFeeGwei ?? DEFAULT_MAX_FEE_GWEI);
  const safeDepth = Number.isFinite(depth) && depth > 0 ? Math.floor(depth) : DEFAULT_DEPTH;
  let windowBlocks = Array.isArray(blocks) ? blocks.slice(-safeDepth) : [];

  if (windowBlocks.length > 1) {
    const first = normalizeBlock(windowBlocks[0]);
    const last = normalizeBlock(windowBlocks[windowBlocks.length - 1]);
    const firstN = hexToNumber(first?.number);
    const lastN = hexToNumber(last?.number);
    if (firstN !== null && lastN !== null && firstN > lastN) {
      windowBlocks = [...windowBlocks].reverse();
    }
  }

  const faults = [];
  let maxGapSeconds = 0;
  let maxBaseFeeGwei = 0;
  let sparseRun = 0;
  let maxSparseRun = 0;

  for (let i = 0; i < windowBlocks.length; i += 1) {
    const block = normalizeBlock(windowBlocks[i]);

    if (i > 0) {
      const prev = normalizeBlock(windowBlocks[i - 1]);
      const ts = hexToNumber(block?.timestamp);
      const prevTs = hexToNumber(prev?.timestamp);
      if (ts !== null && prevTs !== null) {
        const gap = ts - prevTs;
        if (gap > maxGapSeconds) maxGapSeconds = gap;
        if (gap > 25) faults.push('timestamp-gap');
      }
    }

    const gwei = hexToGwei(block?.baseFeePerGas);
    if (gwei !== null && gwei > maxBaseFeeGwei) maxBaseFeeGwei = gwei;

    const txCount = getTxCount(block);
    if (txCount !== null) {
      if (txCount < 4) {
        sparseRun += 1;
        if (sparseRun > maxSparseRun) maxSparseRun = sparseRun;
      } else {
        sparseRun = 0;
      }
    } else {
      sparseRun = 0;
    }
  }

  if (maxBaseFeeGwei > maxFeeGwei) faults.push('base-fee');
  if (maxSparseRun >= 3) faults.push('sparse-blocks');

  const uniqueFaults = [...new Set(faults)];
  const level = uniqueFaults.length === 0 ? 'nominal' : uniqueFaults.length === 1 ? 'caution' : 'alert';
  return {
    level,
    faults: uniqueFaults,
    stats: {
      blocks: windowBlocks.length,
      maxGapSeconds,
      maxBaseFeeGwei,
      maxSparseRun
    }
  };
}

export async function fetchBlock(blockNumber, signal) {
  if (!endpoint) {
    throw new Error('Configuration error: ARCTIC_SEPOLIA_RPC is not set');
  }
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'eth_getBlockByNumber',
      params: [blockNumber, false]
    }),
    signal
  });
  if (!response.ok) {
    throw new Error(`RPC request failed with status ${response.status}`);
  }
  const payload = await response.json();
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('RPC error: invalid block result');
  }
  if (payload.error) {
    const msg = typeof payload.error === 'object' && payload.error !== null
      ? (payload.error.message ?? 'RPC error')
      : String(payload.error);
    throw new Error(`RPC error: ${msg}`);
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'result')) {
    const r = payload.result;
    if (isBlockLike(r)) {
      return r;
    }
    if (isBlockLike(payload)) {
      return payload;
    }
    if (r === null || r === undefined) {
      throw new Error('RPC error: missing block result');
    }
    if (r && typeof r === 'object' && !Array.isArray(r)) {
      return r;
    }
    throw new Error('RPC error: invalid block result');
  }

  if (isBlockLike(payload)) {
    return payload;
  }

  throw new Error('RPC error: invalid block result');
}

export async function fetchRecentBlocks(depth, signal) {
  const latest = await fetchBlock('latest', signal);
  const latestNumber = hexToNumber(latest.number);
  if (latestNumber === null) {
    throw new Error('RPC error: latest block number missing');
  }
  const blocks = [];
  const safeDepth = Number.isFinite(depth) && depth > 0 ? Math.floor(depth) : DEFAULT_DEPTH;
  for (let offset = safeDepth - 1; offset >= 0; offset -= 1) {
    const n = latestNumber - offset;
    const hex = '0x' + Math.max(0, n).toString(16);
    const block = await fetchBlock(hex, signal);
    blocks.push(block);
  }
  return blocks;
}

export async function loadReplayBlocks(filePath) {
  const raw = await readFile(filePath, 'utf8');
  let parsed = JSON.parse(raw);
  if (parsed && !Array.isArray(parsed) && Array.isArray(parsed.blocks)) {
    parsed = parsed.blocks;
  } else if (parsed && !Array.isArray(parsed) && Array.isArray(parsed.result)) {
    parsed = parsed.result;
  }
  if (!Array.isArray(parsed)) {
    if (isBlockLike(parsed)) {
      parsed = [parsed];
    } else {
      throw new Error('Replay JSON must be an array of blocks');
    }
  }
  return parsed.map((item) => {
    const normalized = normalizeBlock(item);
    return normalized ?? item;
  });
}

export async function runCycle(options, signal) {
  let blocks;
  if (options.replayJson) {
    blocks = await loadReplayBlocks(options.replayJson);
  } else {
    blocks = await fetchRecentBlocks(options.depth, signal);
  }
  return evaluateWindow(blocks, options);
}

export function decideAlarmState({ isBadRead, consecutiveBadReads, now, lastAlarmAt, badReadsToAlarm, rearmAfterMs }) {
  const threshold = Number.isFinite(badReadsToAlarm) && badReadsToAlarm > 0 ? badReadsToAlarm : BAD_READS_TO_ALARM;
  const nextBadReads = isBadRead ? consecutiveBadReads + 1 : 0;
  const shouldAlarm = isBadRead && nextBadReads >= threshold && (now - lastAlarmAt >= rearmAfterMs);
  return {
    consecutiveBadReads: nextBadReads,
    shouldAlarm,
    lastAlarmAt: shouldAlarm ? now : lastAlarmAt
  };
}

export function emitReading(reading) {
  process.stdout.write(JSON.stringify(reading) + '\n');
}

function combineSignals(signals) {
  const controller = new AbortController();
  const cleanups = [];
  const onAbort = (reason) => {
    for (const cleanup of cleanups) cleanup();
    controller.abort(reason);
  };
  for (const signal of signals) {
    if (!signal) continue;
    if (signal.aborted) {
      for (const cleanup of cleanups) cleanup();
      controller.abort(signal.reason);
      return controller.signal;
    }
    const listener = () => {
      onAbort(signal.reason);
    };
    signal.addEventListener('abort', listener, { once: true });
    cleanups.push(() => signal.removeEventListener('abort', listener));
  }
  return controller.signal;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.checkOnce) {
    const signal = AbortSignal.timeout(10000);
    try {
      const reading = await runCycle(options, signal);
      emitReading({ ...reading, consecutiveBadReads: 0 });
      process.exitCode = reading.level === 'alert' ? 2 : 0;
    } catch (error) {
      const message = error && typeof error.message === 'string' ? error.message : String(error);
      const decision = decideAlarmState({
        isBadRead: true,
        consecutiveBadReads: 0,
        now: Date.now(),
        lastAlarmAt: 0,
        badReadsToAlarm: BAD_READS_TO_ALARM,
        rearmAfterMs: REARM_AFTER_MS
      });
      emitReading({
        level: decision.shouldAlarm ? 'alert' : 'caution',
        faults: ['read-error'],
        stats: { blocks: 0, maxGapSeconds: 0, maxBaseFeeGwei: 0, maxSparseRun: 0 },
        error: message,
        consecutiveBadReads: decision.consecutiveBadReads,
        ...(decision.shouldAlarm ? { alarm: true } : {})
      });
      process.exitCode = decision.shouldAlarm ? 2 : 0;
    }
    return;
  }

  let badReads = 0;
  let lastAlarmAt = 0;
  const shutdownController = new AbortController();
  let intervalId = null;
  let running = false;

  const run = async () => {
    if (running || shutdownController.signal.aborted) return;
    running = true;
    const signal = combineSignals([AbortSignal.timeout(10000), shutdownController.signal]);
    try {
      const reading = await runCycle(options, signal);
      const now = Date.now();
      const decision = decideAlarmState({
        isBadRead: false,
        consecutiveBadReads: badReads,
        now,
        lastAlarmAt,
        badReadsToAlarm: BAD_READS_TO_ALARM,
        rearmAfterMs: REARM_AFTER_MS
      });
      badReads = decision.consecutiveBadReads;
      lastAlarmAt = decision.lastAlarmAt;
      emitReading({
        ...reading,
        consecutiveBadReads: badReads
      });
    } catch (error) {
      const now = Date.now();
      const message = error && typeof error.message === 'string' ? error.message : String(error);
      const decision = decideAlarmState({
        isBadRead: true,
        consecutiveBadReads: badReads,
        now,
        lastAlarmAt,
        badReadsToAlarm: BAD_READS_TO_ALARM,
        rearmAfterMs: REARM_AFTER_MS
      });
      badReads = decision.consecutiveBadReads;
      lastAlarmAt = decision.lastAlarmAt;
      emitReading({
        level: decision.shouldAlarm ? 'alert' : 'caution',
        faults: ['read-error'],
        stats: { blocks: 0, maxGapSeconds: 0, maxBaseFeeGwei: 0, maxSparseRun: 0 },
        error: message,
        consecutiveBadReads: badReads,
        ...(decision.shouldAlarm ? { alarm: true } : {})
      });
    } finally {
      running = false;
    }
  };

  const shutdown = () => {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
    shutdownController.abort();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await run();
  if (!shutdownController.signal.aborted) {
    intervalId = setInterval(() => {
      void run();
    }, options.pollIntervalMs);
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  main().catch((error) => {
    const message = error && typeof error.message === 'string' ? error.message : String(error);
    process.stderr.write(message + '\n');
    process.exit(1);
  });
}
