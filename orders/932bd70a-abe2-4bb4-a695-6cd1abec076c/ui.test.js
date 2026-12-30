const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function text(page, selector) {
  const el = page.document.querySelector(selector);
  assert.ok(el, 'missing element ' + selector);
  return el.textContent.trim();
}

function allText(page, selector) {
  return Array.from(page.document.querySelectorAll(selector)).map(function (el) {
    return el.textContent.trim();
  });
}

test('home page shows complete set and tiles-on-loan counts', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    assert.equal(text(page, '#complete-sets-count'), '2');
    assert.equal(text(page, '#tiles-on-loan-count'), '144');
    const status = text(page, '#status');
    assert.match(status, /loaded/i);
    const svg = page.document.querySelector('svg[aria-label="Mahjong tile showing bamboo stalks"]');
    assert.ok(svg, 'bamboo tile SVG should be present');
  } finally {
    page.close();
  }
});

test('sets page filters by material and status and saves status changes with validation', async () => {
  const page = await loadPage({ root: __dirname, page: 'sets.html' });
  try {
    // Initial render shows all 6 sets
    assert.match(text(page, '#sets-status'), /6 set\(s\) shown/);
    let cards = page.document.querySelectorAll('#sets-list .card');
    assert.equal(cards.length, 6);

    // Filter by material: bone should show 2 sets
    await page.select('#material-filter', 'bone');
    cards = page.document.querySelectorAll('#sets-list .card');
    assert.equal(cards.length, 2);
    const boneNames = Array.from(cards).map(function (c) {
      return c.querySelector('h3').textContent.trim();
    });
    assert.ok(boneNames.includes('Bone and Bamboo Heirloom'));
    assert.ok(boneNames.includes('Bone Travel Set'));

    // Reset filter and filter by status: missing tiles
    await page.select('#material-filter', 'all');
    await page.select('#status-filter', 'missing tiles');
    cards = page.document.querySelectorAll('#sets-list .card');
    assert.equal(cards.length, 2);

    // A set with missing tiles cannot be lent
    await page.select('#status-filter', 'all');
    const missingSelect = page.document.querySelector('select[data-set-id="bamboo-1950"]');
    assert.ok(missingSelect, 'missing-tiles set select should exist');
    await page.select('select[data-set-id="bamboo-1950"]', 'on loan');
    assert.match(text(page, '#sets-status'), /cannot be lent/i);
    // status should remain missing tiles
    const afterBad = page.document.querySelector('select[data-set-id="bamboo-1950"]');
    assert.equal(afterBad.value, 'missing tiles');

    // Change a complete set to on loan and save it
    const completeSelect = page.document.querySelector('select[data-set-id="bakelite-1935"]');
    assert.ok(completeSelect, 'complete set select should exist');
    await page.select('select[data-set-id="bakelite-1935"]', 'on loan');
    assert.match(text(page, '#sets-status'), /saved/i);
    const afterSave = page.document.querySelector('select[data-set-id="bakelite-1935"]');
    assert.equal(afterSave.value, 'on loan');
  } finally {
    page.close();
  }
});

test('tiles page records counts, compares to 144-tile full set, and shows shortages and chart', async () => {
  const page = await loadPage({ root: __dirname, page: 'tiles.html' });
  try {
    // Default set loads (first set) and shows comparison
    const setSelect = page.document.querySelector('#tile-set-select');
    assert.ok(setSelect, 'set select should exist');
    assert.ok(setSelect.options.length >= 6, 'all sets should be listed');

    // Choose Bamboo Garden (missing tiles) to see shortages
    await page.select('#tile-set-select', 'bamboo-1950');
    const shortages = allText(page, '#shortage-list li');
    assert.ok(shortages.some(function (t) { return /characters/i.test(t) && /2/.test(t); }), 'characters shortage should be listed');
    assert.ok(shortages.some(function (t) { return /bamboo/i.test(t) && /1/.test(t); }), 'bamboo shortage should be listed');

    // Chart is rendered as SVG
    const chartSvg = page.document.querySelector('#tile-bar-chart svg');
    assert.ok(chartSvg, 'bar chart SVG should be rendered');
    const bars = page.document.querySelectorAll('#tile-bar-chart svg rect');
    assert.equal(bars.length, 7, 'one bar per suit');

    // Update counts to make the set complete and submit
    page.input('#characters-count', '36');
    page.input('#dots-count', '36');
    page.input('#bamboo-count', '36');
    page.input('#winds-count', '16');
    page.input('#dragons-count', '12');
    page.input('#flowers-count', '4');
    page.input('#seasons-count', '4');
    await page.submit('#tile-count-form', '#save-tile-counts');

    assert.match(text(page, '#tiles-status'), /saved and compared/i);
    const afterShortages = allText(page, '#shortage-list li');
    assert.ok(afterShortages.some(function (t) { return /no shortages/i.test(t); }), 'should report no shortages after completing counts');
  } finally {
    page.close();
  }
});

test('games page records a game night, shows wins, manages loans, and exports CSV', async () => {
  const page = await loadPage({ root: __dirname, page: 'games.html' });
  try {
    // Blank/invalid submission shows visible error in a live region
    await page.submit('#game-form', '#save-game');
    const err = text(page, '#games-status');
    assert.match(err, /enter all four player names/i);
    const statusEl = page.document.querySelector('#games-status');
    assert.equal(statusEl.getAttribute('role'), 'status');
    assert.equal(statusEl.getAttribute('aria-live'), 'polite');

    // Fill a valid game
    page.input('#game-date', '2024-04-10');
    await page.select('#game-set', 'bone-1920');
    page.input('#player-1', 'Ada');
    page.input('#player-2', 'Ben');
    page.input('#player-3', 'Cara');
    page.input('#player-4', 'Dan');
    // Winner options are populated from player names; select one
    await page.select('#game-winner', 'Ada');
    await page.submit('#game-form', '#save-game');
    assert.match(text(page, '#games-status'), /game saved/i);

    // Saved games list includes the new game
    const gamesList = text(page, '#games-list');
    assert.match(gamesList, /2024-04-10/);
    assert.match(gamesList, /Ada/);
    assert.match(gamesList, /winner: Ada/);

    // Wins per player are shown
    const wins = text(page, '#wins-list');
    assert.match(wins, /Ada/);
    assert.match(wins, /win/);

    // Overdue loan badge is shown for the sample overdue loan (2024-03-01, not returned)
    const overdueBadge = page.document.querySelector('.badge.overdue');
    assert.ok(overdueBadge, 'overdue loan should be badged');
    assert.match(overdueBadge.textContent, /overdue/i);

    // Mark the overdue loan returned
    const returnBtn = Array.from(page.document.querySelectorAll('#loans-list button')).find(function (btn) {
      return /mark returned/i.test(btn.textContent);
    });
    assert.ok(returnBtn, 'mark returned button should exist');
    // Click the actual return button by giving it a temporary id-like selector approach:
    // The button is rendered dynamically; use a selector that exists in rendered DOM.
    // We can click via the first matching button in loans list.
    await page.click('#loans-list button');
    assert.match(text(page, '#loans-status'), /marked returned/i);

    // Lend a complete set
    await page.select('#loan-set', 'bakelite-1935');
    page.input('#loan-borrower', 'Ravi');
    page.input('#loan-due-date', '2099-12-31');
    await page.submit('#loan-form', '#lend-set');
    assert.match(text(page, '#loans-status'), /set lent/i);
    const loansText = text(page, '#loans-list');
    assert.match(loansText, /Ravi/);
    assert.match(loansText, /Bakelite Parlour/);

    // Attempting to lend a non-complete set shows an error
    // bamboo-1950 is missing tiles in sample data
    await page.select('#loan-set', 'bamboo-1950');
    page.input('#loan-borrower', 'Sam');
    page.input('#loan-due-date', '2099-01-01');
    await page.submit('#loan-form', '#lend-set');
    assert.match(text(page, '#loans-status'), /only complete sets can be lent/i);

    // Export games as CSV (click the actual control)
    // Provide URL.createObjectURL/revokeObjectURL if missing in the test environment.
    if (typeof page.window.URL.createObjectURL !== 'function') {
      page.window.URL.createObjectURL = function () { return 'blob:mock'; };
    }
    if (typeof page.window.URL.revokeObjectURL !== 'function') {
      page.window.URL.revokeObjectURL = function () {};
    }
    if (typeof page.window.Blob === 'undefined') {
      page.window.Blob = global.Blob;
    }
    await page.click('#export-games-csv');
    assert.match(text(page, '#games-status'), /exported as csv/i);
  } finally {
    page.close();
  }
});
