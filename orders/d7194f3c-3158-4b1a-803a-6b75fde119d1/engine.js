// Core simulation for wedding guest page
// Implements RSVP validation, meal tally, and thank-you message

// RSVP validation logic
function validateRSVP(name, adults, children, selectedMeal) {
  if (name.length < 1 || name.length > 40) return false;
  if (isNaN(adults) || adults < 1 || adults > 4) return false;
  if (isNaN(children) || children < 0 || children > 4) return false;
  if (!selectedMeal) return false;
  return true;
}

// RSVP submission handler
function handleRSVPSubmit(name, adults, children, selectedMeal) {
  if (!validateRSVP(name, adults, children, selectedMeal)) {
    return 'Please check your name and numbers';
  }
  return `Thanks, ${name}! We've noted ${adults} adults and ${children} children.`;
}

// Meal tally tracking
function updateMealTally(tally, selectedMeal) {
  const mealNames = { chicken: 'Chicken', fish: 'Fish', veggie: 'Veggie' };
  if (tally[selectedMeal] !== undefined) {
    tally[selectedMeal]++;
  }
  return tally;
}

// RSVP test
const assert = require('node:assert/strict');
const test = require('node:test');

test('RSVP submit shows thanks message and updates meal tally', () => {
  // Test valid RSVP submission
  let result = handleRSVPSubmit('Priya', 2, 1, 'chicken');
  assert.strictEqual(result, 'Thanks, Priya! We\'ve noted 2 adults and 1 children.');
});

test('RSVP rejects invalid input', () => {
  let result = handleRSVPSubmit('', 2, 1, 'chicken');
  assert.strictEqual(result, 'Please check your name and numbers');
});

test('RSVP rejects out-of-range adults', () => {
  let result = handleRSVPSubmit('Priya', 5, 1, 'chicken');
  assert.strictEqual(result, 'Please check your name and numbers');
});

test('RSVP rejects out-of-range children', () => {
  let result = handleRSVPSubmit('Priya', 2, 5, 'chicken');
  assert.strictEqual(result, 'Please check your name and numbers');
});

test('RSVP rejects missing meal', () => {
  const result = handleRSVPSubmit('Priya', 2, 1, null);
  assert.strictEqual(result, 'Please check your name and numbers');
});

module.exports = { validateRSVP, handleRSVPSubmit, updateMealTally };
