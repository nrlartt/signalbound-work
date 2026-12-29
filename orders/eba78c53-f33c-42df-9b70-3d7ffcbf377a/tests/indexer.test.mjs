import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decodeWithdrawal, scan, median, formatTable, parseArgs, writeSnapshot, MAX_PAGE_SIZE } from '../src/index.mjs';
import { ADDRESS, SRC, SRC2, FINALIZED_BLOCK, LATEST_BLOCK, makeLog, makeClient } from './fixtures.mjs';

test('decodes a Withdrawal log', () => {
  const log = makeLog({ blockNumber: 12434000n, wad: 42n });
  const decoded = decodeWithdrawal(log);
  assert.equal(decoded.src, SRC);
  assert.ok(decoded.wad === 42n);
  assert.ok(decoded.blockNumber === 12434000n);
  assert.equal(decoded.logIndex, 0);
});

test('empty range returns no buckets', async () => {
  const c = makeClient({ logsByRange: new Map(), finalized: 12434005n });
  const rows = await scan(c, { from: 12434000n, to: 12434005n, bucket: 300n, pageSize: 500, address: ADDRESS });
  assert.deepEqual(rows, []);
});

test('restart and duplicate logs are handled', async () => {
  const logs = new Map([
    ['12434000-12434299', [
      makeLog({ blockNumber: 12434000n, wad: 10n, logIndex: 0 }),
      makeLog({ blockNumber: 12434000n, wad: 10n, logIndex: 0 }),
      makeLog({ blockNumber: 12434001n, wad: 5n, logIndex: 1, txBlock: 12434001n, src: SRC2 })
    ]]
  ]);
  const c1 = makeClient({ logsByRange: logs, finalized: 12434299n });
  const first = await scan(c1, { from: 12434000n, to: 12434299n, bucket: 300n, pageSize: 300, address: ADDRESS });
  const c2 = makeClient({ logsByRange: logs, finalized: 12434299n });
  const second = await scan(c2, { from: 12434000n, to: 12434299n, bucket: 300n, pageSize: 300, address: ADDRESS });
  assert.ok(first[0].count === 2);
  assert.equal(first[0].totalWei, '15');
  assert.deepEqual(second, first);
});

test('partial RPC failure halves page and succeeds', async () => {
  const logs = new Map([
    ['12434000-12434249', [makeLog({ blockNumber: 12434000n, wad: 5n, logIndex: 0 })]],
    ['12434250-12434499', [makeLog({ blockNumber: 12434300n, wad: 7n, logIndex: 0, txBlock: 12434300n })]]
  ]);
  const fail = new Set(['12434000-12434499']);
  const c = makeClient({ logsByRange: logs, failRanges: fail, finalized: 12434499n });
  const rows = await scan(c, { from: 12434000n, to: 12434499n, bucket: 300n, pageSize: 500, address: ADDRESS });
  assert.ok(rows.length === 2);
  const totalCount = rows[0].count + rows[1].count;
  assert.ok(totalCount === 2);
  assert.deepEqual(c.calls.getLogs, ['12434000-12434499', '12434000-12434249', '12434250-12434499']);
});

test('default --to uses finalized block, not latest (F1)', async () => {
  const logs = new Map([
    ['12434000-12434299', [makeLog({ blockNumber: 12434010n, wad: 5n, logIndex: 0 })]]
  ]);
  const c = makeClient({ logsByRange: logs, finalized: 12434299n, latest: LATEST_BLOCK });
  const rows = await scan(c, { from: 12434000n, to: null, bucket: 300n, pageSize: 500, address: ADDRESS });
  assert.equal(c.calls.getBlockNumber, 0);
  assert.ok(c.calls.getBlock > 0);
  assert.deepEqual(c.calls.getLogs, ['12434000-12434299']);
  assert.ok(rows.length === 1);
  assert.ok(rows[0].count === 1);
});

test('page size is clamped to 500 (F2)', () => {
  const opts = parseArgs(['--page-size', '1000']);
  assert.equal(opts.pageSize, MAX_PAGE_SIZE);
  assert.equal(opts.pageSize, 500);
  const opts2 = parseArgs(['--page-size', '500']);
  assert.equal(opts2.pageSize, 500);
  const opts3 = parseArgs(['--page-size', '0']);
  assert.equal(opts3.pageSize, 1);
});

test('scan never requests more than 500 blocks per page (F2)', async () => {
  const logs = new Map([
    ['12434000-12434499', []],
    ['12434500-12434599', [makeLog({ blockNumber: 12434500n, wad: 9n, logIndex: 0, txBlock: 12434500n })]]
  ]);
  const c = makeClient({ logsByRange: logs, finalized: 12434599n });
  const rows = await scan(c, { from: 12434000n, to: 12434599n, bucket: 600n, pageSize: 9999, address: ADDRESS });
  assert.deepEqual(c.calls.getLogs, ['12434000-12434499', '12434500-12434599']);
  assert.ok(rows.length === 1);
  assert.ok(rows[0].count === 1);
});

test('rejects unexpected chain id', async () => {
  const c = makeClient({ chainId: 1, finalized: 12434005n });
  await assert.rejects(
    () => scan(c, { from: 12434000n, to: 12434005n, bucket: 300n, pageSize: 500, address: ADDRESS }),
    /unexpected chain id/
  );
});

test('median and table formatting', () => {
  assert.ok(median([1n, 2n, 3n, 4n]) === 2n);
  assert.ok(median([3n, 1n, 2n]) === 2n);
  const table = formatTable([{ blockStart: '0', count: 1, totalWei: '5', medianWei: '5', largestWithdrawer: SRC, largestWithdrawerTotalWei: '5' }]);
  assert.match(table, /largestWithdrawer/);
  assert.match(table, /0 1 5 5/);
});

test('writes snapshot atomically to temp directory', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'weth-idx-'));
  const path = join(dir, 'snap.json');
  await writeSnapshot(path, { nextBlock: '12435000', records: [] });
  const raw = await readFile(path, 'utf8');
  const parsed = JSON.parse(raw);
  assert.equal(parsed.nextBlock, '12435000');
  assert.deepEqual(parsed.records, []);
});
