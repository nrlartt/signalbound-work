import test from 'node:test';
import assert from 'node:assert/strict';
import { computeMinOut } from '../src/minOut.mjs';

test('valid zero slippage returns deduction 0 and minOut equal to expectedOut', () => {
  const result = computeMinOut(100, 0);
  assert.deepEqual(result, { expectedOut: 100, slippageBps: 0, deduction: 0, minOut: 100 });
});

test('valid maximum slippage of 5000 basis points returns deduction equal to half of expectedOut using integer floor rounding', () => {
  const result = computeMinOut(101, 5000);
  assert.equal(result.deduction, 50);
  assert.equal(result.minOut, 51);
});

test('expectedOut 1 and slippageBps 1 returns deduction 0', () => {
  const result = computeMinOut(1, 1);
  assert.equal(result.deduction, 0);
  assert.equal(result.minOut, 1);
});

test('expectedOut 3 and slippageBps 3333 returns the floored deduction', () => {
  const result = computeMinOut(3, 3333);
  assert.equal(result.deduction, 0);
  assert.equal(result.minOut, 3);
});

test('negative expectedOut is rejected', () => {
  assert.throws(() => computeMinOut(-1, 0), { message: 'invalid expectedOut' });
});

test('non-integer expectedOut is rejected', () => {
  assert.throws(() => computeMinOut(1.5, 0), { message: 'invalid expectedOut' });
});

test('negative slippageBps is rejected', () => {
  assert.throws(() => computeMinOut(1, -1), { message: 'invalid slippageBps' });
});

test('slippageBps greater than 5000 is rejected', () => {
  assert.throws(() => computeMinOut(1, 5001), { message: 'invalid slippageBps' });
});

test('non-integer slippageBps is rejected', () => {
  assert.throws(() => computeMinOut(1, 1.5), { message: 'invalid slippageBps' });
});

test('deterministic for identical valid inputs', () => {
  assert.deepEqual(computeMinOut(7, 250), computeMinOut(7, 250));
});
