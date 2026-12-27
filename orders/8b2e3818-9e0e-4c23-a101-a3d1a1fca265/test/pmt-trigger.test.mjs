import test from 'node:test';
import assert from 'node:assert/strict';

import { classifyCoincidenceTriggers } from '../src/pmt-trigger.mjs';

test('module exports classifyCoincidenceTriggers from pmt-trigger module', () => {
  assert.equal(typeof classifyCoincidenceTriggers, 'function');
});

test('numeric ordering: pulses are classified by numeric ascending time', () => {
  const pulses = [
    { time: 10, channel: 'a', outerVeto: false },
    { time: 2, channel: 'b', outerVeto: false },
    { time: 3, channel: 'c', outerVeto: false },
  ];

  const triggers = classifyCoincidenceTriggers(pulses, 8, 3);

  assert.deepStrictEqual(triggers, [
    { startTime: 2, pulseCount: 3, vetoed: false },
  ]);
});

test('no mutation: caller-provided pulse collection is unchanged', () => {
  const pulses = [
    { time: 5, channel: 'a', outerVeto: false },
    { time: 1, channel: 'b', outerVeto: false },
  ];
  const original = structuredClone(pulses);

  classifyCoincidenceTriggers(pulses, 10, 2);

  assert.deepStrictEqual(pulses, original);
});

test('inclusive boundary: pulse exactly at window boundary is included', () => {
  const pulses = [
    { time: 100, channel: 'a', outerVeto: false },
    { time: 110, channel: 'b', outerVeto: false },
  ];

  const triggers = classifyCoincidenceTriggers(pulses, 10, 2);

  assert.deepStrictEqual(triggers, [
    { startTime: 100, pulseCount: 2, vetoed: false },
  ]);
});

test('distinct channels: repeated channel identifiers do not satisfy threshold', () => {
  const pulses = [
    { time: 1, channel: 'a', outerVeto: false },
    { time: 2, channel: 'a', outerVeto: false },
    { time: 3, channel: 'a', outerVeto: false },
  ];

  const triggers = classifyCoincidenceTriggers(pulses, 10, 2);

  assert.deepStrictEqual(triggers, []);
});

test('non-overlapping clusters: pulses are not duplicated across triggers', () => {
  const pulses = [
    { time: 0, channel: 'a', outerVeto: false },
    { time: 1, channel: 'b', outerVeto: false },
    { time: 2, channel: 'c', outerVeto: false },
    { time: 3, channel: 'd', outerVeto: false },
  ];

  const triggers = classifyCoincidenceTriggers(pulses, 1, 2);

  assert.deepStrictEqual(triggers, [
    { startTime: 0, pulseCount: 2, vetoed: false },
    { startTime: 2, pulseCount: 2, vetoed: false },
  ]);
});

test('veto propagation: any outer-veto pulse marks trigger as vetoed', () => {
  const pulses = [
    { time: 0, channel: 'a', outerVeto: false },
    { time: 1, channel: 'b', outerVeto: true },
  ];

  const triggers = classifyCoincidenceTriggers(pulses, 5, 2);

  assert.deepStrictEqual(triggers, [
    { startTime: 0, pulseCount: 2, vetoed: true },
  ]);
});

test('below threshold: cluster with insufficient distinct channels emits no trigger', () => {
  const pulses = [
    { time: 0, channel: 'a', outerVeto: false },
    { time: 1, channel: 'b', outerVeto: false },
  ];

  const triggers = classifyCoincidenceTriggers(pulses, 5, 3);

  assert.deepStrictEqual(triggers, []);
});

test('invalid inputs: non-collection pulses input is rejected', () => {
  assert.throws(() => classifyCoincidenceTriggers(null, 10, 2));
  assert.throws(() => classifyCoincidenceTriggers('not-a-collection', 10, 2));
  assert.throws(() => classifyCoincidenceTriggers({ length: 0 }, 10, 2));
});

test('invalid inputs: invalid window length is rejected', () => {
  assert.throws(() => classifyCoincidenceTriggers([], -1, 2));
  assert.throws(() => classifyCoincidenceTriggers([], Number.POSITIVE_INFINITY, 2));
  assert.throws(() => classifyCoincidenceTriggers([], Number.NaN, 2));
  assert.throws(() => classifyCoincidenceTriggers([], '10', 2));
});

test('invalid inputs: invalid minimum distinct-channel threshold is rejected', () => {
  assert.throws(() => classifyCoincidenceTriggers([], 10, 0));
  assert.throws(() => classifyCoincidenceTriggers([], 10, -1));
  assert.throws(() => classifyCoincidenceTriggers([], 10, 1.5));
  assert.throws(() => classifyCoincidenceTriggers([], 10, Number.POSITIVE_INFINITY));
});

test('invalid inputs: malformed pulse records are rejected', () => {
  assert.throws(() => classifyCoincidenceTriggers([null], 10, 1));
  assert.throws(() => classifyCoincidenceTriggers([{ time: 1, channel: 'a' }], 10, 1));
  assert.throws(() => classifyCoincidenceTriggers([{ time: '1', channel: 'a', outerVeto: false }], 10, 1));
  assert.throws(() => classifyCoincidenceTriggers([{ time: 1, outerVeto: false }], 10, 1));
  assert.throws(() => classifyCoincidenceTriggers([{ time: 1, channel: 'a', outerVeto: 'false' }], 10, 1));
});
