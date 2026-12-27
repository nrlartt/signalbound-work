import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  weiToGwei,
  finalityLag,
  baseFeeGwei,
  shouldAlert,
  normalizeHeader,
  parseCliArgs,
  fetchHeaders,
  readOnce
} from '../src/monitor.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const entry = join(root, 'src', 'monitor.mjs');

function hex(value) {
  return '0x' + value.toString(16);
}

function rpcResponse(id, result) {
  return JSON.stringify({ jsonrpc: '2.0', id, result });
}

test('decision helpers compute lag, gwei, and alerts', () => {
  assert.equal(weiToGwei(2000000000n), 2);
  assert.equal(finalityLag(100, 90), 10);
  assert.equal(baseFeeGwei({ baseFeePerGas: '0x3b9aca00' }), 1);
  assert.deepEqual(shouldAlert({ baseFee: 2, maxBaseFeeGwei: 1, lag: 5, maxLagBlocks: 3 }), [
    { type: 'base_fee', value: 2, threshold: 1 },
    { type: 'finality_lag', value: 5, threshold: 3 }
  ]);
  assert.deepEqual(normalizeHeader({ number: hex(10), baseFeePerGas: hex(1000000000) }), {
    number: 10,
    baseFeePerGas: 1000000000
  });
});

test('fetchHeaders reads latest and finalized blocks from loopback RPC', async () => {
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      const request = JSON.parse(body);
      const result = request.params[0] === 'latest'
        ? { number: hex(100), baseFeePerGas: hex(2000000000) }
        : { number: hex(90), baseFeePerGas: hex(1000000000) };
      res.setHeader('content-type', 'application/json');
      res.end(rpcResponse(request.id, result));
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}`;
  const headers = await fetchHeaders(url, 1000);
  assert.equal(headers.latest.number, hex(100));
  assert.equal(headers.finalized.number, hex(90));
  server.close();
  await once(server, 'close');
});

test('CLI mock mode emits a reading', async () => {
  const mock = JSON.stringify({
    latest: { number: hex(50), baseFeePerGas: hex(1000000000) },
    finalized: { number: hex(45), baseFeePerGas: hex(1000000000) }
  });
  const child = spawn(process.execPath, [entry, '--check-once', '--mock-headers', mock], {
    env: { ...process.env, ATACAMA_SEPOLIA_RPC: '' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stdout = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  const [code] = await once(child, 'exit');
  assert.equal(code, 0);
  const line = JSON.parse(stdout.trim());
  assert.equal(line.type, 'reading');
  assert.equal(line.finalityLagBlocks, 5);
});

test('CLI fails with configuration error when no endpoint or mock is provided', async () => {
  const child = spawn(process.execPath, [entry, '--check-once'], {
    env: { ...process.env, ATACAMA_SEPOLIA_RPC: '' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stderr = '';
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const [code] = await once(child, 'exit');
  assert.notEqual(code, 0);
  assert.match(stderr, /ATACAMA_SEPOLIA_RPC is required/);
});

test('CLI alarms on read failure only at configured consecutive bad read count', async () => {
  const server = createServer((req, res) => {
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json');
    res.end('{}');
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}`;
  const child = spawn(process.execPath, [entry, '--check-once'], {
    env: { ...process.env, ATACAMA_SEPOLIA_RPC: url, ATACAMA_CONSECUTIVE_BAD_READS_TO_ALARM: '1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stdout = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  const [code] = await once(child, 'exit');
  assert.equal(code, 0);
  const lines = stdout.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line));
  const alarm = lines.find((line) => line.type === 'alert' && line.reason === 'read_failure');
  assert.ok(alarm, 'expected read_failure alert');
  assert.equal(alarm.consecutiveBadReads, 1);
  server.close();
  await once(server, 'close');
});

test('CLI exits within bound during an active request and pending interval', async () => {
  const server = createServer((req, res) => {
    setTimeout(() => {
      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', () => {
        const request = JSON.parse(body);
        res.setHeader('content-type', 'application/json');
        res.end(rpcResponse(request.id, { number: hex(1), baseFeePerGas: hex(1) }));
      });
    }, 5000);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}`;
  const child = spawn(process.execPath, [entry, '--interval-ms', '100000'], {
    env: { ...process.env, ATACAMA_SEPOLIA_RPC: url },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const started = Date.now();
  setTimeout(() => child.kill('SIGTERM'), 100);
  const [code] = await once(child, 'exit');
  const elapsed = Date.now() - started;
  assert.ok(elapsed < 2000, `shutdown took ${elapsed}ms`);
  assert.notEqual(code, null);
  server.close();
  await once(server, 'close');
});
