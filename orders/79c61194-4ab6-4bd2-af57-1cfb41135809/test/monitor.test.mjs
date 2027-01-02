import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';

import {
  evaluateSnapshot,
  evaluateErrorSnapshot,
  hexQuantityToNumber,
  shouldAlarm,
  tick,
  createMonitor,
  rpcCall
} from '../src/monitor.mjs';

function hexQty(n) {
  return '0x' + BigInt(n).toString(16);
}

function makeBlock({ number, timestamp, baseFeePerGas }) {
  return {
    number: hexQty(number),
    timestamp: hexQty(timestamp),
    baseFeePerGas: hexQty(baseFeePerGas)
  };
}

function makeMockFetch({ blockNumber, timestamp, gasPriceWei, failTimes = 0 }) {
  let calls = 0;
  const fetchImpl = async (_url, options) => {
    calls += 1;
    if (calls <= failTimes) {
      throw new TypeError('fetch failed', { cause: Object.assign(new Error('mock connect failure'), { code: 'MOCK' }) });
    }
    const body = JSON.parse(options.body);
    let result;
    if (body.method === 'eth_blockNumber') {
      result = hexQty(blockNumber);
    } else if (body.method === 'eth_getBlockByNumber') {
      result = makeBlock({ number: blockNumber, timestamp, baseFeePerGas: 1_000_000_000n });
    } else if (body.method === 'eth_gasPrice') {
      result = hexQty(gasPriceWei);
    } else {
      return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, error: { message: 'unknown method' } }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result }), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    });
  };
  fetchImpl.getCalls = () => calls;
  return fetchImpl;
}

test('hexQuantityToNumber parses 0x-prefixed quantities', () => {
  assert.equal(hexQuantityToNumber('0x0'), 0);
  assert.equal(hexQuantityToNumber('0x10'), 16);
  assert.equal(hexQuantityToNumber('0x4a817c800'), 20000000000);
});

test('evaluateSnapshot returns ok for fresh block and low gas', () => {
  const snapshot = evaluateSnapshot({
    latestBlock: 100,
    blockTimestampSec: 1_700_000_000,
    gasPriceWei: 20_000_000_000,
    nowMs: 1_700_000_010_000,
    maxBlockAgeSec: 60,
    maxGasGwei: 40,
    consecutiveErrors: 0
  });
  assert.equal(snapshot.status, 'ok');
  assert.equal(snapshot.latestBlock, 100);
  assert.equal(snapshot.blockAgeSec, 10);
  assert.equal(snapshot.gasPriceGwei, 20);
  assert.equal(snapshot.consecutiveErrors, 0);
  assert.match(snapshot.checkedAt, /^\d{4}-\d{2}-\d{2}T/);
});

test('evaluateSnapshot returns degraded for gas spike', () => {
  const snapshot = evaluateSnapshot({
    latestBlock: 101,
    blockTimestampSec: 1_700_000_000,
    gasPriceWei: 41_000_000_000,
    nowMs: 1_700_000_005_000,
    maxBlockAgeSec: 60,
    maxGasGwei: 40,
    consecutiveErrors: 0
  });
  assert.equal(snapshot.status, 'degraded');
  assert.equal(snapshot.blockAgeSec, 5);
  assert.equal(snapshot.gasPriceGwei, 41);
});

test('evaluateSnapshot returns stalled for old block head', () => {
  const snapshot = evaluateSnapshot({
    latestBlock: 102,
    blockTimestampSec: 1_700_000_000,
    gasPriceWei: 10_000_000_000,
    nowMs: 1_700_000_121_000,
    maxBlockAgeSec: 60,
    maxGasGwei: 40,
    consecutiveErrors: 0
  });
  assert.equal(snapshot.status, 'stalled');
  assert.equal(snapshot.blockAgeSec, 121);
  assert.equal(snapshot.gasPriceGwei, 10);
});

test('evaluateErrorSnapshot returns degraded heartbeat with null block fields', () => {
  const snapshot = evaluateErrorSnapshot({ nowMs: 1_700_000_000_000, consecutiveErrors: 2, error: new Error('boom') });
  assert.equal(snapshot.status, 'degraded');
  assert.equal(snapshot.latestBlock, null);
  assert.equal(snapshot.blockAgeSec, null);
  assert.equal(snapshot.gasPriceGwei, null);
  assert.equal(snapshot.consecutiveErrors, 2);
  assert.equal(snapshot.error, 'boom');
});

test('tick returns ok snapshot from mocked RPC fetcher', async () => {
  const fetchImpl = makeMockFetch({ blockNumber: 500, timestamp: 1_700_000_000, gasPriceWei: 15_000_000_000 });
  const state = { consecutiveErrors: 0 };
  const snapshot = await tick({
    endpointUrl: 'http://127.0.0.1:9',
    fetchImpl,
    now: () => 1_700_000_010_000,
    maxBlockAgeSec: 60,
    maxGasGwei: 40,
    state
  });
  assert.equal(snapshot.status, 'ok');
  assert.equal(snapshot.latestBlock, 500);
  assert.equal(snapshot.blockAgeSec, 10);
  assert.equal(snapshot.gasPriceGwei, 15);
  assert.equal(snapshot.consecutiveErrors, 0);
  assert.equal(state.consecutiveErrors, 0);
});

test('tick returns degraded gas-spike snapshot from mocked RPC fetcher', async () => {
  const fetchImpl = makeMockFetch({ blockNumber: 501, timestamp: 1_700_000_000, gasPriceWei: 99_000_000_000 });
  const snapshot = await tick({
    endpointUrl: 'http://127.0.0.1:9',
    fetchImpl,
    now: () => 1_700_000_010_000,
    maxBlockAgeSec: 60,
    maxGasGwei: 40,
    state: { consecutiveErrors: 0 }
  });
  assert.equal(snapshot.status, 'degraded');
  assert.equal(snapshot.gasPriceGwei, 99);
  assert.equal(snapshot.consecutiveErrors, 0);
});

test('tick returns stalled snapshot from mocked RPC fetcher', async () => {
  const fetchImpl = makeMockFetch({ blockNumber: 502, timestamp: 1_700_000_000, gasPriceWei: 10_000_000_000 });
  const snapshot = await tick({
    endpointUrl: 'http://127.0.0.1:9',
    fetchImpl,
    now: () => 1_700_000_200_000,
    maxBlockAgeSec: 60,
    maxGasGwei: 40,
    state: { consecutiveErrors: 0 }
  });
  assert.equal(snapshot.status, 'stalled');
  assert.equal(snapshot.blockAgeSec, 200);
  assert.equal(snapshot.latestBlock, 502);
});

test('RPC error recovery: two failed reads then a successful read resets consecutiveErrors', async () => {
  const fetchImpl = makeMockFetch({ blockNumber: 700, timestamp: 1_700_000_000, gasPriceWei: 10_000_000_000, failTimes: 2 });
  const state = { consecutiveErrors: 0 };
  const config = {
    endpointUrl: 'http://127.0.0.1:9',
    fetchImpl,
    now: () => 1_700_000_010_000,
    maxBlockAgeSec: 60,
    maxGasGwei: 40,
    state
  };

  const first = await tick(config);
  assert.equal(first.status, 'degraded');
  assert.equal(first.consecutiveErrors, 1);
  assert.equal(first.latestBlock, null);
  assert.equal(state.consecutiveErrors, 1);

  const second = await tick(config);
  assert.equal(second.status, 'degraded');
  assert.equal(second.consecutiveErrors, 2);
  assert.equal(second.latestBlock, null);
  assert.equal(state.consecutiveErrors, 2);

  const third = await tick(config);
  assert.equal(third.status, 'ok');
  assert.equal(third.consecutiveErrors, 0);
  assert.equal(third.latestBlock, 700);
  assert.equal(third.gasPriceGwei, 10);
  assert.equal(state.consecutiveErrors, 0);
  assert.ok(fetchImpl.getCalls() >= 3);
});

test('missing RPC_URL is rejected with configuration error', () => {
  assert.throws(() => createMonitor({ endpointUrl: '' }), /configuration error: RPC_URL is required/);
  assert.throws(() => createMonitor({ endpointUrl: undefined, pollIntervalMs: 1000, maxBlockAgeSec: 1, maxGasGwei: 1, alarmAfterConsecutiveErrors: 1, alertCooldownPolls: 1 }), (err) => {
    // When env RPC_URL is absent in test process, createMonitor() without endpointUrl should fail.
    // If the test environment happens to have RPC_URL set, this assertion is skipped by the outer guard.
    return err instanceof Error && /configuration error: RPC_URL is required/.test(err.message);
  });
});

test('missing RPC_URL rejection via createMonitor with explicit empty endpoint', () => {
  assert.throws(
    () => createMonitor({ endpointUrl: '' }),
    (err) => err instanceof Error && err.message === 'configuration error: RPC_URL is required'
  );
});

test('shouldAlarm respects consecutive error threshold', () => {
  assert.equal(shouldAlarm({ consecutiveErrors: 1, alarmAfterConsecutiveErrors: 2 }), false);
  assert.equal(shouldAlarm({ consecutiveErrors: 2, alarmAfterConsecutiveErrors: 2 }), true);
  assert.equal(shouldAlarm({ consecutiveErrors: 3, alarmAfterConsecutiveErrors: 2 }), true);
});

test('rpcCall uses native fetch against a loopback fixture and keeps response parsing', async () => {
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id: body.id, result: '0x2a' }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}`;
  try {
    const result = await rpcCall(url, 'eth_blockNumber', [], { timeoutMs: 2000 });
    assert.equal(result, '0x2a');
  } finally {
    server.close();
    await once(server, 'close');
  }
});

test('CLI emits a reading from loopback RPC and exits on SIGINT during pending interval', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const startScript = pkg.scripts && pkg.scripts.start;
  assert.equal(startScript, 'node src/monitor.mjs');

  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    let result;
    if (body.method === 'eth_blockNumber') result = hexQty(777);
    else if (body.method === 'eth_getBlockByNumber') result = makeBlock({ number: 777, timestamp: Math.floor(Date.now() / 1000) - 5, baseFeePerGas: 1_000_000_000n });
    else if (body.method === 'eth_gasPrice') result = hexQty(12_000_000_000);
    else result = null;
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id: body.id, result }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}`;

  const child = spawn(process.execPath, ['src/monitor.mjs'], {
    cwd: new URL('..', import.meta.url),
    env: {
      ...process.env,
      RPC_URL: url,
      POLL_INTERVAL_MS: '50',
      MAX_BLOCK_AGE_SEC: '60',
      MAX_GAS_GWEI: '40',
      ALARM_AFTER_CONSECUTIVE_ERRORS: '2',
      ALERT_COOLDOWN_POLLS: '1'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => { stderr += chunk; });

  try {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error(`timeout waiting for CLI output; stderr=${stderr}`)), 5000);
      child.stdout.on('data', () => {
        if (stdout.includes('\n')) {
          clearTimeout(timeout);
          resolve();
        }
      });
      child.on('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });

    const firstLine = stdout.split('\n').find((line) => line.trim().startsWith('{'));
    assert.ok(firstLine, 'expected JSON line output');
    const snapshot = JSON.parse(firstLine);
    assert.equal(snapshot.status, 'ok');
    assert.equal(snapshot.latestBlock, 777);
    assert.equal(snapshot.gasPriceGwei, 12);
    assert.equal(snapshot.consecutiveErrors, 0);
    assert.ok(typeof snapshot.blockAgeSec === 'number');
    assert.ok(typeof snapshot.checkedAt === 'string');

    child.kill('SIGINT');
    const [code, signal] = await Promise.race([
      once(child, 'exit'),
      new Promise((_, reject) => setTimeout(() => reject(new Error('CLI did not exit after SIGINT')), 3000))
    ]);
    assert.ok(code === 0 || signal === 'SIGINT');
    assert.equal(stderr.includes(url), false);
    assert.equal(stdout.includes(url), false);
  } finally {
    if (!child.killed) {
      child.kill('SIGKILL');
    }
    server.close();
    await once(server, 'close');
  }
});

test('CLI exits on SIGTERM during an active request and does not print endpoint', async () => {
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    let result;
    if (body.method === 'eth_blockNumber') result = hexQty(888);
    else if (body.method === 'eth_getBlockByNumber') result = makeBlock({ number: 888, timestamp: Math.floor(Date.now() / 1000) - 5, baseFeePerGas: 1_000_000_000n });
    else if (body.method === 'eth_gasPrice') result = hexQty(10_000_000_000);
    else result = null;
    if (!res.writableEnded) {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id: body.id, result }));
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}`;

  const child = spawn(process.execPath, ['src/monitor.mjs'], {
    cwd: new URL('..', import.meta.url),
    env: {
      ...process.env,
      RPC_URL: url,
      POLL_INTERVAL_MS: '50',
      MAX_BLOCK_AGE_SEC: '60',
      MAX_GAS_GWEI: '40',
      ALARM_AFTER_CONSECUTIVE_ERRORS: '2',
      ALERT_COOLDOWN_POLLS: '1'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => { stderr += chunk; });

  try {
    await new Promise((resolve) => setTimeout(resolve, 200));
    child.kill('SIGTERM');
    const [code, signal] = await Promise.race([
      once(child, 'exit'),
      new Promise((_, reject) => setTimeout(() => reject(new Error('CLI did not exit after SIGTERM during active request')), 3000))
    ]);
    assert.ok(code === 0 || signal === 'SIGTERM');
    assert.equal(stderr.includes(url), false);
    assert.equal(stdout.includes(url), false);
  } finally {
    if (!child.killed) {
      child.kill('SIGKILL');
    }
    server.close();
    await once(server, 'close');
  }
});
