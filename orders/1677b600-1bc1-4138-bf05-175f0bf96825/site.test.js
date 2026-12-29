const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('index shows the clipper facts and ship profile', async () => {
  const page = await loadPage({ root: __dirname });
  assert.match(page.document.querySelector('main').textContent, /Cutty Sark/);
  assert.equal(page.document.querySelectorAll('.fact').length, 3);
  assert.ok(page.document.querySelector('svg.ship-svg'));
  page.close();
});

test('rigging page has ten glossary terms', async () => {
  const page = await loadPage({ root: __dirname, page: 'rigging.html' });
  assert.equal(page.document.querySelectorAll('.glossary dt').length, 10);
  page.close();
});

test('voyage buttons highlight the selected year', async () => {
  const page = await loadPage({ root: __dirname, page: 'voyage.html' });
  await page.click('button[data-year="1871"]');
  const highlighted = page.document.querySelector('li[data-year="1871"]');
  assert.ok(highlighted.classList.contains('highlight'));
  assert.equal(page.document.querySelector('#year-note').textContent, 'Highlighted year: 1871');
  page.close();
});

test('speed estimator calculates a valid passage', async () => {
  const page = await loadPage({ root: __dirname, page: 'speed.html' });
  await page.input('#distance', '1000');
  await page.input('#speed', '10');
  await page.submit('#passage-form', 'button[type="submit"]');
  assert.equal(page.document.querySelector('#result').textContent, 'Days at sea: 4.17 (reference 107 days).');
  page.close();
});

test('speed estimator rejects invalid and blank input', async () => {
  const page = await loadPage({ root: __dirname, page: 'speed.html' });
  await page.input('#distance', '50');
  await page.input('#speed', '10');
  await page.submit('#passage-form', 'button[type="submit"]');
  assert.equal(page.document.querySelector('#result').textContent, 'Distance must be 100-16000 nm.');

  await page.input('#distance', '');
  await page.input('#speed', '10');
  await page.submit('#passage-form', 'button[type="submit"]');
  assert.equal(page.document.querySelector('#result').textContent, 'Distance must be 100-16000 nm.');

  await page.input('#distance', '1000');
  await page.input('#speed', '1');
  await page.submit('#passage-form', 'button[type="submit"]');
  assert.equal(page.document.querySelector('#result').textContent, 'Speed must be 2-17 knots.');
  page.close();
});
