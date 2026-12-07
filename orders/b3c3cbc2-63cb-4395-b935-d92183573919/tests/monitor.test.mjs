import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import {
  loadConfig,
  countByType,
  statusFor,
  fetchLatestBlock,
  makeReading,
  pollOnce,
} from '../src/monitor.mjs';

function makeBlock(transactions) {
  return {
    number: '0x1234567',
    timestamp: '0x' + Math.floor(Date.now() / 1000).toString(16),
    baseFeePerGas: '0x' + (1000000000).toString(16),
    transactions,
  };
}

function tx(type) {
  return { type };
}

async function withMockServer(handler, fn) {
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      handler(req, body, res);
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('loadConfig throws when SEPOLIA_RPC is missing', () => {
  const saved = process.env.SEPOLIA_RPC;
  delete process.env.SEPOLIA_RPC;
  assert.throws(() => loadConfig(), /Configuration error/);
  if (saved !== undefined) process.env.SEPOLIA_RPC = saved;
});

test('loadConfig reads endpoint from SEPOLIA_RPC environment', () => {
  process.env.SEPOLIA_RPC = 'http://127.0.0.1:9999';
  const config = loadConfig();
  assert.strictEqual(config.endpoint, 'http://127.0.0.1:9999');
  delete process.env.SEPOLIA_RPC;
});

test('countByType counts all seven categories', () => {
  const result = countByType([tx(0), tx(0), tx(1), tx(2), tx(3), tx(4), tx(5)]);
  assert.deepStrictEqual(result, { '0': 2, '1': 1, '2': 1, '3': 1, '4': 1, other: 1 });
});

test('statusFor empty block returns empty', () => {
  assert.strictEqual(statusFor(makeBlock([]), { legacyShare: 0.5, dynamicShare: 0.6 }), 'empty');
});

test('statusFor setcode-seen wins over blob-seen', () => {
  const block = makeBlock([tx(3), tx(4)]);
  assert.strictEqual(statusFor(block, { legacyShare: 0.5, dynamicShare: 0.6 }), 'setcode-seen');
});

test('statusFor blob-seen', () => {
  const block = makeBlock([tx(3), tx(2)]);
  assert.strictEqual(statusFor(block, { legacyShare: 0.5, dynamicShare: 0.6 }), 'blob-seen');
});

test('statusFor legacy-heavy when legacy share more than half', () => {
  const block = makeBlock([tx(0), tx(0), tx(2)]);
  assert.strictEqual(statusFor(block, { legacyShare: 0.5, dynamicShare: 0.6 }), 'legacy-heavy');
});

test('statusFor dynamic-fee when dynamic share at least 60 percent', () => {
  const block = makeBlock([tx(2), tx(2), tx(2), tx(0)]);
  assert.strictEqual(statusFor(block, { legacyShare: 0.5, dynamicShare: 0.6 }), 'dynamic-fee');
});

test('statusFor mixed otherwise', () => {
  const block = makeBlock([tx(0), tx(2), tx(1)]);
  assert.strictEqual(statusFor(block, { legacyShare: 0.5, dynamicShare: 0.6 }), 'mixed');
});

test('fetchLatestBlock returns block result from loopback server', async () => {
  const block = makeBlock([tx(2), tx(2)]);
  await withMockServer((req, body, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: block }));
  }, async (endpoint) => {
    process.env.SEPOLIA_RPC = endpoint;
    const config = loadConfig();
    const result = await fetchLatestBlock(config);
    assert.deepStrictEqual(result, block);
    delete process.env.SEPOLIA_RPC;
  });
});

test('pollOnce rpc-error when connection fails', async () => {
  process.env.SEPOLIA_RPC = 'http://127.0.0.1:1';
  const config = loadConfig();
  const result = await pollOnce(config, null, 0);
  assert.strictEqual(result.reading.status, 'rpc-error');
  assert.strictEqual(result.reading.txCount, 0);
  assert.strictEqual(result.sameBlockCycles, 1);
  delete process.env.SEPOLIA_RPC;
});

test('pollOnce tracks sameBlockCycles across repeated block numbers', async () => {
  const block = makeBlock([tx(2)]);
  await withMockServer((req, body, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: block }));
  }, async (endpoint) => {
    process.env.SEPOLIA_RPC = endpoint;
    const config = loadConfig();
    const first = await pollOnce(config, null, 0);
    assert.strictEqual(first.reading.sameBlockCycles, 0);
    const second = await pollOnce(config, first.lastBlockNumber, first.reading.sameBlockCycles);
    assert.strictEqual(second.reading.sameBlockCycles, 1);
    delete process.env.SEPOLIA_RPC;
  });
});

test('makeReading shape', () => {
  const reading = makeReading('0x1', 3, { '0': 1, '1': 0, '2': 2, '3': 0, '4': 0, other: 0 }, 2, 'mixed');
  assert.ok(typeof reading.checkedAt === 'string' && /\d{4}-\d{2}-\d{2}T/.test(reading.checkedAt));
  assert.strictEqual(reading.blockNumber, '0x1');
  assert.strictEqual(reading.txCount, 3);
  assert.deepStrictEqual(reading.byType, { '0': 1, '1': 0, '2': 2, '3': 0, '4': 0, other: 0 });
  assert.strictEqual(reading.sameBlockCycles, 2);
  assert.strictEqual(reading.status, 'mixed');
});

test('all seven statuses reachable', () => {
  const config = { legacyShare: 0.5, dynamicShare: 0.6 };
  assert.strictEqual(statusFor(makeBlock([]), config), 'empty');
  assert.strictEqual(statusFor(makeBlock([tx(4)]), config), 'setcode-seen');
  assert.strictEqual(statusFor(makeBlock([tx(3)]), config), 'blob-seen');
  assert.strictEqual(statusFor(makeBlock([tx(0), tx(0), tx(2)]), config), 'legacy-heavy');
  assert.strictEqual(statusFor(makeBlock([tx(2), tx(2), tx(2), tx(0)]), config), 'dynamic-fee');
  assert.strictEqual(statusFor(makeBlock([tx(0), tx(2), tx(1)]), config), 'mixed');
});

test('setcode-seen before blob-seen when both present', () => {
  const block = makeBlock([tx(3), tx(4)]);
  assert.strictEqual(statusFor(block, { legacyShare: 0.5, dynamicShare: 0.6 }), 'setcode-seen');
});

test('config.example.json endpointEnv matches SEPOLIA_RPC read by loadConfig', () => {
  const config = JSON.parse(readFileSync(new URL('../config.example.json', import.meta.url), 'utf8'));
  assert.strictEqual(config.endpointEnv, 'SEPOLIA_RPC');
  process.env.SEPOLIA_RPC = 'http://127.0.0.1:9999';
  const loaded = loadConfig();
  assert.strictEqual(loaded.endpoint, 'http://127.0.0.1:9999');
  delete process.env.SEPOLIA_RPC;
});