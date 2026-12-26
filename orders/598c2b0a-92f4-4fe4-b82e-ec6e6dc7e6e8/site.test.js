const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('calculates f-number and reciprocity-corrected exposure from defaults', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const api = page.window.PinholeBench;
    const fNumber = api.calculateFNumber(50, 0.3);
    const uncorrected = api.calculateUncorrectedExposure(0.25, fNumber);
    const corrected = api.calculateCorrectedExposure('paper', uncorrected);
    assert.equal(Math.round(fNumber * 100) / 100, 166.67);
    assert.equal(Math.round(uncorrected * 100) / 100, 27.13);
    assert.equal(api.formatTime(corrected), '86.12 s (1 min 26.12 s)');
    assert.equal(page.document.getElementById('fNumber').textContent, 'f/167');
    assert.equal(page.document.getElementById('uncorrectedSeconds').textContent, '27.13 s');
    assert.equal(page.document.getElementById('correctedSeconds').textContent, '86.12 s (1 min 26.12 s)');
  } finally {
    await page.close();
  }
});

test('suggests the Lord Rayleigh diameter', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const api = page.window.PinholeBench;
    assert.equal(api.suggestDiameter(50), 0.32);
    await page.click('#suggestDiameter');
    assert.equal(page.document.getElementById('diameter').value, '0.32');
  } finally {
    await page.close();
  }
});

test('rejects an invalid camera name when saving a shot', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    page.input('#cameraName', 'A');
    await page.submit('#saveShotForm', '#saveShot');
    assert.equal(page.document.getElementById('status').textContent, 'Enter a camera name.');
    assert.equal(page.window.PinholeBench.loadShots().length, 0);
  } finally {
    await page.close();
  }
});

test('saves and deletes a shot through the list', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    page.input('#cameraName', 'Biscuit tin');
    await page.submit('#saveShotForm', '#saveShot');
    assert.equal(page.document.getElementById('status').textContent, 'Shot saved.');
    const shots = page.window.PinholeBench.loadShots();
    assert.equal(shots.length, 1);
    assert.equal(shots[0].camera, 'Biscuit tin');
    const deleteButton = page.document.querySelector('#shotList button[data-delete]');
    assert.ok(deleteButton);
    await page.click('#shotList button[data-delete]');
    assert.equal(page.window.PinholeBench.loadShots().length, 0);
    assert.equal(page.document.querySelectorAll('#shotList li').length, 0);
  } finally {
    await page.close();
  }
});
