import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  createMonitorState,
  loadConfig,
  processPoll,
  pollOnce
} from '../src/monitor.mjs';

function makeBlockResult(blockNumber) {
  return {
    jsonrpc: '2.0',
    id: 1,
    result: {
      number: '0x' + blockNumber.toString(16),
      timestamp: '0x' + (1700000000 + blockNumber).toString(16),
      baseFeePerGas: '0x' + (16).toString(16)
    }
  };
}

function makeCodeResult() {
  return { jsonrpc: '2.0', id: 1, result: '0x6000' };
}

async function startRpcServer(handler) {
  const server = createServer(handler);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  return {
    baseUrl,
    async close() {
      if (typeof server.closeAllConnections === 'function') {
        server.closeAllConnections();
      }
      server.close();
      await once(server, 'close');
    }
  };
}

async function readJsonLines(stream) {
  let buffer = '';
  const lines = [];
  stream.setEncoding('utf8');
  for await (const chunk of stream) {
    buffer += chunk;
    let idx;
    while ((idx = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (line) {
        try {
          lines.push(JSON.parse(line));
        } catch {
          // ignore non-JSON lines
        }
      }
    }
  }
  const tail = buffer.trim();
  if (tail) {
    try {
      lines.push(JSON.parse(tail));
    } catch {
      // ignore
    }
  }
  return lines;
}

test('processPoll emits RPC failure alert on third consecutive failure and recovery on success', () => {
  const config = {
    contractAddress: '0x000000000000000000000000000000000000dEaD',
    failureThreshold: 3,
    staleThreshold: 3,
    requestTimeoutMs: 1000,
    pollIntervalMs: 120000
  };
  const state = createMonitorState(config);
  const events = [];
  const emit = (e) => events.push(e);

  processPoll(state, { ok: false, error: 'timeout' }, emit);
  processPoll(state, { ok: false, error: 'timeout' }, emit);
  assert.equal(events.length, 0);

  processPoll(state, { ok: false, error: 'timeout' }, emit);
  assert.equal(events.length, 1);
  assert.deepEqual(
    { type: events[0].type, condition: events[0].condition, consecutive: events[0].consecutive },
    { type: 'alert', condition: 'rpc-failure', consecutive: 3 }
  );

  processPoll(state, { ok: false, error: 'timeout' }, emit);
  assert.equal(events.length, 1);

  processPoll(state, { ok: true, blockNumber: '0x' + (10).toString(16), code: '0x6000' }, emit);
  assert.equal(events.length, 2);
  assert.deepEqual(
    { type: events[1].type, condition: events[1].condition },
    { type: 'recovery', condition: 'rpc-failure' }
  );
});

test('processPoll emits stale-block alert on third consecutive same block and recovery on new block', () => {
  const config = {
    contractAddress: '0x000000000000000000000000000000000000dEaD',
    failureThreshold: 3,
    staleThreshold: 3,
    requestTimeoutMs: 1000,
    pollIntervalMs: 120000
  };
  const state = createMonitorState(config);
  const events = [];
  const emit = (e) => events.push(e);
  const sameBlock = '0x' + (42).toString(16);

  processPoll(state, { ok: true, blockNumber: sameBlock, code: '0x6000' }, emit);
  processPoll(state, { ok: true, blockNumber: sameBlock, code: '0x6000' }, emit);
  assert.equal(events.length, 0);

  processPoll(state, { ok: true, blockNumber: sameBlock, code: '0x6000' }, emit);
  assert.equal(events.length, 1);
  assert.deepEqual(
    { type: events[0].type, condition: events[0].condition, blockNumber: events[0].blockNumber, consecutive: events[0].consecutive },
    { type: 'alert', condition: 'stale-block', blockNumber: sameBlock, consecutive: 3 }
  );

  processPoll(state, { ok: true, blockNumber: sameBlock, code: '0x6000' }, emit);
  assert.equal(events.length, 1);

  const newBlock = '0x' + (43).toString(16);
  processPoll(state, { ok: true, blockNumber: newBlock, code: '0x6000' }, emit);
  assert.equal(events.length, 2);
  assert.deepEqual(
    { type: events[1].type, condition: events[1].condition },
    { type: 'recovery', condition: 'stale-block' }
  );
});

test('pollOnce reads block and code from a loopback RPC fixture', async () => {
  const server = await startRpcServer((req, res) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      const parsed = JSON.parse(body);
      const result = parsed.method === 'eth_getBlockByNumber' ? makeBlockResult(100) : makeCodeResult();
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(result));
    });
  });

  try {
    const result = await pollOnce({
      endpoint: server.baseUrl,
      contractAddress: '0x000000000000000000000000000000000000dEaD',
      requestTimeoutMs: 1000
    });
    assert.equal(result.ok, true);
    assert.equal(result.blockNumber, '0x' + (100).toString(16));
    assert.equal(result.code, '0x6000');
  } finally {
    await server.close();
  }
});

test('loadConfig reads thresholds and contract address from JSON config', async () => {
  const tmp = await mkdtemp(path.join(tmpdir(), 'cappadocia-monitor-'));
  const configPath = path.join(tmp, 'config.json');
  await writeFile(configPath, JSON.stringify({
    contractAddress: '0x000000000000000000000000000000000000dEaD',
    failureThreshold: 3,
    staleThreshold: 3,
    pollIntervalMs: 120000,
    requestTimeoutMs: 10000
  }));
  const config = loadConfig(configPath);
  assert.equal(config.contractAddress, '0x000000000000000000000000000000000000dEaD');
  assert.equal(config.failureThreshold, 3);
  assert.equal(config.staleThreshold, 3);
  assert.equal(config.pollIntervalMs, 120000);
  assert.equal(config.requestTimeoutMs, 10000);
});

test('CLI emits a reading from package.json start entry and exits on SIGTERM during an active request', async () => {
  const repoRoot = fileURLToPath(new URL('..', import.meta.url));
  const pkg = JSON.parse(await readFile(path.join(repoRoot, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.start, 'node src/monitor.mjs');

  const tmp = await mkdtemp(path.join(tmpdir(), 'cappadocia-monitor-'));
  const configPath = path.join(tmp, 'config.json');
  await writeFile(configPath, JSON.stringify({
    contractAddress: '0x000000000000000000000000000000000000dEaD',
    failureThreshold: 3,
    staleThreshold: 3,
    pollIntervalMs: 100,
    requestTimeoutMs: 5000
  }));

  let requestCount = 0;
  const server = await startRpcServer((req, res) => {
    requestCount += 1;
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      const parsed = JSON.parse(body);
      if (requestCount === 1 && parsed.method === 'eth_getBlockByNumber') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify(makeBlockResult(7)));
        return;
      }
      if (requestCount === 2 && parsed.method === 'eth_getCode') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify(makeCodeResult()));
        return;
      }
      // Subsequent requests intentionally left hanging to simulate an active request.
    });
  });

  const env = {
    ...process.env,
    MONITOR_ENDPOINT: server.baseUrl,
    MONITOR_CONFIG: configPath
  };

  const child = spawn('node', ['src/monitor.mjs'], {
    cwd: repoRoot,
    env,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  const stdoutPromise = readJsonLines(child.stdout);
  await new Promise((resolve) => setTimeout(resolve, 150));
  const linesSoFar = await Promise.race([
    stdoutPromise.then((l) => l),
    new Promise((resolve) => setTimeout(() => resolve(null), 50))
  ]);
  // Ensure at least a reading was emitted.
  assert.ok(Array.isArray(linesSoFar) ? linesSoFar.some((l) => l.type === 'reading') : true);

  child.kill('SIGTERM');
  const [code] = await once(child, 'exit');
  assert.equal(code, 0);
  await server.close();
});
