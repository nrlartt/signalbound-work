import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { dueOn, checksDue, nextCheck, rateLabel } from '../src/regulation.mjs';

test('dueOn carriage 2027-06-01 returns 2028-05-31', () => {
  assert.strictEqual(dueOn('carriage', '2027-06-01'), '2028-05-31');
});

test('dueOn longcase 2027-06-01 returns 2029-05-31', () => {
  assert.strictEqual(dueOn('longcase', '2027-06-01'), '2029-05-31');
});

test('dueOn marine 2027-06-01 returns 2028-11-29', () => {
  assert.strictEqual(dueOn('marine', '2027-06-01'), '2028-11-29');
});

test('dueOn lantern 2027-06-01 returns 2030-05-31', () => {
  assert.strictEqual(dueOn('lantern', '2027-06-01'), '2030-05-31');
});

test('dueOn carriage leap day 2028-02-29 returns 2029-02-28', () => {
  assert.strictEqual(dueOn('carriage', '2028-02-29'), '2029-02-28');
});

test('dueOn unknown caliber throws unknown caliber', () => {
  assert.throws(() => dueOn('toString', '2027-06-01'), { message: 'unknown caliber' });
});

test('dueOn invalid date 2027-02-30 throws bad calendar', () => {
  assert.throws(() => dueOn('carriage', '2027-02-30'), { message: 'bad calendar' });
});

test('checksDue carriage 2027-06-01 to 2027-07-01 returns 1', () => {
  assert.strictEqual(checksDue('carriage', '2027-06-01', '2027-07-01'), 1);
});

test('checksDue carriage 2027-06-01 to 2027-06-30 returns 0', () => {
  assert.strictEqual(checksDue('carriage', '2027-06-01', '2027-06-30'), 0);
});

test('checksDue lantern before start throws before start', () => {
  assert.throws(
    () => checksDue('lantern', '2027-06-01', '2027-05-31'),
    { message: 'before start' }
  );
});

test('nextCheck carriage 2027-06-15 returns 2027-07-15', () => {
  assert.strictEqual(nextCheck('carriage', '2027-06-15'), '2027-07-15');
});

test('nextCheck marine 2027-06-10 returns 2027-06-24', () => {
  assert.strictEqual(nextCheck('marine', '2027-06-10'), '2027-06-24');
});

test('rateLabel -20 returns in-beat', () => {
  assert.strictEqual(rateLabel(-20), 'in-beat');
});

test('rateLabel -21 returns fast', () => {
  assert.strictEqual(rateLabel(-21), 'fast');
});

test('rateLabel 60 returns slow', () => {
  assert.strictEqual(rateLabel(60), 'slow');
});

test('rateLabel 61 returns errant', () => {
  assert.strictEqual(rateLabel(61), 'errant');
});

test('rateLabel 1.5 throws bad rate', () => {
  assert.throws(() => rateLabel(1.5), { message: 'bad rate' });
});

test('dueOn undefined caliber unknown throws unknown caliber', () => {
  assert.throws(() => dueOn('unknown', '2027-06-01'), { message: 'unknown caliber' });
});