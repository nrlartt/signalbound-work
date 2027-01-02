import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFeeTier } from '../src/computeFeeTier.mjs';

test('rejects negative amount', () => {
  assert.throws(() => computeFeeTier(-1), /invalid amount/);
});

test('rejects non-integer amount', () => {
  assert.throws(() => computeFeeTier(1.5), /invalid amount/);
});

test('zero amount', () => {
  assert.deepEqual(computeFeeTier(0), { tier: 'zero', bps: 0, fee: 0, net: 0 });
});

test('standard tier at 1', () => {
  assert.deepEqual(computeFeeTier(1), { tier: 'standard', bps: 50, fee: 1, net: 0 });
});

test('standard tier at 9999', () => {
  assert.deepEqual(computeFeeTier(9999), { tier: 'standard', bps: 50, fee: 49, net: 9950 });
});

test('pro tier at 10000', () => {
  assert.deepEqual(computeFeeTier(10000), { tier: 'pro', bps: 30, fee: 30, net: 9970 });
});

test('pro tier at 99999', () => {
  assert.deepEqual(computeFeeTier(99999), { tier: 'pro', bps: 30, fee: 299, net: 99700 });
});

test('whale tier at 100000', () => {
  assert.deepEqual(computeFeeTier(100000), { tier: 'whale', bps: 15, fee: 150, net: 99850 });
});

test('whale tier at 100001', () => {
  assert.deepEqual(computeFeeTier(100001), { tier: 'whale', bps: 15, fee: 150, net: 99851 });
});

test('very large integer keeps fee within amount', () => {
  const result = computeFeeTier(Number.MAX_SAFE_INTEGER);
  assert.ok(result.fee <= Number.MAX_SAFE_INTEGER);
  assert.ok(result.net >= 0);
  assert.equal(Number.isInteger(result.fee), true);
  assert.equal(Number.isInteger(result.net), true);
});
