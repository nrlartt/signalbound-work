import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createMonitor, readConfig, readHead, evaluate } from '../src/monitor.mjs';

const hex = value => '0x' + value.toString(16);
const block = time => ({ number: hex(123), timestamp: hex(time), baseFeePerGas: hex(1000) });
const reply = result => JSON.stringify({ jsonrpc: '2.0', id: 1, result });
const config = readConfig({ RPC_URL: 'https://example.invalid' });
const now = () => 100000;
const mock = (age, ms, fetcher = async () => new Response(reply(block(100 - age)))) => {
  let time = 0;
  return createMonitor(config, { fetcher, now, clock: () => time += ms });
};

test('requires RPC_URL and validates overrides', () => {
  assert.throws(() => readConfig({}), /RPC_URL/);
  assert.throws(() => readConfig({ RPC_URL: config.endpoint, POLL_INTERVAL_MS: '0' }), /POLL_INTERVAL_MS/);
  assert.equal(config.pollIntervalMs, 15000);
  const custom = readConfig({ RPC_URL: config.endpoint, MAX_BLOCK_AGE_SEC: '2', MAX_RPC_LATENCY_MS: '5' });
  assert.equal(evaluate(block(97), now(), 1, custom).status, 'stalled');
  assert.equal(evaluate(block(99), now(), 6, custom).status, 'degraded');
});

test('healthy boundaries, slow response and stale precedence', async () => {
  assert.deepEqual(await mock(60, 2500)(), { status: 'ok', latestBlock: 123, blockAgeSec: 60,
    rpcLatencyMs: 2500, checkedAt: new Date(now()).toISOString(), consecutiveErrors: 0 });
  assert.equal((await mock(2, 2501)()).status, 'degraded');
  assert.equal((await mock(61, 2600)()).status, 'stalled');
});

test('two failed reads followed by successful recovery', async () => {
  let calls = 0;
  const tick = mock(0, 5, async () => {
    if (++calls === 1) throw new TypeError('fetch failed');
    if (calls === 2) return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, error: { code: -32000 } }));
    return new Response(reply(block(99)));
  });
  for (const count of [1, 2]) {
    const s = await tick();
    assert.equal(s.status, 'degraded');
    assert.equal(s.consecutiveErrors, count);
    assert.equal(s.latestBlock, null);
  }
  const recovered = await tick();
  assert.equal(recovered.status, 'ok');
  assert.equal(recovered.consecutiveErrors, 0);
  assert.equal(calls, 3);
});

async function fixture(t, handler) {
  const server = createServer(handler);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  return 'http://127.0.0.1:' + server.address().port + '/secret-path';
}

test('deadline covers incomplete body', { timeout: 5000 }, async t => {
  let started = false;
  const endpoint = await fixture(t, (req, res) => {
    started = true;
    res.write('{');
  });
  await assert.rejects(readHead({ endpoint, timeoutMs: 500 }), e => ['TimeoutError', 'AbortError'].includes(e.name));
  assert.ok(started);
});

const entry = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts.start;
for (const active of [false, true]) {
  test('CLI stops during ' + (active ? 'request' : 'interval'), { timeout: 8000 }, async t => {
    let requests = 0;
    const pending = Promise.withResolvers();
    const endpoint = await fixture(t, (req, res) => {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        assert.equal(req.method, 'POST');
        assert.deepEqual(JSON.parse(body), { jsonrpc: '2.0', id: 1, method: 'eth_getBlockByNumber', params: ['latest', false] });
        if (++requests === 1) res.end(reply(block(Math.floor(Date.now() / 1000))));
        else {
          res.write('{');
          pending.resolve();
        }
      });
    });
    assert.equal(entry, 'node src/monitor.mjs');
    const child = spawn(process.execPath, [entry.split(' ')[1]], {
      cwd: new URL('../', import.meta.url),
      env: { ...process.env, RPC_URL: endpoint, POLL_INTERVAL_MS: active ? '50' : '60000',
        MAX_RPC_LATENCY_MS: '10000', MAX_BLOCK_AGE_SEC: '60', RPC_TIMEOUT_MS: '60000' }
    });
    t.after(() => { if (child.exitCode === null && !child.signalCode) child.kill('SIGKILL'); });
    const exit = once(child, 'exit');
    let out = '', err = '';
    const first = Promise.withResolvers();
    child.stderr.on('data', chunk => err += chunk);
    child.stdout.on('data', chunk => {
      out += chunk;
      if (out.includes('\n')) first.resolve();
    });
    await first.promise;
    assert.equal(JSON.parse(out).status, 'ok');
    assert.equal(JSON.parse(out).latestBlock, 123);
    if (active) await pending.promise;
    assert.equal(requests, active ? 2 : 1);
    const start = Date.now();
    child.kill('SIGTERM');
    const [code, signal] = await exit;
    assert.ok(Date.now() - start < 2000);
    if (process.platform === 'win32') assert.equal(signal, 'SIGTERM');
    else assert.equal(code, 0);
    assert.equal(err, '');
    assert.doesNotMatch(out, /secret-path|127\.0\.0\.1/);
  });
}
