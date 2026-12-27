import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import {
  parseArgs,
  hexToNumber,
  buildReading,
  evaluateReading,
  evaluateFailure
} from '../src/monitor.mjs';

function closeServer(server) {
  if (typeof server.closeAllConnections === 'function') {
    server.closeAllConnections();
  }
  return new Promise((resolve) => {
    server.close(() => resolve());
  });
}

test('hexToNumber parses 0x-prefixed quantities', () => {
  assert.equal(hexToNumber('0x0'), 0);
  assert.equal(hexToNumber('0x' + (16).toString(16)), 16);
  assert.equal(hexToNumber('0x' + (255).toString(16)), 255);
});

test('parseArgs reads monitor options', () => {
  const options = parseArgs(['--check-once', '--cadence-ms', '5000', '--stale-sec', '30', '--min-txs', '2']);
  assert.equal(options.checkOnce, true);
  assert.equal(options.cadenceMs, 5000);
  assert.equal(options.staleSec, 30);
  assert.equal(options.minTxs, 2);
});

test('buildReading computes age and transaction count', () => {
  const nowMs = 1700000000000;
  const block = {
    number: '0x' + (100).toString(16),
    timestamp: '0x' + Math.floor(nowMs / 1000 - 30).toString(16),
    transactions: ['0x' + (1).toString(16), '0x' + (2).toString(16)]
  };
  const reading = buildReading(block, nowMs);
  assert.equal(reading.type, 'reading');
  assert.equal(reading.blockNumber, 100);
  assert.equal(reading.blockAgeSeconds, 30);
  assert.equal(reading.transactionCount, 2);
});

test('evaluateReading emits only observable threshold alerts', () => {
  const alerts = evaluateReading(
    { blockNumber: 1, blockAgeSeconds: 200, transactionCount: 0 },
    { staleSec: 120, minTxs: 1 }
  );
  assert.deepEqual(alerts.map((a) => a.reason), ['stale-block', 'low-transaction-count']);
});

test('evaluateFailure emits read-failure alert only at threshold', () => {
  assert.deepEqual(evaluateFailure(0, 1), []);
  assert.deepEqual(evaluateFailure(1, 1), [
    { type: 'alert', reason: 'read-failure', consecutiveFailures: 1, threshold: 1 }
  ]);
});

test('CLI check-once emits reading from loopback RPC and exits', async () => {
  const nowSec = Math.floor(Date.now() / 1000);
  const block = {
    number: '0x' + (42).toString(16),
    timestamp: '0x' + (nowSec - 5).toString(16),
    transactions: ['0x' + (10).toString(16)]
  };
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      const parsed = JSON.parse(body);
      assert.equal(parsed.method, 'eth_getBlockByNumber');
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: block }));
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  const endpoint = `http://127.0.0.1:${address.port}`;

  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const entry = pkg.scripts.start.replace(/^node\s+/, '');
  const child = spawn(process.execPath, [entry, '--check-once', '--stale-sec', '120', '--min-txs', '1'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    env: { ...process.env, PELJESAC_SEPOLIA_RPC: endpoint },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (d) => {
    stdout += d;
  });
  child.stderr.on('data', (d) => {
    stderr += d;
  });

  const [code] = await once(child, 'close');
  await closeServer(server);

  assert.equal(code, 0, stderr);
  const lines = stdout.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line));
  assert.equal(lines[0].type, 'reading');
  assert.equal(lines[0].blockNumber, 42);
  assert.equal(lines[0].transactionCount, 1);
  assert.ok(lines.every((line) => line.reason !== 'read-failure'));
});

test('CLI exits on SIGTERM during an active request', async () => {
  const server = createServer((req, res) => {
    req.on('data', () => {});
    req.on('end', () => {
      setTimeout(() => {
        const nowSec = Math.floor(Date.now() / 1000);
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          result: {
            number: '0x' + (1).toString(16),
            timestamp: '0x' + nowSec.toString(16),
            transactions: []
          }
        }));
      }, 5000);
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  const endpoint = `http://127.0.0.1:${address.port}`;

  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const entry = pkg.scripts.start.replace(/^node\s+/, '');
  const child = spawn(process.execPath, [entry, '--cadence-ms', '100', '--stale-sec', '120', '--min-txs', '0'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    env: { ...process.env, PELJESAC_SEPOLIA_RPC: endpoint },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  setTimeout(() => {
    child.kill('SIGTERM');
  }, 200);

  const result = await Promise.race([
    once(child, 'close').then(([code, signal]) => ({ code, signal })),
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error('child did not exit after SIGTERM')), 3000);
    })
  ]);

  await closeServer(server);
  assert.ok(result.code === 0 || result.signal === 'SIGTERM');
});

test('CLI reports configuration error without read-failure alert when endpoint is missing', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const entry = pkg.scripts.start.replace(/^node\s+/, '');
  const env = { ...process.env };
  delete env.PELJESAC_SEPOLIA_RPC;
  const child = spawn(process.execPath, [entry, '--check-once'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    env,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (d) => {
    stdout += d;
  });
  child.stderr.on('data', (d) => {
    stderr += d;
  });
  const [code] = await once(child, 'close');
  assert.notEqual(code, 0);
  assert.ok(!stdout.includes('\"reason\":\"read-failure\"'));
  assert.match(stderr, /PELJESAC_SEPOLIA_RPC/);
});

test('CLI sample-headers mode works without RPC endpoint env var', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const entry = pkg.scripts.start.replace(/^node\s+/, '');
  const env = { ...process.env };
  delete env.PELJESAC_SEPOLIA_RPC;
  const child = spawn(process.execPath, [entry, '--check-once', '--sample-headers'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    env,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (d) => {
    stdout += d;
  });
  child.stderr.on('data', (d) => {
    stderr += d;
  });
  const [code] = await once(child, 'close');
  assert.equal(code, 0, stderr);
  const lines = stdout.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line));
  assert.equal(lines[0].type, 'reading');
  assert.ok(lines.every((line) => line.reason !== 'read-failure'));
});

test('CLI does not emit read-failure alert when RPC returns malformed block (no failed read)', async () => {
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { bad: true } }));
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  const endpoint = `http://127.0.0.1:${address.port}`;

  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const entry = pkg.scripts.start.replace(/^node\s+/, '');
  const child = spawn(process.execPath, [entry, '--check-once'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    env: { ...process.env, PELJESAC_SEPOLIA_RPC: endpoint },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (d) => {
    stdout += d;
  });
  child.stderr.on('data', (d) => {
    stderr += d;
  });

  const [code] = await once(child, 'close');
  await closeServer(server);

  assert.ok(!stdout.includes('\"reason\":\"read-failure\"'));
  assert.match(stderr, /error/i);
});
