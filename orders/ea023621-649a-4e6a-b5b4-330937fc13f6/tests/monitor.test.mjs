import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { evaluateBlocks, fetchLatestBlocks } from '../src/monitor.mjs';

function hex(n) {
  return '0x' + BigInt(n).toString(16);
}

function makeBlock(n, opts = {}) {
  const ts = opts.timestamp ?? (1000 + n * 12);
  const gasLimit = opts.gasLimit ?? 30000000;
  const gasUsed = opts.gasUsed ?? 15000000;
  const baseFeePerGas = opts.baseFeePerGas ?? 1000000000; // 1 gwei
  return {
    number: hex(n),
    timestamp: hex(ts),
    gasLimit: hex(gasLimit),
    gasUsed: hex(gasUsed),
    baseFeePerGas: hex(baseFeePerGas)
  };
}

function startRpcServer(handlers) {
  const requests = [];
  const server = http.createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const payload = JSON.parse(body);
    requests.push(payload);
    const result = handlers(payload);
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id: payload.id, result }));
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        requests,
        url: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((r) => server.close(r))
      });
    });
  });
}

test('F1/F2: fetchLatestBlocks fetches blockNumber then last N blocks in order', async () => {
  const latest = 105;
  const rpc = await startRpcServer((payload) => {
    if (payload.method === 'eth_blockNumber') return hex(latest);
    if (payload.method === 'eth_getBlockByNumber') {
      const num = Number(BigInt(payload.params[0]));
      return makeBlock(num);
    }
    throw new Error('unexpected method');
  });
  try {
    const blocks = await fetchLatestBlocks(rpc.url, 3);
    assert.equal(blocks.length, 3);
    assert.deepEqual(blocks.map((b) => b.number), [hex(103), hex(104), hex(105)]);
    const methods = rpc.requests.map((r) => r.method);
    assert.equal(methods[0], 'eth_blockNumber');
    const blockCalls = rpc.requests.filter((r) => r.method === 'eth_getBlockByNumber');
    assert.equal(blockCalls.length, 3);
    assert.deepEqual(blockCalls.map((r) => r.params[0]), [hex(103), hex(104), hex(105)]);
  } finally {
    await rpc.close();
  }
});

test('evaluateBlocks detects utilization streak across evaluated window', () => {
  const blocks = [];
  for (let i = 1; i <= 5; i++) {
    blocks.push(makeBlock(i, { gasUsed: 28000000, gasLimit: 30000000, timestamp: 1000 + i * 12 }));
  }
  const r = evaluateBlocks(blocks, { window: 5, baseFeeCapGwei: 35, blockTimeDelaySeconds: 26, utilizationThreshold: 0.9, utilizationStreak: 3 });
  assert.equal(r.status, 'warning');
  assert.ok(r.triggered.includes('high_utilization_streak'));
  assert.equal(r.metrics.maxUtilizationStreak >= 3, true);
});

test('CLI single replay emits reading and exits 2 on critical', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'watchdog-'));
  const replayPath = path.join(dir, 'headers.json');
  const blocks = [];
  for (let i = 1; i <= 5; i++) {
    // high utilization + high base fee => critical
    blocks.push(makeBlock(i, { gasUsed: 29000000, gasLimit: 30000000, baseFeePerGas: 50000000000n, timestamp: 1000 + i * 12 }));
  }
  writeFileSync(replayPath, JSON.stringify(blocks));

  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const entry = pkg.scripts.start.replace('node ', '');
  const child = spawn(process.execPath, [entry, '--single', '--replay-file', replayPath, '--window', '5', '--base-fee-cap-gwei', '35'], {
    cwd: new URL('..', import.meta.url),
    env: { ...process.env, SOLAR_SEPOLIA_RPC: 'http://127.0.0.1:9' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let out = '';
  let err = '';
  child.stdout.on('data', (d) => { out += d.toString(); });
  child.stderr.on('data', (d) => { err += d.toString(); });
  const code = await new Promise((resolve) => child.on('close', resolve));
  assert.equal(code, 2, `expected exit 2, got ${code}. stderr=${err} stdout=${out}`);
  const line = out.trim().split('\n').find((l) => l.trim().startsWith('{'));
  assert.ok(line, 'expected JSON output');
  const parsed = JSON.parse(line);
  assert.equal(parsed.status, 'critical');
  assert.ok(parsed.triggered.includes('base_fee_surge'));
  assert.ok(parsed.triggered.includes('high_utilization_streak'));
});
