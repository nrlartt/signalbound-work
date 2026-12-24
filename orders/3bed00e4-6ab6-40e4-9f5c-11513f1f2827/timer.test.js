const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

async function openPage() {
  const page = await loadPage({ root: __dirname });
  return page;
}

test('calculator computes D-76 1+1 dilution and temperature-adjusted time', async () => {
  const page = await openPage();
  try {
    await page.select('#developer', 'D-76 1+1');
    await page.input('#volume', '500');
    await page.input('#temperature', '20');
    await page.flush();

    assert.equal(page.document.getElementById('concentrate').textContent, '250.0');
    assert.equal(page.document.getElementById('water').textContent, '250.0');
    assert.equal(page.document.getElementById('developTime').textContent, '9.0');
    assert.match(page.document.getElementById('agitation').textContent, /Invert 10 seconds every minute/);
  } finally {
    await page.close();
  }
});

test('calculator adjusts develop time for warmer water and Rodinal 1+50 dilution', async () => {
  const page = await openPage();
  try {
    await page.select('#developer', 'Rodinal 1+50');
    await page.input('#volume', '1000');
    await page.input('#temperature', '22');
    await page.flush();

    // 1000 ml at 1+50 => 1000/51 concentrate, remainder water
    assert.equal(page.document.getElementById('concentrate').textContent, (1000 / 51).toFixed(1));
    assert.equal(page.document.getElementById('water').textContent, (1000 - 1000 / 51).toFixed(1));
    // base 11 min + (22-20)*0.1 = 11.2 -> rounded to nearest 0.5 = 11.0
    assert.equal(page.document.getElementById('developTime').textContent, '11.0');
  } finally {
    await page.close();
  }
});

test('calculator rejects out-of-range tank volume and temperature', async () => {
  const page = await openPage();
  try {
    await page.input('#volume', '100');
    await page.flush();
    assert.equal(page.document.getElementById('concentrate').textContent, 'Enter 250 to 1000 ml.');

    await page.input('#volume', '500');
    await page.input('#temperature', '30');
    await page.flush();
    assert.equal(page.document.getElementById('concentrate').textContent, 'Enter 18.0 to 24.0 °C.');
  } finally {
    await page.close();
  }
});

test('timer starts, pauses and resets through the real controls', async () => {
  const page = await openPage();
  try {
    await page.select('#developer', 'HC-110 B');
    await page.input('#volume', '500');
    await page.input('#temperature', '20');
    await page.flush();

    const startBtn = page.document.getElementById('startTimer');
    const pauseBtn = page.document.getElementById('pauseTimer');
    const resetBtn = page.document.getElementById('resetTimer');
    const status = page.document.getElementById('timerStatus');
    const display = page.document.getElementById('timerDisplay');

    assert.equal(status.textContent, 'Idle');
    assert.equal(display.textContent, '00:00');

    await page.click('#startTimer');
    assert.equal(status.textContent, 'Develop');
    assert.equal(startBtn.disabled, true);
    assert.equal(pauseBtn.disabled, false);
    // HC-110 B base 7 min at 20 C => 420 seconds
    assert.equal(display.textContent, '07:00');

    await page.click('#pauseTimer');
    assert.equal(pauseBtn.textContent, 'Resume');
    assert.equal(startBtn.disabled, false);

    await page.click('#resetTimer');
    assert.equal(status.textContent, 'Idle');
    assert.equal(display.textContent, '00:00');
    assert.equal(pauseBtn.disabled, true);
    assert.equal(pauseBtn.textContent, 'Pause');
  } finally {
    await page.close();
  }
});

test('roll log saves, filters and deletes rolls in localStorage', async () => {
  const page = await openPage();
  try {
    const status = page.document.getElementById('logStatus');
    const counter = page.document.getElementById('rollCounter');
    const body = page.document.getElementById('rollBody');
    const empty = page.document.getElementById('emptyLog');

    assert.equal(counter.textContent, 'Total rolls: 0');
    assert.equal(empty.hidden, false);

    // Reject too-short label
    await page.input('#rollLabel', 'A');
    await page.click('#saveRoll');
    assert.equal(status.textContent, 'Label must be 2 to 40 characters.');
    assert.match(status.className, /error/);

    // Save a valid HP5 roll
    await page.select('#film', 'HP5 Plus 400');
    await page.select('#developer', 'D-76 1+1');
    await page.input('#temperature', '20');
    await page.input('#rollLabel', 'Roll 01 - Street');
    await page.input('#rollNotes', 'Batch A');
    await page.click('#saveRoll');

    assert.equal(status.textContent, 'Roll saved.');
    assert.equal(counter.textContent, 'Total rolls: 1');
    assert.equal(body.children.length, 1);
    assert.equal(empty.hidden, true);

    const stored = JSON.parse(page.window.localStorage.getItem('halide.rolls'));
    assert.equal(stored.length, 1);
    assert.equal(stored[0].label, 'Roll 01 - Street');
    assert.equal(stored[0].film, 'HP5 Plus 400');
    assert.equal(stored[0].temperature, '20.0');

    // Save a second roll with a different film
    await page.select('#film', 'Tri-X 400');
    await page.input('#rollLabel', 'Roll 02 - Portrait');
    await page.click('#saveRoll');
    assert.equal(counter.textContent, 'Total rolls: 2');

    // Filter to Tri-X only
    await page.click('#filterTriX');
    assert.equal(body.children.length, 1);
    assert.equal(body.children[0].children[1].textContent, 'Tri-X 400');

    // Filter to a film with no rolls shows empty state
    await page.click('#filterFP4');
    assert.equal(body.children.length, 0);
    assert.equal(empty.hidden, false);

    // Back to all films and delete the first roll
    await page.click('#filterAll');
    assert.equal(body.children.length, 2);
    const deleteBtn = body.children[0].querySelector('button');
    assert.ok(deleteBtn);
    deleteBtn.click();
    await page.flush();

    assert.equal(counter.textContent, 'Total rolls: 1');
    const afterDelete = JSON.parse(page.window.localStorage.getItem('halide.rolls'));
    assert.equal(afterDelete.length, 1);
    assert.equal(afterDelete[0].label, 'Roll 02 - Portrait');
  } finally {
    await page.close();
  }
});

test('SilverHalide namespace exposes the agreed helpers', async () => {
  const page = await openPage();
  try {
    const api = page.window.SilverHalide;
    assert.ok(api);
    ['init', 'renderLog', 'saveRoll', 'deleteRoll', 'filterByFilm', 'startTimer', 'pauseTimer', 'resetTimer'].forEach((name) => {
      assert.equal(typeof api[name], 'function', name + ' should be a function');
    });
  } finally {
    await page.close();
  }
});
