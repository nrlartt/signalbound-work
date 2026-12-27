const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('index shows aqueduct facts and elevation', async () => {
  const page = await loadPage({ root: __dirname });
  const tableText = page.document.querySelector('table').textContent;
  assert.match(tableText, /307 m/);
  assert.match(tableText, /38 m/);
  assert.match(tableText, /19/);
  assert.ok(page.document.querySelector('svg[aria-label*="Elevation"]'));
  page.close();
});

test('trough page has labelled cross-section and eight glossary entries', async () => {
  const page = await loadPage({ root: __dirname, page: 'trough.html' });
  assert.ok(page.document.querySelector('svg[aria-label*="Cross-section"]'));
  assert.equal(page.document.querySelectorAll('dl dt').length, 8);
  page.close();
});

test('crossing planner calculates time and warns on excessive speed', async () => {
  const page = await loadPage({ root: __dirname, page: 'crossing.html' });
  await page.input('#boat-length', '10');
  await page.input('#boat-speed', '2');
  await page.submit('#crossing-form', '#calculate-crossing');
  await page.flush();
  assert.match(page.document.querySelector('#crossing-result').textContent, /9\.5 minutes/);
  assert.equal(page.document.querySelector('#crossing-warning').textContent, '');

  await page.input('#boat-speed', '5');
  await page.submit('#crossing-form', '#calculate-crossing');
  await page.flush();
  assert.match(page.document.querySelector('#crossing-warning').textContent, /exceeds 4 km\/h/);

  await page.input('#boat-length', '3');
  await page.submit('#crossing-form', '#calculate-crossing');
  await page.flush();
  assert.match(page.document.querySelector('#crossing-result').textContent, /5 to 22 m/);
  page.close();
});

test('walk page shows safety advice and packing checklist', async () => {
  const page = await loadPage({ root: __dirname, page: 'walk.html' });
  assert.match(page.document.body.textContent, /low rail/);
  assert.equal(page.document.querySelectorAll('#packing-list input[type="checkbox"]').length, 3);
  await page.check('#packing-list input[type="checkbox"]', true);
  assert.equal(page.document.querySelector('#packing-list input[type="checkbox"]').checked, true);
  assert.ok(page.document.querySelector('#print-checklist'));
  page.close();
});
