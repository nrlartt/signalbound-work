const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('station status header renders the supplied metrics', async () => {
  const page = await loadPage({ root: __dirname });
  const text = page.document.body.textContent;
  assert.match(text, /78\.92 N/);
  assert.match(text, /248 DU/);
  assert.match(text, /-74 C/);
  assert.match(text, /38 km/);
  page.close();
});

test('season filters update the flight log', async () => {
  const page = await loadPage({ root: __dirname });
  await page.click('button[data-season="Winter Vortex"]');
  const flights = page.document.querySelectorAll('#flightLog .flight');
  assert.equal(flights.length, 2);
  assert.match(page.document.getElementById('flightLog').textContent, /Winter Vortex/);
  await page.click('button[data-season="all"]');
  assert.equal(page.document.querySelectorAll('#flightLog .flight').length, 8);
  page.close();
});

test('ascent calculator computes burst altitude, pressure, and depletion status', async () => {
  const page = await loadPage({ root: __dirname });
  await page.input('#vel', '6.0');
  await page.input('#dur', '90');
  await page.input('#oz', '248');
  await page.flush();
  const result = page.document.getElementById('calcResult').textContent;
  assert.match(result, /Burst altitude: 32\.40 km/);
  assert.match(result, /Ambient pressure: 12\.71 hPa/);
  assert.match(result, /Status: MODERATE DEPLETION/);
  page.close();
});

test('checklist reset clears checked items', async () => {
  const page = await loadPage({ root: __dirname });
  await page.check('#cb0', true);
  assert.equal(page.document.getElementById('cb0').checked, true);
  await page.click('#resetChecklist');
  assert.equal(page.document.getElementById('cb0').checked, false);
  page.close();
});
