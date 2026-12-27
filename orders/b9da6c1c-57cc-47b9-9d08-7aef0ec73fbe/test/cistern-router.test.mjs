import test from 'node:test';
import assert from 'node:assert/strict';
import { routeCisterns } from '../src/cistern-router.mjs';

test('higher priority terrace receives available inflow first', () => {
  const terraces = [
    { id: 'low', priority: 1, capacityLiters: 10, currentLevelLiters: 0, lossRate: 0 },
    { id: 'high', priority: 2, capacityLiters: 10, currentLevelLiters: 0, lossRate: 0 }
  ];
  const result = routeCisterns(10, terraces);
  assert.equal(result.results[0].id, 'high');
  assert.equal(result.results[0].delivered, 10);
  assert.equal(result.results[1].delivered, 0);
});

test('original terrace input order remains unchanged after routing', () => {
  const terraces = [
    { id: 'a', priority: 1, capacityLiters: 10, currentLevelLiters: 0, lossRate: 0 },
    { id: 'b', priority: 2, capacityLiters: 10, currentLevelLiters: 0, lossRate: 0 }
  ];
  routeCisterns(5, terraces);
  assert.deepEqual(terraces.map((t) => t.id), ['a', 'b']);
});

test('terrace with current level uses only free headroom', () => {
  const result = routeCisterns(10, [
    { id: 't', priority: 1, capacityLiters: 10, currentLevelLiters: 4, lossRate: 0 }
  ]);
  assert.equal(result.results[0].delivered, 6);
  assert.equal(result.unallocated, 4);
});

test('zero loss rate stores the full gross draw up to headroom', () => {
  const result = routeCisterns(5, [
    { id: 't', priority: 1, capacityLiters: 10, currentLevelLiters: 0, lossRate: 0 }
  ]);
  assert.equal(result.results[0].delivered, 5);
});

test('positive loss rate draws more gross inflow than net stored amount', () => {
  const result = routeCisterns(10, [
    { id: 't', priority: 1, capacityLiters: 10, currentLevelLiters: 0, lossRate: 0.5 }
  ]);
  assert.equal(result.results[0].delivered, 5);
  assert.equal(result.unallocated, 0);
});

test('negative inflow is rejected', () => {
  assert.throws(() => routeCisterns(-1, []), Error);
});

test('negative capacity is rejected', () => {
  assert.throws(() => routeCisterns(1, [{ id: 't', priority: 1, capacityLiters: -1, currentLevelLiters: 0, lossRate: 0 }]), Error);
});

test('negative current level is rejected', () => {
  assert.throws(() => routeCisterns(1, [{ id: 't', priority: 1, capacityLiters: 10, currentLevelLiters: -1, lossRate: 0 }]), Error);
});

test('loss rate below zero is rejected', () => {
  assert.throws(() => routeCisterns(1, [{ id: 't', priority: 1, capacityLiters: 10, currentLevelLiters: 0, lossRate: -0.1 }]), Error);
});

test('loss rate of one is rejected', () => {
  assert.throws(() => routeCisterns(1, [{ id: 't', priority: 1, capacityLiters: 10, currentLevelLiters: 0, lossRate: 1 }]), Error);
});

test('loss rate above one is rejected', () => {
  assert.throws(() => routeCisterns(1, [{ id: 't', priority: 1, capacityLiters: 10, currentLevelLiters: 0, lossRate: 1.1 }]), Error);
});

test('unallocated equals leftover gross inflow when headroom is insufficient', () => {
  const result = routeCisterns(100, [
    { id: 't', priority: 1, capacityLiters: 10, currentLevelLiters: 0, lossRate: 0 }
  ]);
  assert.equal(result.unallocated, 90);
});

test('zero inflow gives zero delivery and zero unallocated', () => {
  const result = routeCisterns(0, [
    { id: 'a', priority: 1, capacityLiters: 10, currentLevelLiters: 0, lossRate: 0 },
    { id: 'b', priority: 2, capacityLiters: 10, currentLevelLiters: 0, lossRate: 0 }
  ]);
  assert.equal(result.results[0].delivered, 0);
  assert.equal(result.results[1].delivered, 0);
  assert.equal(result.unallocated, 0);
});

test('terraces with zero free headroom receive zero net delivery', () => {
  const result = routeCisterns(10, [
    { id: 't', priority: 1, capacityLiters: 10, currentLevelLiters: 10, lossRate: 0 }
  ]);
  assert.equal(result.results[0].delivered, 0);
});

test('equal-priority terraces preserve input order', () => {
  const terraces = [
    { id: 'first', priority: 1, capacityLiters: 5, currentLevelLiters: 0, lossRate: 0 },
    { id: 'second', priority: 1, capacityLiters: 5, currentLevelLiters: 0, lossRate: 0 }
  ];
  const result = routeCisterns(5, terraces);
  assert.equal(result.results[0].id, 'first');
  assert.equal(result.results[0].delivered, 5);
  assert.equal(result.results[1].delivered, 0);
});
