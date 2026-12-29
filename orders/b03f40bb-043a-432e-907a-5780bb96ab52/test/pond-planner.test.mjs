import test from 'node:test';
import assert from 'node:assert/strict';
import planPondTransfers from '../src/pond-planner.mjs';

const ponds = [
  { name: 'A', stage: 2, capacityLiters: 10, currentLiters: 4, evapFraction: 0.1, draining: false },
  { name: 'B', stage: 1, capacityLiters: 5, currentLiters: 5, evapFraction: 0.2, draining: false },
  { name: 'C', stage: 3, capacityLiters: 8, currentLiters: 0, evapFraction: 0, draining: true }
];

test('processing does not mutate the original pond array order', () => {
  const originalOrder = ponds.map((pond) => pond.name);
  planPondTransfers(6, ponds);
  assert.deepEqual(ponds.map((pond) => pond.name), originalOrder);
});

test('ponds are processed by ascending stage', () => {
  const result = planPondTransfers(6, ponds);
  assert.deepEqual(result.steps.map((step) => step.pondName), ['B', 'A']);
});

test('draining ponds are skipped', () => {
  const result = planPondTransfers(6, ponds);
  assert.equal(result.steps.some((step) => step.pondName === 'C'), false);
});

test('free volume uses capacity minus current volume', () => {
  const result = planPondTransfers(6, [
    { name: 'P', stage: 1, capacityLiters: 10, currentLiters: 3, evapFraction: 0, draining: false }
  ]);
  assert.equal(result.steps[0].movedLiters, 6);
});

test('free volume is never negative', () => {
  const result = planPondTransfers(6, [
    { name: 'P', stage: 1, capacityLiters: 5, currentLiters: 8, evapFraction: 0, draining: false }
  ]);
  assert.equal(result.steps[0].movedLiters, 0);
});

test('negative brineLiters is rejected', () => {
  assert.throws(() => planPondTransfers(-1, ponds), TypeError);
});

test('evapFraction below 0 or equal to 1 is rejected', () => {
  assert.throws(() => planPondTransfers(1, [{ name: 'P', stage: 1, capacityLiters: 5, currentLiters: 0, evapFraction: -0.1, draining: false }]), TypeError);
  assert.throws(() => planPondTransfers(1, [{ name: 'P', stage: 1, capacityLiters: 5, currentLiters: 0, evapFraction: 1, draining: false }]), TypeError);
});

test('afterEvapLiters equals moved liters times one minus evapFraction', () => {
  const result = planPondTransfers(4, [
    { name: 'P', stage: 1, capacityLiters: 10, currentLiters: 0, evapFraction: 0.25, draining: false }
  ]);
  assert.equal(result.steps[0].afterEvapLiters, 3);
});

test('remaining brine decreases by moved liters', () => {
  const result = planPondTransfers(6, [
    { name: 'P', stage: 1, capacityLiters: 4, currentLiters: 0, evapFraction: 0.5, draining: false }
  ]);
  // moved is 4 (limited by free volume), so remaining brine must decrease by 4, not by after-evaporation (2)
  assert.equal(result.leftoverLiters, 2);
});

test('leftoverLiters is correct after all ponds are processed', () => {
  const result = planPondTransfers(7, ponds);
  // B has 0 free volume, A can take 6, C is draining: 7 - 0 - 6 = 1
  assert.equal(result.leftoverLiters, 1);
});

test('empty pond list returns no steps and unchanged brine volume', () => {
  const result = planPondTransfers(7, []);
  assert.deepEqual(result.steps, []);
  assert.equal(result.leftoverLiters, 7);
});
