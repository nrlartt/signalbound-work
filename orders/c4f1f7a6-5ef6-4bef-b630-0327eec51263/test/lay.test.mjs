import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readyOn, turnsDue, nextTurn, layLabel } from '../src/lay.mjs';

test('readyOn hawser 2027-04-10 returns 2027-04-24', () => {
  assert.strictEqual(readyOn('hawser', '2027-04-10'), '2027-04-24');
});

test('readyOn shroud 2027-04-10 returns 2027-05-01', () => {
  assert.strictEqual(readyOn('shroud', '2027-04-10'), '2027-05-01');
});

test('readyOn cable 2027-04-10 returns 2027-05-08', () => {
  assert.strictEqual(readyOn('cable', '2027-04-10'), '2027-05-08');
});

test('readyOn yarn 2027-04-10 returns 2027-04-17', () => {
  assert.strictEqual(readyOn('yarn', '2027-04-10'), '2027-04-17');
});

test('readyOn hawser 2028-02-29 returns 2028-03-14', () => {
  assert.strictEqual(readyOn('hawser', '2028-02-29'), '2028-03-14');
});

test('readyOn unknown lay throws unknown lay', () => {
  assert.throws(() => readyOn('toString', '2027-04-10'), { message: 'unknown lay' });
});

test('readyOn invalid date 2027-02-30 throws bad diary', () => {
  assert.throws(() => readyOn('hawser', '2027-02-30'), { message: 'bad diary' });
});

test('turnsDue hawser 2027-04-10 to 2027-04-24 returns 7', () => {
  assert.strictEqual(turnsDue('hawser', '2027-04-10', '2027-04-24'), 7);
});

test('turnsDue hawser 2027-04-10 to 2027-04-23 returns 6', () => {
  assert.strictEqual(turnsDue('hawser', '2027-04-10', '2027-04-23'), 6);
});

test('turnsDue today before start throws before start', () => {
  assert.throws(() => turnsDue('yarn', '2027-04-10', '2027-04-09'), { message: 'before start' });
});

test('nextTurn hawser 2027-04-12 returns 2027-04-14', () => {
  assert.strictEqual(nextTurn('hawser', '2027-04-12'), '2027-04-14');
});

test('nextTurn cable 2027-04-20 returns 2027-04-24', () => {
  assert.strictEqual(nextTurn('cable', '2027-04-20'), '2027-04-24');
});

test('layLabel 4 returns green', () => {
  assert.strictEqual(layLabel(4), 'green');
});

test('layLabel 5 returns setting', () => {
  assert.strictEqual(layLabel(5), 'setting');
});

test('layLabel 20 returns tarred', () => {
  assert.strictEqual(layLabel(20), 'tarred');
});

test('layLabel 21 returns shipped', () => {
  assert.strictEqual(layLabel(21), 'shipped');
});

test('layLabel 1.5 throws bad age', () => {
  assert.throws(() => layLabel(1.5), { message: 'bad age' });
});

test('layLabel 0 returns green', () => {
  assert.strictEqual(layLabel(0), 'green');
});

test('layLabel 11 returns setting', () => {
  assert.strictEqual(layLabel(11), 'setting');
});

test('layLabel 12 returns tarred', () => {
  assert.strictEqual(layLabel(12), 'tarred');
});

test('turnsDue yarn 2027-04-10 to 2027-04-17 returns 7', () => {
  assert.strictEqual(turnsDue('yarn', '2027-04-10', '2027-04-17'), 7);
});