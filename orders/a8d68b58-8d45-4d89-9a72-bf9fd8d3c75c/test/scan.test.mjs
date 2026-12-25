import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { encodeEventTopics, encodeAbiParameters, parseAbiItem } from 'viem';
import { runScan } from '../src/index.mjs';

const event = parseAbiItem(
  'event ModifyLiquidity(bytes32 indexed id, address indexed sender, int24 tickLower, int24 tickUpper, int256 liquidityDelta, bytes32 salt)'
);

function makeValidLog() {
  const id = '0x' + '11'.repeat(32);
  const sender = '0x' + '22'.repeat(20);
  const topics = encodeEventTopics({ abi: [event], args: { id, sender } });
  const data = encodeAbiParameters(
    [{ type: 'int24' }, { type: 'int24' }, { type: 'int256' }, { type: 'bytes32' }],
    [-100, 100, 5000n, '0x' + '33'.repeat(32)]
  );
  return {
    blockNumber: 1n,
    transactionHash: '0x' + 'aa'.repeat(32),
    logIndex: 0,
    data,
    topics
  };
}

function makeClient(logsByRange) {
  const requested = [];
  return {
    requested,
    async getLogs({ fromBlock, toBlock }) {
      const key = fromBlock.toString() + '-' + toBlock.toString();
      requested.push(key);
      const value = logsByRange[key];
      if (value === 'FAIL') throw new Error('rpc fail');
      if (value === 'TOO_LARGE') throw new Error('query too large');
      return value || [];
    }
  };
}

test('empty range yields no logs', async () => {
  const client = makeClient({});
  const out = [];
  await runScan({ client, fromBlock: 1n, toBlock: 5n, onLog: (r) => out.push(r), retry: 1, delay: 0 });
  assert.equal(out.length, 0);
  assert.deepEqual(client.requested, ['1-5']);
});

test('duplicate logs can be deduped by key', async () => {
  const log = makeValidLog();
  const client = makeClient({ '1-5': [log, { ...log }] });
  const out = [];
  const seen = new Set();
  await runScan({
    client,
    fromBlock: 1n,
    toBlock: 5n,
    onLog: (r) => {
      const key = r.txHash + ':' + r.logIndex;
      if (seen.has(key)) return;
      seen.add(key);
      out.push(r);
    },
    retry: 1,
    delay: 0
  });
  assert.equal(out.length, 1);
});

test('rpc failure throws after retries', async () => {
  let calls = 0;
  const client = {
    async getLogs() {
      calls++;
      throw new Error('rpc fail');
    }
  };
  await assert.rejects(() => runScan({ client, fromBlock: 1n, toBlock: 5n, onLog: () => {}, retry: 2, delay: 0 }));
  assert.equal(calls, 2);
});

test('transient RPC retries use increasing positive backoff by default (F1)', async () => {
  let calls = 0;
  const client = {
    async getLogs() {
      calls++;
      if (calls < 3) throw new Error('transient rpc fail');
      return [];
    }
  };
  const sleeps = [];
  await runScan({
    client,
    fromBlock: 1n,
    toBlock: 1n,
    onLog: () => {},
    retry: 3,
    sleep: (ms) => {
      sleeps.push(ms);
    }
  });
  assert.equal(calls, 3);
  assert.deepEqual(sleeps, [250, 500]);
});

test('window halving on too large', async () => {
  const client = makeClient({ '1-5': 'TOO_LARGE', '1-2': [], '3-5': [] });
  const out = [];
  await runScan({ client, fromBlock: 1n, toBlock: 5n, onLog: (r) => out.push(r), retry: 2, delay: 0 });
  assert.equal(out.length, 0);
  assert.deepEqual(client.requested, ['1-5', '1-2', '3-5']);
});

test('window halving stops at one block', async () => {
  const client = makeClient({ '1-1': 'TOO_LARGE' });
  await assert.rejects(() => runScan({ client, fromBlock: 1n, toBlock: 1n, onLog: () => {}, retry: 1, delay: 0 }));
});

test('partial failure preserves earlier decoded records and throws', async () => {
  const log = makeValidLog();
  const client = {
    async getLogs({ fromBlock, toBlock }) {
      const key = fromBlock.toString() + '-' + toBlock.toString();
      if (key === '1-2000') return [log];
      if (key === '2001-4000') throw new Error('rpc fail');
      return [];
    }
  };
  const out = [];
  await assert.rejects(() =>
    runScan({ client, fromBlock: 1n, toBlock: 4000n, onLog: (r) => out.push(r), retry: 1, delay: 0 })
  );
  assert.equal(out.length, 1);
  assert.equal(out[0].txHash, log.transactionHash);
});

test('restart resumes from cursor without duplicate or skipped range', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'liq-'));
  assert.ok(dir);
  const firstRanges = [];
  const firstClient = {
    async getLogs({ fromBlock, toBlock }) {
      const key = fromBlock.toString() + '-' + toBlock.toString();
      firstRanges.push(key);
      return [];
    }
  };
  const cursor = await runScan({ client: firstClient, fromBlock: 1n, toBlock: 2n, onLog: () => {}, retry: 1, delay: 0 });
  assert.equal(cursor, 3n);
  const resumedRanges = [];
  const resumedClient = {
    async getLogs({ fromBlock, toBlock }) {
      const key = fromBlock.toString() + '-' + toBlock.toString();
      resumedRanges.push(key);
      return [];
    }
  };
  await runScan({ client: resumedClient, fromBlock: cursor, toBlock: 5n, onLog: () => {}, retry: 1, delay: 0 });
  assert.deepEqual(resumedRanges, ['3-5']);
  assert.ok(firstRanges.includes('1-2'));
});
