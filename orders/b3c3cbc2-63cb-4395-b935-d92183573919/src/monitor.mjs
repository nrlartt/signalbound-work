import { pathToFileURL } from 'node:url';

const DEFAULT_INTERVAL_MS = 12000;
const DEFAULT_TIMEOUT_MS = 4000;
const DEFAULT_LEGACY_SHARE = 0.5;
const DEFAULT_DYNAMIC_SHARE = 0.6;

function loadConfig() {
  const endpoint = process.env.SEPOLIA_RPC;
  if (!endpoint) {
    throw new Error('Configuration error: SEPOLIA_RPC environment variable is required');
  }
  return {
    endpoint,
    intervalMs: Number(process.env.MONITOR_INTERVAL_MS ?? DEFAULT_INTERVAL_MS),
    timeoutMs: Number(process.env.MONITOR_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS),
    legacyShare: Number(process.env.MONITOR_LEGACY_SHARE ?? DEFAULT_LEGACY_SHARE),
    dynamicShare: Number(process.env.MONITOR_DYNAMIC_SHARE ?? DEFAULT_DYNAMIC_SHARE),
  };
}

function countByType(transactions) {
  const byType = { '0': 0, '1': 0, '2': 0, '3': 0, '4': 0, other: 0 };
  for (const tx of transactions) {
    const type = String(tx.type ?? 0);
    if (Object.prototype.hasOwnProperty.call(byType, type)) {
      byType[type] += 1;
    } else {
      byType.other += 1;
    }
  }
  return byType;
}

function statusFor(block, config) {
  const transactions = block.transactions ?? [];
  const txCount = transactions.length;

  if (txCount === 0) {
    return 'empty';
  }

  const byType = countByType(transactions);

  if (byType['4'] > 0) {
    return 'setcode-seen';
  }

  if (byType['3'] > 0) {
    return 'blob-seen';
  }

  const legacyShare = byType['0'] / txCount;
  if (legacyShare > config.legacyShare) {
    return 'legacy-heavy';
  }

  const dynamicShare = byType['2'] / txCount;
  if (dynamicShare >= config.dynamicShare) {
    return 'dynamic-fee';
  }

  return 'mixed';
}

async function fetchLatestBlock(config) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_getBlockByNumber',
        params: ['latest', true],
        id: 1,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`RPC error: HTTP ${response.status}`);
    }

    const body = await response.json();
    return body.result;
  } finally {
    clearTimeout(timeoutId);
  }
}

function makeReading(blockNumber, txCount, byType, sameBlockCycles, status) {
  return {
    checkedAt: new Date().toISOString(),
    blockNumber,
    txCount,
    byType,
    sameBlockCycles,
    status,
  };
}

async function pollOnce(config, lastBlockNumber, sameBlockCycles) {
  let block;
  try {
    block = await fetchLatestBlock(config);
  } catch (error) {
    return {
      reading: makeReading(
        lastBlockNumber ?? null,
        0,
        { '0': 0, '1': 0, '2': 0, '3': 0, '4': 0, other: 0 },
        sameBlockCycles + 1,
        'rpc-error',
      ),
      lastBlockNumber,
      sameBlockCycles: sameBlockCycles + 1,
    };
  }

  const blockNumber = block?.number ?? null;
  const nextSameBlockCycles =
    blockNumber !== null && blockNumber === lastBlockNumber
      ? sameBlockCycles + 1
      : 0;

  const status = statusFor(block, config);
  const byType = block?.transactions ? countByType(block.transactions) : {
    '0': 0,
    '1': 0,
    '2': 0,
    '3': 0,
    '4': 0,
    other: 0,
  };
  const txCount = block?.transactions ? block.transactions.length : 0;

  return {
    reading: makeReading(blockNumber, txCount, byType, nextSameBlockCycles, status),
    lastBlockNumber: blockNumber ?? lastBlockNumber,
    sameBlockCycles: nextSameBlockCycles,
  };
}

export {
  loadConfig,
  countByType,
  statusFor,
  fetchLatestBlock,
  makeReading,
  pollOnce,
  DEFAULT_INTERVAL_MS,
  DEFAULT_TIMEOUT_MS,
  DEFAULT_LEGACY_SHARE,
  DEFAULT_DYNAMIC_SHARE,
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = loadConfig();
  let lastBlockNumber = null;
  let sameBlockCycles = 0;
  let intervalId = null;
  let abortController = null;

  function shutdown() {
    if (abortController !== null) {
      abortController.abort();
      abortController = null;
    }
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
    process.exit(0);
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  async function runCycle() {
    abortController = new AbortController();
    try {
      const result = await pollOnce(config, lastBlockNumber, sameBlockCycles);
      lastBlockNumber = result.lastBlockNumber;
      sameBlockCycles = result.sameBlockCycles;
      console.log(JSON.stringify(result.reading));
    } finally {
      abortController = null;
    }
  }

  runCycle();
  intervalId = setInterval(runCycle, config.intervalMs);
}