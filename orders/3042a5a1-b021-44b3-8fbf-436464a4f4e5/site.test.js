const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function clearWatches(page) {
  try {
    page.window.localStorage.removeItem('pufflet.watches');
  } catch (e) {
    // localStorage may be unavailable; the app falls back to memory per page.
  }
}

test('counter buttons increment and decrement and do not go below zero', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const fish = page.document.querySelector('[data-count="fish"]');
    const noFish = page.document.querySelector('[data-count="noFish"]');
    const tookOff = page.document.querySelector('[data-count="tookOff"]');
    const enteredBurrow = page.document.querySelector('[data-count="enteredBurrow"]');

    assert.equal(fish.textContent, '0');
    assert.equal(noFish.textContent, '0');
    assert.equal(tookOff.textContent, '0');
    assert.equal(enteredBurrow.textContent, '0');

    await page.click('[data-category="fish"][data-action="increment"]');
    await page.click('[data-category="fish"][data-action="increment"]');
    assert.equal(fish.textContent, '2');

    await page.click('[data-category="fish"][data-action="decrement"]');
    assert.equal(fish.textContent, '1');

    await page.click('[data-category="fish"][data-action="decrement"]');
    assert.equal(fish.textContent, '0');

    // Must not go below zero.
    await page.click('[data-category="fish"][data-action="decrement"]');
    assert.equal(fish.textContent, '0');

    // Other categories work independently.
    await page.click('[data-category="noFish"][data-action="increment"]');
    await page.click('[data-category="tookOff"][data-action="increment"]');
    await page.click('[data-category="enteredBurrow"][data-action="increment"]');
    assert.equal(noFish.textContent, '1');
    assert.equal(tookOff.textContent, '1');
    assert.equal(enteredBurrow.textContent, '1');
    assert.equal(fish.textContent, '0');
  } finally {
    clearWatches(page);
    page.close();
  }
});

test('start and stop observation session updates timer and delivery rate shows dash before one minute', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const timer = page.document.getElementById('session-timer');
    const rate = page.document.getElementById('delivery-rate');
    const svg = page.document.getElementById('puffin-svg');

    assert.equal(timer.textContent, '00:00');
    assert.equal(rate.textContent, '-');
    assert.ok(svg);
    assert.equal(svg.getAttribute('aria-label'), 'Puffin illustration');

    await page.click('#start-watch');
    assert.match(timer.textContent, /^\d{2}:\d{2}$/);

    await page.click('#stop-watch');
    assert.match(timer.textContent, /^\d{2}:\d{2}$/);
    // Before one minute has elapsed the rate remains a dash.
    assert.equal(rate.textContent, '-');
  } finally {
    clearWatches(page);
    page.close();
  }
});

test('finish watch validates input, shows accessible errors, and saves a session', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const status = page.document.getElementById('finish-status');
    const pointInput = page.document.getElementById('observation-point');

    // Invalid: empty observation point.
    await page.submit('#finish-form', '#finish-watch');
    assert.equal(status.textContent, 'Observation point must be 2-30 characters.');
    assert.equal(status.getAttribute('role'), 'status');
    assert.equal(status.getAttribute('aria-live'), 'polite');

    // Valid name but no counted events.
    page.input('#observation-point', 'North Cliff');
    await page.submit('#finish-form', '#finish-watch');
    assert.equal(status.textContent, 'At least one counted event is required.');

    // Add events, select weather, and save.
    await page.click('[data-category="fish"][data-action="increment"]');
    await page.click('[data-category="fish"][data-action="increment"]');
    await page.select('#weather', 'fog');
    assert.equal(page.document.getElementById('weather').value, 'fog');
    page.input('#observation-point', 'North Cliff');
    await page.submit('#finish-form', '#finish-watch');

    assert.equal(status.textContent, 'Watch saved.');
    // Counters reset.
    assert.equal(page.document.querySelector('[data-count="fish"]').textContent, '0');
    assert.equal(page.document.querySelector('[data-count="noFish"]').textContent, '0');
    assert.equal(page.document.querySelector('[data-count="tookOff"]').textContent, '0');
    assert.equal(page.document.querySelector('[data-count="enteredBurrow"]').textContent, '0');
    // Input cleared.
    assert.equal(pointInput.value, '');

    // Saved watch appears in table.
    const rows = page.document.querySelectorAll('#watches-table tr');
    assert.equal(rows.length, 1);
    const rowText = rows[0].textContent;
    assert.match(rowText, /North Cliff/);
    assert.match(rowText, /fog/);
    assert.match(rowText, /2/);

    // Empty state is hidden when there are saved watches.
    assert.equal(page.isHidden('#empty-state'), true);

    // Storage record is saved when localStorage is available.
    let stored = null;
    try {
      stored = page.window.localStorage.getItem('pufflet.watches');
    } catch (e) {
      stored = null;
    }
    if (stored) {
      const parsed = JSON.parse(stored);
      assert.equal(parsed.length, 1);
      assert.equal(parsed[0].point, 'North Cliff');
      assert.equal(parsed[0].weather, 'fog');
      assert.equal(parsed[0].fish, 2);
      assert.equal(parsed[0].noFish, 0);
      assert.equal(parsed[0].tookOff, 0);
      assert.equal(parsed[0].enteredBurrow, 0);
    }
  } finally {
    clearWatches(page);
    page.close();
  }
});

test('saved watches filter by weather, show totals, and support delete', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    // Save first watch (clear).
    await page.click('[data-category="fish"][data-action="increment"]');
    page.input('#observation-point', 'East Point');
    await page.select('#weather', 'clear');
    await page.submit('#finish-form', '#finish-watch');

    // Save second watch (rain).
    await page.click('[data-category="tookOff"][data-action="increment"]');
    await page.click('[data-category="tookOff"][data-action="increment"]');
    page.input('#observation-point', 'West Cove');
    await page.select('#weather', 'rain');
    await page.submit('#finish-form', '#finish-watch');

    const totals = page.document.getElementById('totals');
    let rows = page.document.querySelectorAll('#watches-table tr');
    assert.equal(rows.length, 2);
    assert.match(totals.textContent, /2 sessions/);
    assert.match(totals.textContent, /fish 1/);
    assert.match(totals.textContent, /took off 2/);

    // Filter by rain shows only the matching watch and filtered totals.
    await page.select('#weather-filter', 'rain');
    rows = page.document.querySelectorAll('#watches-table tr');
    assert.equal(rows.length, 1);
    assert.match(rows[0].textContent, /West Cove/);
    assert.match(rows[0].textContent, /rain/);
    assert.match(totals.textContent, /1 sessions/);
    assert.match(totals.textContent, /fish 0/);
    assert.match(totals.textContent, /took off 2/);

    // Delete the filtered watch.
    await page.click('.delete-watch');
    rows = page.document.querySelectorAll('#watches-table tr');
    assert.equal(rows.length, 0);
    assert.equal(page.isHidden('#empty-state'), false);
    assert.match(totals.textContent, /0 sessions/);

    // Switch back to all weather; the other watch remains.
    await page.select('#weather-filter', 'all');
    rows = page.document.querySelectorAll('#watches-table tr');
    assert.equal(rows.length, 1);
    assert.match(rows[0].textContent, /East Point/);
    assert.match(rows[0].textContent, /clear/);

    // CSV download control is present.
    const csvBtn = page.document.getElementById('csv-download');
    assert.ok(csvBtn);
    assert.equal(csvBtn.textContent, 'Download CSV');
  } finally {
    clearWatches(page);
    page.close();
  }
});
