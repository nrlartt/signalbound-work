// RSVP validation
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

// Countdown logic
function updateCountdown() {
  const now = Date.now();
  const target = 2072000000 * 1000;
  const diff = target - now;
  if (diff <= 0) {
    document.getElementById('countdown').textContent = 'We\'re married!';
    return;
  }
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff / 3600000) % 24);
  let minutes = Math.floor((diff / 60000) % 60);
  document.getElementById('countdown').textContent = `We say I do in ${days} days, ${hours} hours, ${minutes} minutes`;
}

// Travel time calculation
function calculateTravel(miles, speed) {
  const minutes = Math.round((miles / speed) * 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `About ${h} h ${m} min by car`;
  if (h > 0) return `About ${h} h by car`;
  return `About ${m} min by car`;
}

// DOMContentLoaded initializer
document.addEventListener('DOMContentLoaded', function() {
  // RSVP form handling
  const rsvpForm = document.getElementById('rsvpForm');
  const rsvpResult = document.getElementById('rsvpResult');
  const tallyChicken = document.getElementById('tallyChicken');
  const tallyFish = document.getElementById('tallyFish');
  const tallyVeggie = document.getElementById('tallyVeggie');
  let rsvpMealTally = { chicken: 0, fish: 0, veggie: 0 };

  rsvpForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const name = document.getElementById('rsvpName').value;
    const adults = parseInt(document.getElementById('rsvpAdults').value);
    const children = parseInt(document.getElementById('rsvpChildren').value);
    const mealSelect = document.getElementById('rsvpMeal');
    const selectedMeal = mealSelect.value;

    if (!name || isNaN(adults) || isNaN(children)) {
      rsvpResult.textContent = 'Please check your name and numbers';
      rsvpResult.setAttribute('role', 'status');
      rsvpResult.setAttribute('aria-live', 'polite');
      return;
    }

    const thanks = handleRSVPSubmit(name, adults, children, selectedMeal);
    rsvpResult.textContent = thanks;
    rsvpResult.setAttribute('role', 'status');
    rsvpResult.setAttribute('aria-live', 'polite');

    if (thanks.startsWith('Thanks')) {
      rsvpMealTally = updateMealTally(rsvpMealTally, selectedMeal);
      tallyChicken.textContent = rsvpMealTally.chicken;
      tallyFish.textContent = rsvpMealTally.fish;
      tallyVeggie.textContent = rsvpMealTally.veggie;
    }
  });

  // Travel form handling
  const travelForm = document.getElementById('travelForm');
  const travelResult = document.getElementById('travelResult');

  travelForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const distance = parseInt(document.getElementById('travelDistance').value);
    const speed = parseInt(document.getElementById('travelSpeed').value);

    if (isNaN(distance) || distance < 1 || distance > 300 || isNaN(speed)) {
      travelResult.textContent = 'Miles must be 1-300';
      travelResult.setAttribute('role', 'status');
      travelResult.setAttribute('aria-live', 'polite');
      return;
    }

    const result = calculateTravel(distance, speed);
    travelResult.textContent = result;
    travelResult.setAttribute('role', 'status');
    travelResult.setAttribute('aria-live', 'polite');
  });

  // Countdown timer refresh every minute
  updateCountdown();
  setInterval(updateCountdown, 60000);
});
// module.exports for test access
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { validateRSVP, handleRSVPSubmit, updateMealTally };
}