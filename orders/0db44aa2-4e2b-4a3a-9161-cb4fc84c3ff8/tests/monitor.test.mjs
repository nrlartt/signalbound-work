import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

import {
  parseHexQuantity,
  weiToGwei,
  evaluateBlock,
  evaluateBadRead,
  createInitialState,
  resolveSettings,
  runMonitor
} from '../src/monitor.mjs';

function hex(n) {
  return '0x' + BigInt(n).toString(16);
}

function makeBlock({ number, hash, parentHash, baseFeePerGasGwei = 10, excessBlobGas = 0, timestamp = 1700000000 }) {
  return {
    number: hex(number),
    hash: hash ?? '0x' + number.toString(16).padStart(64, '0'),
    parentHash: parentHash ?? '0x' + (number - 1).toString(16).padStart(64, '0'),
    baseFeePerGas: hex(BigInt(baseFeePerGasGwei) * 1_000_000_000n),
    excessBlobGas: hex(excessBlobGas),
    timestamp: hex(timestamp)
  };
}

function makeMockFetch(block) {
  return async (_url, options) => {
    if (options && options.signal && options.signal.aborted) {
      throw new Error('aborted');
    }
    return {
      ok: true,
      async json() {
        return { jsonrpc: '2.0', id: 1, result: block };
      }
    };
  };
}

test('parseHexQuantity parses 0x-prefixed quantities', () => {
  assert.equal(parseHexQuantity('0x10', 'n'), 16n);
  assert.equal(parseHexQuantity('0x0', 'n'), 0n);
  assert.throws(() => parseHexQuantity('10', 'n'));
});

test('weiToGwei converts wei to gwei', () => {
  assert.equal(weiToGwei('0x3b9aca00'), 1);
});

test('evaluateBlock detects continuity ok then fee spike', () => {
  const settings = resolveSettings({
    argv: ['--check-once', '--fee-ceiling-gwei', '20'],
    env: { KARST_SEPOLIA_RPC: 'placeholder-via-env-name-only-not-url' },
    config: {}
  });
  // resolveSettings requires endpoint for live mode; for unit test we pass a non-empty env value name context.
  // The value is not used as a URL here because we call evaluateBlock directly.
  const state = createInitialState();
  const b1 = makeBlock({ number: 100, baseFeePerGasGwei: 10 });
  const r1 = evaluateBlock(b1, state, settings, 1000);
  assert.equal(r1.reading.continuity, 'baseline');
  assert.equal(r1.alerts.length, 0);

  const b2 = makeBlock({ number: 101, parentHash: b1.hash, baseFeePerGasGwei: 30 });
  const r2 = evaluateBlock(b2, state, settings, 2000);
  assert.equal(r2.reading.continuity, 'ok');
  assert.equal(r2.alerts.length, 1);
  assert.equal(r2.alerts[0].type, 'fee_spike');
});

test('evaluateBlock detects skipped height as reorg/continuity anomaly', () => {
  const settings = {
    feeCeilingGwei: 100,
    alertCooldownMs: 60000,
    maxConsecutiveBadReads: 3
  };
  const state = createInitialState();
  const b1 = makeBlock({ number: 100 });
  evaluateBlock(b1, state, settings, 1000);
  const b3 = makeBlock({ number: 102, parentHash: '0x' + '2'.repeat(64) });
  const r = evaluateBlock(b3, state, settings, 2000);
  assert.equal(r.reading.continuity, 'anomalous');
  assert.ok(r.alerts.some((a) => a.type === 'reorg_detected' && a.reason === 'skipped_height'));
});

test('evaluateBlock detects parent hash mismatch', () => {
  const settings = { feeCeilingGwei: 100, alertCooldownMs: 60000, maxConsecutiveBadReads: 3 };
  const state = createInitialState();
  const b1 = makeBlock({ number: 100, hash: '0x' + 'a'.repeat(64) });
  evaluateBlock(b1, state, settings, 1000);
  const b2 = makeBlock({ number: 101, hash: '0x' + 'b'.repeat(64), parentHash: '0x' + 'c'.repeat(64) });
  const r = evaluateBlock(b2, state, settings, 2000);
  assert.ok(r.alerts.some((a) => a.type === 'reorg_detected' && a.reason === 'parent_hash_mismatch'));
});

test('evaluateBadRead alarms after threshold and respects cooldown', () => {
  const settings = { maxConsecutiveBadReads: 3, alertCooldownMs: 60000, feeCeilingGwei: 25 };
  const state = createInitialState();
  const e = new Error('boom');
  const r1 = evaluateBadRead(state, settings, e, 1000);
  assert.equal(r1.alerts.length, 0);
  const r2 = evaluateBadRead(state, settings, e, 2000);
  assert.equal(r2.alerts.length, 0);
  const r3 = evaluateBadRead(state, settings, e, 3000);
  assert.equal(r3.alerts.length, 1);
  assert.equal(r3.alerts[0].type, 'bad_reads');
  const r4 = evaluateBadRead(state, settings, e, 4000);
  assert.equal(r4.alerts.length, 0);
});

test('runMonitor in replay mode reads local file and emits readings', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'karst-watch-'));
  const replayPath = path.join(tmpDir, 'headers.json');
  const headers = [
    makeBlock({ number: 200, baseFeePerGasGwei: 10 }),
    makeBlock({ number: 201, parentHash: '0x' + '200'.padStart(64, '0'), baseFeePerGasGwei: 11 })
  ];
  // fix parent hash for continuity
  headers[1].parentHash = headers[0].hash;
  await fs.writeFile(replayPath, JSON.stringify(headers), 'utf8');

  const lines = [];
  const stream = { write(chunk) { lines.push(chunk.toString()); } };
  const settings = {
    endpoint: undefined,
    intervalMs: 12000,
    feeCeilingGwei: 25,
    maxConsecutiveBadReads: 3,
    alertCooldownMs: 60000,
    requestTimeoutMs: 1000,
    checkOnce: true,
    replayHeadersPath: replayPath
  };
  const result = await runMonitor(settings, { stream, nowFn: () => 5000 });
  assert.equal(result.checks, 2);
  const parsed = lines.join('').trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(parsed.filter((p) => p.type === 'reading').length, 2);
  assert.equal(parsed[1].continuity, 'ok');
});

test('runMonitor --check-once with loopback RPC emits a reading', async () => {
  const block = makeBlock({ number: 300, baseFeePerGasGwei: 5 });
  const server = http.createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const msg = JSON.parse(body);
    assert.equal(msg.method, 'eth_getBlockByNumber');
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: block }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const endpointUrl = 'http://127.0.0.1:' + String(port);

  const lines = [];
  const stream = { write(chunk) { lines.push(chunk.toString()); } };
  try {
    const settings = {
      endpoint: endpointUrl,
      intervalMs: 12000,
      feeCeilingGwei: 25,
      maxConsecutiveBadReads: 3,
      alertCooldownMs: 60000,
      requestTimeoutMs: 2000,
      checkOnce: true,
      replayHeadersPath: undefined
    };
    const result = await runMonitor(settings, { stream, fetchFn: fetch, nowFn: () => 1000 });
    assert.equal(result.checks, 1);
    const parsed = lines.join('').trim().split('\n').map((l) => JSON.parse(l));
    assert.equal(parsed[0].type, 'reading');
    assert.equal(parsed[0].blockNumber, hex(300));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('CLI --check-once against loopback RPC emits reading and exits', async () => {
  const block = makeBlock({ number: 400, baseFeePerGasGwei: 5 });
  const server = http.createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const msg = JSON.parse(body);
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: block }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const endpointUrl = 'http://127.0.0.1:' + String(port);

  const entry = path.resolve('src/monitor.mjs');
  try {
    const child = spawn(process.execPath, [entry, '--check-once', '--interval-ms', '50'], {
      env: { ...process.env, KARST_SEPOLIA_RPC: endpointUrl },
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });

    const code = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error('CLI did not exit in time'));
      }, 5000);
      child.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
      child.on('close', (c) => {
        clearTimeout(timer);
        resolve(c);
      });
    });

    assert.equal(code, 0, `stderr: ${stderr}`);
    assert.equal(stderr, '');
    const lines = stdout.trim().split('\n').map((l) => JSON.parse(l));
    assert.ok(lines.some((l) => l.type === 'reading' && l.blockNumber === hex(400)));
    // Ensure endpoint was not printed.
    assert.ok(!stdout.includes(endpointUrl));
    assert.ok(!stderr.includes(endpointUrl));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('CLI exits on SIGTERM during pending interval and does not print endpoint', async () => {
  const block = makeBlock({ number: 500, baseFeePerGasGwei: 5 });
  const server = http.createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const msg = JSON.parse(body);
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: block }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const endpointUrl = 'http://127.0.0.1:' + String(port);

  const entry = path.resolve('src/monitor.mjs');
  try {
    const child = spawn(process.execPath, [entry, '--interval-ms', '10000'], {
      env: { ...process.env, KARST_SEPOLIA_RPC: endpointUrl },
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });

    // Wait for first reading, then signal during pending interval.
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('no reading before timeout')), 3000);
      child.stdout.on('data', () => {
        clearTimeout(timeout);
        resolve();
      });
    });
    child.kill('SIGTERM');

    const code = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        reject(new Error('CLI did not exit after SIGTERM'));
      }, 3000);
      child.on('close', (c) => {
        clearTimeout(timer);
        resolve(c);
      });
    });

    assert.equal(code, 0, `stderr: ${stderr}`);
    assert.ok(stdout.includes('"type":"reading"'));
    assert.ok(!stdout.includes(endpointUrl));
    assert.ok(!stderr.includes(endpointUrl));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
