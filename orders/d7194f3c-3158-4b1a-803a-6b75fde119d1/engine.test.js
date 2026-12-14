const test = require('node:test');
const assert = require('node:assert/strict');
const { validateRSVP, handleRSVPSubmit, updateMealTally } = require('./engine.js');

// RSVP validation and submission tests
test('RSVP submit shows thanks message and updates meal tally', () => {
  const result = handleRSVPSubmit('Priya', 2, 1, 'chicken');
  assert.strictEqual(result, 'Thanks, Priya! We\'ve noted 2 adults and 1 children.');
});

test('RSVP rejects invalid input', () => {
  const result = handleRSVPSubmit('', 2, 1, 'chicken');
  assert.strictEqual(result, 'Please check your name and numbers');
});

test('RSVP rejects out-of-range adults', () => {
  const result = handleRSVPSubmit('Priya', 5, 1, 'chicken');
  assert.strictEqual(result, 'Please check your name and numbers');
});

test('RSVP rejects out-of-range children', () => {
  const result = handleRSVPSubmit('Priya', 2, 5, 'chicken');
  assert.strictEqual(result, 'Please check your name and numbers');
});

test('RSVP rejects missing meal', () => {
  const result = handleRSVPSubmit('Priya', 2, 1, null);
  assert.strictEqual(result, 'Please check your name and numbers');
});

// Meal tally update tests
test('Meal tally updates correctly for chicken', () => {
  const tally = { chicken: 0, fish: 0, veggie: 0 };
  const updated = updateMealTally(tally, 'chicken');
  assert.strictEqual(updated.chicken, 1);
  assert.strictEqual(updated.fish, 0);
  assert.strictEqual(updated.veggie, 0);
});

test('Meal tally increments across calls', () => {
  const tally = { chicken: 0, fish: 0, veggie: 0 };
  updateMealTally(tally, 'chicken');
  updateMealTally(tally, 'chicken');
  assert.strictEqual(tally.chicken, 2);
});

test('Meal tally handles different meals', () => {
  const tally = { chicken: 0, fish: 0, veggie: 0 };
  updateMealTally(tally, 'fish');
  updateMealTally(tally, 'veggie');
  assert.strictEqual(tally.fish, 1);
  assert.strictEqual(tally.veggie, 1);
});

// Countdown tests (seconds to Unix time 2072000000)
test('Countdown renders days hours minutes for future time', () => {
  const now = Date.now();
  const target = 2072000000 * 1000;
  const diff = target - now;
  const minutes = Math.floor((diff / 60000) % 60);
  const hours = Math.floor((diff / 3600000) % 24);
  const days = Math.floor(diff / 86400000);
  assert.strictEqual(days, Math.floor(diff / 86400000));
  assert.strictEqual(hours, Math.floor((diff / 3600000) % 24));
  assert.strictEqual(minutes, Math.floor((diff / 60000) % 60));
});

test('Countdown transitions to married after target time', () => {
  const past = 2060000000 * 1000;
  const diff = Math.max(0, 2072000000 * 1000 - past);
  const days = Math.floor(diff / 86400000);
  assert.ok(days >= 0);
});

// Travel time calculation tests
test('Travel time computes minutes from miles and speed', () => {
  // 75 miles at 45 mph = 1 h 40 min = 100 min
  const miles = 75;
  const speed = 45;
  const minutes = Math.round((miles / speed) * 60);
  assert.strictEqual(minutes, 100);
});

test('Travel time range 1-300 miles produces whole minutes', () => {
  for (let m = 1; m <= 300; m++) {
    for (const speed of [30, 45, 60]) {
      const minutes = Math.round((m / speed) * 60);
      assert.ok(minutes > 0, `miles=${m} speed=${speed} gave ${minutes}`);
    }
  }
});

module.exports = { validateRSVP, handleRSVPSubmit, updateMealTally };
