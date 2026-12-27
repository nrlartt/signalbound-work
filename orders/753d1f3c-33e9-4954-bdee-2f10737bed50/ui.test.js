const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function dispatchInput(page, selector, value) {
  const el = page.document.querySelector(selector);
  assert.ok(el, 'Expected input to exist: ' + selector);
  el.value = value;
  el.dispatchEvent(new page.window.Event('input', { bubbles: true }));
  el.dispatchEvent(new page.window.Event('change', { bubbles: true }));
}

function dispatchKey(page, selector, key) {
  const el = page.document.querySelector(selector);
  assert.ok(el, 'Expected element for keyboard event: ' + selector);
  const Ev = page.window.KeyboardEvent || page.window.Event;
  el.dispatchEvent(new Ev('keydown', { key: key, bubbles: true }));
  el.dispatchEvent(new Ev('keyup', { key: key, bubbles: true }));
}

async function submitForm(page, formSelector) {
  const form = page.document.querySelector(formSelector);
  assert.ok(form, 'Expected form to exist: ' + formSelector);
  form.dispatchEvent(new page.window.Event('submit', { bubbles: true, cancelable: true }));
  await page.flush();
}

function textOf(page, selector) {
  const el = page.document.querySelector(selector);
  assert.ok(el, 'Expected element to exist: ' + selector);
  return el.textContent || '';
}

function setLocalStorageItem(page, key, value) {
  page.window.localStorage.setItem(key, JSON.stringify(value));
}

function readLocalStorageItem(page, key) {
  const raw = page.window.localStorage.getItem(key);
  return raw ? JSON.parse(raw) : null;
}

function breakStorage(page) {
  const store = page.window.localStorage;
  store.getItem = function () { throw new Error('blocked'); };
  store.setItem = function () { throw new Error('blocked'); };
  store.removeItem = function () { throw new Error('blocked'); };
}

test('wheel reading saves, shows tip speed, and supports keyboard/input interaction', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('[data-nav="wheels"]');
    await page.flush();

    await page.select('#wheel-select', 'w1');
    dispatchInput(page, '#rpm-input', '10');
    dispatchKey(page, '#rpm-input', '1');
    dispatchInput(page, '#water-level-input', 'High');
    await submitForm(page, '#wheel-form');

    const readings = textOf(page, '#wheel-readings');
    assert.match(readings, /Breast Wheel/);
    assert.match(readings, /m\/s/);
    assert.match(readings, /2\.2/);
    assert.match(readings, /High/);

    const status = textOf(page, '#wheel-status');
    assert.match(status, /saved/i);

    const stored = readLocalStorageItem(page, 'millrace.wheel');
    assert.ok(Array.isArray(stored));
    assert.equal(stored.length, 1);
    assert.equal(stored[0].wheelId, 'w1');
    assert.equal(stored[0].rpm, 10);

    page.assertHealthy();
  } finally {
    page.close();
  }
});

test('stone gap saves, labels fine/coarse, deletes, and persists in localStorage', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('[data-nav="stones"]');
    await page.flush();

    await page.select('#stone-select', 's1');
    dispatchInput(page, '#gap-input', '0.3');
    dispatchInput(page, '#gap-date-input', '2026-04-01');
    await submitForm(page, '#stone-form');

    let gapsText = textOf(page, '#stone-gaps');
    assert.match(gapsText, /Fine/);
    assert.match(gapsText, /0\.3/);

    await page.select('#stone-select', 's2');
    dispatchInput(page, '#gap-input', '3.0');
    dispatchInput(page, '#gap-date-input', '2026-04-02');
    await submitForm(page, '#stone-form');

    gapsText = textOf(page, '#stone-gaps');
    assert.match(gapsText, /Coarse/);
    assert.match(gapsText, /Fine/);

    const deleteBtn = page.document.querySelector('[data-action="delete-gap"]');
    assert.ok(deleteBtn, 'Expected a delete control for a saved gap');
    const ClickEv = page.window.MouseEvent || page.window.Event;
    deleteBtn.dispatchEvent(new ClickEv('click', { bubbles: true }));
    await page.flush();

    gapsText = textOf(page, '#stone-gaps');
    const fineCount = (gapsText.match(/Fine/g) || []).length;
    const coarseCount = (gapsText.match(/Coarse/g) || []).length;
    assert.equal(fineCount + coarseCount, 1, 'One gap should remain after delete');

    const stored = readLocalStorageItem(page, 'millrace.gaps');
    assert.ok(Array.isArray(stored));
    assert.equal(stored.length, 1);
    const label = page.window.Millrace.calc.gapLabel(stored[0].gapMm);
    assert.ok(label === 'Fine' || label === 'Coarse');

    page.assertHealthy();
  } finally {
    page.close();
  }
});

test('batch add shows yield percent, updates grain chart, and exports CSV', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('[data-nav="batches"]');
    await page.flush();

    await page.select('#batch-stone-select', 's1');
    await page.select('#grain-select', 'Wheat');
    dispatchInput(page, '#kg-in-input', '50');
    dispatchInput(page, '#kg-out-input', '40');
    await submitForm(page, '#batch-form');

    const batchList = textOf(page, '#batch-list');
    assert.match(batchList, /Wheat/);
    assert.match(batchList, /80(\.0)?%/);

    const chart = page.document.getElementById('grain-yield-chart');
    assert.ok(chart, 'Expected grain yield chart container');
    const chartMarkup = chart.innerHTML;
    assert.match(chartMarkup, /<svg/);
    assert.match(chartMarkup, /Wheat/);
    assert.match(chartMarkup, /<rect/);

    const stored = readLocalStorageItem(page, 'millrace.batches');
    assert.ok(Array.isArray(stored));
    assert.equal(stored.length, 1);
    assert.equal(stored[0].grain, 'Wheat');
    assert.equal(stored[0].kgIn, 50);
    assert.equal(stored[0].kgOut, 40);

    await page.click('#export-csv');
    await page.flush();

    const status = textOf(page, '#batch-status');
    assert.match(status, /millrace-batches\.csv/);

    const csv = page.window.Millrace.ui.exportBatchesCsv(page.document);
    assert.match(csv, /Date,Stone,Grain,Kg In,Kg Out,Yield Percent/);
    assert.match(csv, /Wheat/);
    assert.match(csv, /80/);

    page.assertHealthy();
  } finally {
    page.close();
  }
});

test('fresh run after input renders persisted values and accepts a new reading', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    setLocalStorageItem(page, 'millrace.wheel', [
      { id: 'reading-1', wheelId: 'w2', rpm: 12, waterLevel: 'Medium', createdAt: '2026-04-01T10:00:00.000Z' }
    ]);
    setLocalStorageItem(page, 'millrace.gaps', [
      { id: 'gap-1', stoneId: 's1', gapMm: 0.4, date: '2026-04-01' }
    ]);
    setLocalStorageItem(page, 'millrace.batches', [
      { id: 'batch-1', stoneId: 's1', grain: 'Rye', kgIn: 40, kgOut: 30, date: '2026-04-01' }
    ]);

    page.window.Millrace.ui.renderOverview(page.document);
    page.window.Millrace.ui.renderWheels(page.document, 'All');
    page.window.Millrace.ui.renderStones(page.document);
    page.window.Millrace.ui.renderBatches(page.document);
    await page.flush();

    assert.match(textOf(page, '#stat-wheels'), /1/);
    assert.match(textOf(page, '#wheel-readings'), /High Overshot Wheel/);
    assert.match(textOf(page, '#stone-gaps'), /Fine/);
    assert.match(textOf(page, '#batch-list'), /75(\.0)?%/);

    await page.click('[data-nav="wheels"]');
    await page.select('#wheel-select', 'w3');
    dispatchInput(page, '#rpm-input', '8');
    dispatchInput(page, '#water-level-input', 'Low');
    await submitForm(page, '#wheel-form');

    const readings = textOf(page, '#wheel-readings');
    assert.match(readings, /Millrace Undershot/);
    assert.match(readings, /High Overshot Wheel/);

    const stored = readLocalStorageItem(page, 'millrace.wheel');
    assert.ok(Array.isArray(stored));
    assert.equal(stored.length, 2);

    page.assertHealthy();
  } finally {
    page.close();
  }
});

test('storage unavailable keeps controls usable and shows an honest status', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    breakStorage(page);

    await page.click('[data-nav="wheels"]');
    await page.select('#wheel-select', 'w1');
    dispatchInput(page, '#rpm-input', '15');
    dispatchInput(page, '#water-level-input', 'High');
    await submitForm(page, '#wheel-form');

    const status = textOf(page, '#wheel-status');
    assert.match(status, /storage|unavailable|not persist/i);

    const readings = textOf(page, '#wheel-readings');
    assert.match(readings, /Breast Wheel/);
    assert.match(readings, /m\/s/);

    // App remains usable for another interaction.
    await page.select('#wheel-select', 'w2');
    dispatchInput(page, '#rpm-input', '9');
    dispatchInput(page, '#water-level-input', 'Medium');
    await submitForm(page, '#wheel-form');
    const readingsAfter = textOf(page, '#wheel-readings');
    assert.match(readingsAfter, /High Overshot Wheel/);

    page.assertHealthy();
  } finally {
    page.close();
  }
});
