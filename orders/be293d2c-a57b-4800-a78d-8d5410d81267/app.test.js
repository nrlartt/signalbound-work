const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');
const HydroApp = require('./app.js');

test('VPD helpers calculate expected values', () => {
  const svp = HydroApp.vpd.saturationVaporPressure(24);
  const avp = HydroApp.vpd.actualVaporPressure(24, 60);
  const kpa = HydroApp.vpd.vpdKpa(24, -1, 60);
  assert.ok(Math.abs(svp - 2.985) < 0.01);
  assert.ok(Math.abs(avp - 1.791) < 0.01);
  assert.ok(Math.abs(kpa - 1.01) < 0.02);
  assert.equal(HydroApp.vpd.status(0.2), 'Too humid');
  assert.equal(HydroApp.vpd.status(0.8), 'Optimal');
  assert.equal(HydroApp.vpd.status(1.5), 'Too dry');
});

test('overview renders metrics and chart', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.assertHealthy();
    assert.equal(page.document.getElementById('optimal-count').textContent, '4');
    assert.equal(page.document.getElementById('low-tanks').textContent, '2');
    assert.equal(page.document.getElementById('active-cycles').textContent, '8');
    assert.equal(page.document.getElementById('chart-status').textContent, 'Chart ready');
    assert.equal(page.document.querySelectorAll('#vpd-chart rect').length, 6);
    assert.equal(page.document.querySelectorAll('#zone-list li').length, 6);
  } finally {
    await page.close();
  }
});

test('VPD calculator logs and deletes readings', async () => {
  const page = await loadPage({ root: __dirname, page: 'zones.html' });
  try {
    await page.assertHealthy();
    page.input('#air-temp', '24');
    page.input('#leaf-offset', '-1');
    page.input('#rh', '60');
    await page.flush();
    assert.match(page.document.getElementById('vpd-result').textContent, /^1\.02$/);
    assert.equal(page.document.getElementById('vpd-status').textContent, 'Optimal');
    await page.click('#log-reading');
    await page.flush();
    assert.equal(page.document.getElementById('reading-status').textContent, 'Reading saved.');
    assert.equal(page.document.querySelectorAll('#readings-list li').length, 1);
    const deleteButton = page.document.querySelector('.delete-reading');
    deleteButton.click();
    await page.flush();
    assert.equal(page.document.querySelectorAll('#readings-list li').length, 1);
    assert.match(page.document.querySelector('#readings-list li').textContent, /No saved readings/);
  } finally {
    await page.close();
  }
});

test('nutrient dosing validates and persists logs', async () => {
  const page = await loadPage({ root: __dirname, page: 'nutrients.html' });
  try {
    await page.assertHealthy();
    assert.equal(page.document.querySelectorAll('#tank-chips .chip').length, 8);
    page.input('#ec', '0.2');
    await page.click('#log-dosing');
    await page.flush();
    assert.equal(page.document.getElementById('dosing-status').textContent, 'Enter 0.4 to 3.5 mS/cm.');
    page.input('#ec', '1.8');
    page.input('#ph', '6.1');
    page.input('#operator', 'Avery');
    await page.click('#log-dosing');
    await page.flush();
    assert.equal(page.document.getElementById('dosing-status').textContent, 'Dosing log saved.');
    assert.equal(page.document.querySelectorAll('#dosing-list li').length, 1);
    assert.match(page.document.querySelector('#dosing-list li').textContent, /EC 1\.8 mS\/cm/);
    const deleteButton = page.document.querySelector('.delete-dosing');
    deleteButton.click();
    await page.flush();
    assert.match(page.document.querySelector('#dosing-list li').textContent, /No saved dosing logs/);
  } finally {
    await page.close();
  }
});

test('misting schedule filters, adds, toggles, rejects duplicates, and deletes', async () => {
  const page = await loadPage({ root: __dirname, page: 'misting.html' });
  try {
    await page.assertHealthy();
    assert.equal(page.document.querySelectorAll('#zone-filter option').length, 7);
    await page.select('#zone-filter', 'Z1');
    await page.flush();
    assert.equal(page.document.querySelectorAll('#cycle-list li').length, 2);
    await page.select('#zone-filter', 'all');
    await page.flush();
    page.input('#cycle-time', '06:00');
    page.input('#cycle-duration', '45');
    await page.select('#cycle-zone', 'Z1');
    await page.click('#add-cycle');
    await page.flush();
    assert.equal(page.document.getElementById('cycle-status').textContent, 'Cycle already exists then.');
    page.input('#cycle-time', '09:15');
    page.input('#cycle-duration', '120');
    await page.click('#add-cycle');
    await page.flush();
    assert.equal(page.document.getElementById('cycle-status').textContent, 'Cycle added.');
    const before = page.document.querySelectorAll('#cycle-list li').length;
    const toggleButton = Array.from(page.document.querySelectorAll('.toggle-cycle')).pop();
    toggleButton.click();
    await page.flush();
    const deleteButton = Array.from(page.document.querySelectorAll('.delete-cycle')).pop();
    deleteButton.click();
    await page.flush();
    assert.equal(page.document.querySelectorAll('#cycle-list li').length, before - 1);
  } finally {
    await page.close();
  }
});
