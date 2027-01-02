import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import {
  readConfig,
  evaluateStatus,
  decideAlarm,
  tick,
  createInitialState
} from '../src/monitor.mjs';

function hex(n) {
  return '0x' + Number(n).toString(16);
}

function mockRpcFetch({ blockNumber, timestampSec, headNumber }) {
  return async (_url, options) => {
    const body = JSON.parse(options.body);
    if (body.method === 'eth_getBlockByNumber') {
      return {
        json: async () => ({
          jsonrpc: '2.0',
          id: body.id,
          result: {
            number: hex(blockNumber),
            timestamp: hex(timestampSec)
          }
        })
      };
    }
    if (body.method === 'eth_blockNumber') {
      return {
        json: async () => ({
          jsonrpc: '2.0',
          id: body.id,
          result: hex(headNumber ?? blockNumber)
        })
      };
    }
    return { json: async () => ({ jsonrpc: '2.0', id: body.id, error: { message: 'unknown method' } }) };
  };
}

test('missing RPC_URL is rejected', () => {
  assert.throws(
    () => readConfig({}),
    /configuration error: RPC_URL is required/
  );
});

test('evaluateStatus reports ok for fresh, in-sync head', () => {
  const nowMs = 1_700_000_000_000;
  const snapshot = evaluateStatus({
    latestBlock: 100,
    blockTimestampSec: Math.floor(nowMs / 1000) - 10,
    nowMs,
    maxBlockAgeSec: 60,
    maxLagBlocks: 4,
    peerLatestBlock: 100,
    consecutiveErrors: 0
  });
  assert.equal(snapshot.status, 'ok');
  assert.equal(snapshot.latestBlock, 100);
  assert.equal(snapshot.blockAgeSec, 10);
  assert.equal(snapshot.consecutiveErrors, 0);
  assert.equal(snapshot.checkedAt, new Date(nowMs).toISOString());
});

test('evaluateStatus reports degraded when lag exceeds MAX_LAG_BLOCKS', () => {
  const nowMs = 1_700_000_000_000;
  const snapshot = evaluateStatus({
    latestBlock: 100,
    blockTimestampSec: Math.floor(nowMs / 1000) - 5,
    nowMs,
    maxBlockAgeSec: 60,
    maxLagBlocks: 4,
    peerLatestBlock: 106,
    consecutiveErrors: 0
  });
  assert.equal(snapshot.status, 'degraded');
  assert.equal(snapshot.blockAgeSec, 5);
});

test('evaluateStatus reports stalled when head is older than MAX_BLOCK_AGE_SEC', () => {
  const nowMs = 1_700_000_000_000;
  const snapshot = evaluateStatus({
    latestBlock: 100,
    blockTimestampSec: Math.floor(nowMs / 1000) - 120,
    nowMs,
    maxBlockAgeSec: 60,
    maxLagBlocks: 4,
    peerLatestBlock: 100,
    consecutiveErrors: 0
  });
  assert.equal(snapshot.status, 'stalled');
  assert.equal(snapshot.blockAgeSec, 120);
});

test('tick covers ok, lagged degraded, stalled head using mocked RPC fetcher', async () => {
  const nowMs = 1_700_000_000_000;
  const cfg = {
    endpoint: 'http://rpc.local',
    pollIntervalMs: 15000,
    maxBlockAgeSec: 60,
    maxLagBlocks: 4,
    alarmAfterConsecutiveErrors: 3,
    alarmCooldownMs: 60000,
    requestTimeoutMs: 10000
  };

  const okState = createInitialState();
  const ok = await tick(okState, cfg, mockRpcFetch({ blockNumber: 200, timestampSec: Math.floor(nowMs / 1000) - 5, headNumber: 200 }), nowMs);
  assert.equal(ok.status, 'ok');
  assert.equal(ok.latestBlock, 200);
  assert.equal(ok.consecutiveErrors, 0);

  const laggedState = createInitialState();
  const lagged = await tick(laggedState, cfg, mockRpcFetch({ blockNumber: 200, timestampSec: Math.floor(nowMs / 1000) - 5, headNumber: 210 }), nowMs);
  assert.equal(lagged.status, 'degraded');
  assert.equal(lagged.latestBlock, 200);

  const stalledState = createInitialState();
  const stalled = await tick(stalledState, cfg, mockRpcFetch({ blockNumber: 200, timestampSec: Math.floor(nowMs / 1000) - 500, headNumber: 200 }), nowMs);
  assert.equal(stalled.status, 'stalled');
  assert.equal(stalled.blockAgeSec, 500);
});

test('RPC error recovery: N failed reads then a successful read after N+1 ticks', async () => {
  const nowMs = 1_700_000_000_000;
  const cfg = {
    endpoint: 'http://rpc.local',
    pollIntervalMs: 15000,
    maxBlockAgeSec: 60,
    maxLagBlocks: 4,
    alarmAfterConsecutiveErrors: 3,
    alarmCooldownMs: 60000,
    requestTimeoutMs: 10000
  };
  const state = createInitialState();
  let calls = 0;
  const fetcher = async (_url, options) => {
    calls += 1;
    // First 2 ticks fail on the first RPC call (eth_getBlockByNumber).
    if (calls <= 2) {
      throw new TypeError('fetch failed');
    }
    // Third tick succeeds: eth_getBlockByNumber then eth_blockNumber (2 RPC calls).
    return await mockRpcFetch({ blockNumber: 300, timestampSec: Math.floor(nowMs / 1000) - 2, headNumber: 300 })(_url, options);
  };

  // N=2 failed reads (2 ticks), then 1 successful read (tick 3) => N+1 ticks total.
  const fail1 = await tick(state, cfg, fetcher, nowMs);
  assert.equal(fail1.status, 'degraded');
  assert.equal(fail1.consecutiveErrors, 1);
  assert.equal(fail1.latestBlock, null);

  const fail2 = await tick(state, cfg, fetcher, nowMs + 1000);
  assert.equal(fail2.status, 'degraded');
  assert.equal(fail2.consecutiveErrors, 2);
  assert.equal(fail2.latestBlock, null);

  const recovered = await tick(state, cfg, fetcher, nowMs + 2000);
  assert.equal(recovered.status, 'ok');
  assert.equal(recovered.consecutiveErrors, 0);
  assert.equal(recovered.latestBlock, 300);
  // 1 failed call + 1 failed call + 2 successful calls (block + head) = 4 RPC calls across 3 ticks.
  assert.equal(calls, 4);
});

test('decideAlarm alarms after threshold and respects cooldown', () => {
  const nowMs = 1_700_000_000_000;
  const cfg = { alarmAfterConsecutiveErrors: 3, alarmCooldownMs: 60000 };
  assert.equal(decideAlarm({ consecutiveErrors: 2, lastAlarmAtMs: null, nowMs, ...cfg }).alarm, false);
  assert.equal(decideAlarm({ consecutiveErrors: 3, lastAlarmAtMs: null, nowMs, ...cfg }).alarm, true);
  assert.equal(decideAlarm({ consecutiveErrors: 4, lastAlarmAtMs: nowMs, nowMs: nowMs + 1000, ...cfg }).alarm, false);
  assert.equal(decideAlarm({ consecutiveErrors: 4, lastAlarmAtMs: nowMs, nowMs: nowMs + 60001, ...cfg }).alarm, true);
});

test('CLI emits a reading and exits within bound during an active request/pending interval (loopback RPC)', async (t) => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const [cmd, ...args] = pkg.scripts.start.split(' ');

  let requestCount = 0;
  const server = http.createServer(async (req, res) => {
    requestCount += 1;
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (requestCount === 2) {
      // Delay second response so shutdown happens during an active request/pending work.
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    const nowSec = Math.floor(Date.now() / 1000);
    let result;
    if (body.method === 'eth_getBlockByNumber') {
      result = { number: hex(500), timestamp: hex(nowSec - 2) };
    } else if (body.method === 'eth_blockNumber') {
      result = hex(500);
    } else {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id: body.id, error: { message: 'unknown' } }));
      return;
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id: body.id, result }));
  });

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });
  const address = server.address();
  const rpcUrl = `http://127.0.0.1:${address.port}`;

  const child = spawn(cmd, args, {
    cwd: new URL('..', import.meta.url),
    env: {
      ...process.env,
      RPC_URL: rpcUrl,
      POLL_INTERVAL_MS: '50',
      MAX_BLOCK_AGE_SEC: '60',
      MAX_LAG_BLOCKS: '4',
      ALARM_AFTER_CONSECUTIVE_ERRORS: '3',
      ALARM_COOLDOWN_MS: '60000',
      REQUEST_TIMEOUT_MS: '5000'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let stdout = '';
  let sawReading = false;
  child.stdout.on('data', (chunk) => {
    stdout += chunk.toString('utf8');
    if (!sawReading && stdout.includes('"status"')) {
      sawReading = true;
      // Give it a moment to enter the next poll (active request / pending interval), then stop.
      setTimeout(() => child.kill('SIGTERM'), 100);
    }
  });

  const exit = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error('CLI did not exit within bound'));
    }, 3000);
    child.on('exit', (code, signal) => {
      clearTimeout(timeout);
      resolve({ code, signal });
    });
  });

  assert.equal(sawReading, true, 'expected at least one JSON status reading on stdout');
  const lines = stdout.trim().split(/\n+/).filter(Boolean);
  const first = JSON.parse(lines[0]);
  assert.equal(first.status, 'ok');
  assert.equal(first.latestBlock, 500);
  assert.equal(typeof first.checkedAt, 'string');
  assert.equal(first.consecutiveErrors, 0);
  assert.ok(exit.code === 0 || exit.signal === 'SIGTERM');
});
