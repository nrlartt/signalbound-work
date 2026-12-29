const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function text(page, selector) {
  const node = page.document.querySelector(selector);
  assert.ok(node, `Missing ${selector}`);
  return node.textContent.trim();
}

function value(page, selector) {
  const node = page.document.querySelector(selector);
  assert.ok(node, `Missing ${selector}`);
  return node.value;
}

test('default batch calculates dough and baking-soda bath quantities', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    assert.equal(value(page, '#pretzelCount'), '8');
    assert.equal(value(page, '#doughWeight'), '100');
    assert.equal(value(page, '#bathType'), 'baking-soda');
    assert.equal(value(page, '#toppings'), 'plain');
    assert.equal(value(page, '#bakeMinutes'), '12');

    assert.equal(text(page, '#totalDough'), '800');
    assert.equal(text(page, '#flour'), '481.9');
    assert.equal(text(page, '#water'), '289.2');
    assert.equal(text(page, '#salt'), '9.6');
    assert.equal(text(page, '#butter'), '14.5');
    assert.equal(text(page, '#yeast'), '4.8');
    assert.equal(text(page, '#bathWaterLitres'), '1');
    assert.equal(text(page, '#bathSoluteGrams'), '60');

    const safety = text(page, '#safety-heading');
    assert.equal(safety, 'Safety note');
    const safetyBody = page.document.querySelector('[aria-labelledby="safety-heading"] p');
    assert.ok(safetyBody);
    assert.match(safetyBody.textContent, /gloves and eye protection/i);
    assert.match(safetyBody.textContent, /Baking soda is the safer default/i);

    const status = text(page, '#status');
    assert.match(status, /Ready offline/i);
  } finally {
    page.close();
  }
});

test('calculating a lye batch scales dough and bath water by pretzel groups', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    page.input('#pretzelCount', '9');
    page.input('#doughWeight', '100');
    await page.select('#bathType', 'lye');
    await page.submit('#batch-form', '#calculate');
    await page.flush();

    assert.equal(text(page, '#totalDough'), '900');
    assert.equal(text(page, '#flour'), '542.2');
    assert.equal(text(page, '#water'), '325.3');
    assert.equal(text(page, '#salt'), '10.8');
    assert.equal(text(page, '#butter'), '16.3');
    assert.equal(text(page, '#yeast'), '5.4');
    assert.equal(text(page, '#bathWaterLitres'), '2');
    assert.equal(text(page, '#bathSoluteGrams'), '60');
    assert.equal(text(page, '#status'), 'Recipe calculated.');
  } finally {
    page.close();
  }
});

test('toppings selector updates the pretzel SVG salt dots', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const dotsBefore = page.document.querySelectorAll('#saltDots circle').length;
    assert.equal(dotsBefore, 0);

    await page.select('#toppings', 'coarse-salt');
    await page.flush();
    const coarseDots = page.document.querySelectorAll('#saltDots circle').length;
    assert.equal(coarseDots, 14);

    await page.select('#toppings', 'poppy');
    await page.flush();
    const poppyDots = page.document.querySelectorAll('#saltDots circle').length;
    assert.equal(poppyDots, 26);
    const firstDot = page.document.querySelector('#saltDots circle');
    assert.ok(firstDot);
    assert.equal(firstDot.getAttribute('fill'), '#2b1d12');
  } finally {
    page.close();
  }
});

test('save, load, and delete a named batch recipe', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    page.input('#pretzelCount', '12');
    page.input('#doughWeight', '90');
    await page.select('#bathType', 'lye');
    await page.select('#toppings', 'sesame');
    page.input('#bakeMinutes', '15');
    page.input('#batchName', 'Sunday batch');
    await page.click('#saveBatch');
    await page.flush();

    assert.match(text(page, '#status'), /Saved batch: Sunday batch\./);
    const listText = text(page, '#savedBatches');
    assert.match(listText, /Sunday batch/);
    assert.match(listText, /Load/);
    assert.match(listText, /Delete/);

    // Change form away from saved values, then load the saved batch.
    page.input('#pretzelCount', '1');
    page.input('#doughWeight', '40');
    await page.select('#bathType', 'baking-soda');
    await page.select('#toppings', 'plain');
    page.input('#bakeMinutes', '8');
    await page.click('#calculate');
    await page.flush();

    const buttons = page.document.querySelectorAll('#savedBatches li button');
    assert.ok(buttons.length >= 2, 'Expected Load and Delete buttons');
    const loadButton = buttons[0];
    loadButton.dispatchEvent(new page.window.Event('click', { bubbles: true }));
    await page.flush();

    assert.equal(value(page, '#pretzelCount'), '12');
    assert.equal(value(page, '#doughWeight'), '90');
    assert.equal(value(page, '#bathType'), 'lye');
    assert.equal(value(page, '#toppings'), 'sesame');
    assert.equal(value(page, '#bakeMinutes'), '15');
    assert.equal(text(page, '#bathWaterLitres'), '2');
    assert.equal(text(page, '#bathSoluteGrams'), '60');
    assert.match(text(page, '#status'), /Loaded batch: Sunday batch\./);

    const buttonsAfterLoad = page.document.querySelectorAll('#savedBatches li button');
    const deleteButton = buttonsAfterLoad[1];
    deleteButton.dispatchEvent(new page.window.Event('click', { bubbles: true }));
    await page.flush();

    assert.match(text(page, '#status'), /Deleted batch: Sunday batch\./);
    assert.match(text(page, '#savedBatches'), /No saved batches yet\./);
  } finally {
    page.close();
  }
});

test('bake timer starts, pauses, resumes, and cancels with visible status', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    page.input('#bakeMinutes', '10');
    await page.click('#timerStart');
    await page.flush();

    assert.equal(text(page, '#timerDisplay'), '10:00');
    assert.match(text(page, '#status'), /Bake timer started for 10 minutes\./);

    await page.click('#timerPause');
    await page.flush();
    assert.match(text(page, '#status'), /Bake timer paused\./);
    const pausedDisplay = text(page, '#timerDisplay');
    assert.match(pausedDisplay, /^\d{2}:\d{2}$/);

    await page.click('#timerResume');
    await page.flush();
    assert.match(text(page, '#status'), /Bake timer resumed\./);

    await page.click('#timerCancel');
    await page.flush();
    assert.equal(text(page, '#timerDisplay'), '00:00');
    assert.match(text(page, '#status'), /Bake timer cancelled\./);
  } finally {
    page.close();
  }
});
