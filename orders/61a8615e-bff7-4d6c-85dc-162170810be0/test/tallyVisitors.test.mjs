import test from 'node:test';
import assert from 'node:assert/strict';
import { tallyVisitors } from '../src/index.mjs';

test('no entries', () => {
  const r = tallyVisitors([]);
  assert.deepEqual(r.totals, {});
  assert.deepEqual(r.gates, []);
  assert.equal(r.busiest, null);
});

test('single entry', () => {
  const r = tallyVisitors([{ gate: 'A', visitors: 5 }]);
  assert.deepEqual(r.totals, { A: 5 });
  assert.deepEqual(r.gates, ['A']);
  assert.equal(r.busiest, 'A');
});

test('same gate summed', () => {
  const r = tallyVisitors([{ gate: 'A', visitors: 2 }, { gate: 'A', visitors: 3 }]);
  assert.equal(r.totals.A, 5);
});

test('multiple gates sorted', () => {
  const r = tallyVisitors([{ gate: 'B', visitors: 1 }, { gate: 'A', visitors: 2 }]);
  assert.deepEqual(r.gates, ['A', 'B']);
});

test('tie busiest alphabetical', () => {
  const r = tallyVisitors([{ gate: 'B', visitors: 5 }, { gate: 'A', visitors: 5 }]);
  assert.equal(r.busiest, 'A');
});

test('no mutation', () => {
  const input = [{ gate: 'A', visitors: 1 }];
  const copy = JSON.stringify(input);
  tallyVisitors(input);
  assert.equal(JSON.stringify(input), copy);
});

test('invalid entries throw', () => {
  assert.throws(() => tallyVisitors([{ gate: '', visitors: 1 }]));
  assert.throws(() => tallyVisitors([{ gate: 'A', visitors: -1 }]));
  assert.throws(() => tallyVisitors([{ gate: 'A', visitors: 1.5 }]));
});

test('exposes function', () => {
  assert.equal(typeof tallyVisitors, 'function');
});
