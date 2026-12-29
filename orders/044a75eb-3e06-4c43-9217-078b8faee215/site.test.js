const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('dashboard renders counts and night mode toggles', async () => {
  const page = await loadPage({ root: __dirname });
  assert.equal(page.document.querySelector('#acts-ready').textContent, '5');
  assert.equal(page.document.querySelector('#open-rigging').textContent, '0');
  assert.equal(page.document.querySelector('#shows-week').textContent, '4');
  await page.click('#night-toggle');
  assert.ok(page.document.body.classList.contains('night'));
  page.close();
});

test('act register filters, searches and updates status', async () => {
  const page = await loadPage({ root: __dirname, page: 'acts.html' });
  await page.select('#act-filter', 'Ready');
  assert.ok(page.document.querySelector('#act-list').textContent.includes('Trapeze Duo'));
  await page.select('#act-filter', 'all');
  page.input('#act-search', 'clown');
  assert.ok(page.document.querySelector('#act-list').textContent.includes('Clown Car'));
  page.input('#act-search', '');
  await page.select('select', 'Resting');
  assert.ok(page.document.querySelector('#act-list').textContent.includes('Resting'));
  page.close();
});

test('ring assignment refuses a conflicting booking', async () => {
  const page = await loadPage({ root: __dirname, page: 'rings.html' });
  page.input('#assign-time', '19:00');
  await page.submit('#assign-form', '#assign-form button');
  assert.equal(page.document.querySelector('#assign-status').textContent, 'Assigned.');
  await page.submit('#assign-form', '#assign-form button');
  assert.equal(page.document.querySelector('#assign-status').textContent, 'Ring is booked.');
  page.close();
});

test('show booking enforces ready act count', async () => {
  const page = await loadPage({ root: __dirname, page: 'shows.html' });
  page.input('#book-title', 'Test Show');
  page.input('#book-date', '2025-02-01');
  page.input('#book-acts', '9');
  await page.submit('#book-form', '#book-form button');
  assert.equal(page.document.querySelector('#book-status').textContent, 'Not enough acts ready.');
  page.input('#book-acts', '2');
  await page.submit('#book-form', '#book-form button');
  assert.equal(page.document.querySelector('#book-status').textContent, 'Booked.');
  page.close();
});

test('rigging fail marks the act not ready', async () => {
  const page = await loadPage({ root: __dirname, page: 'rigging.html' });
  await page.select('#rigging-result', 'Fail');
  page.input('#rigging-date', '2025-02-02');
  await page.submit('#rigging-form', '#rigging-form button');
  assert.equal(page.document.querySelector('#rigging-status').textContent, 'Logged.');
  page.close();
  const actsPage = await loadPage({ root: __dirname, page: 'acts.html' });
  assert.ok(actsPage.document.querySelector('#act-list').textContent.includes('Resting'));
  actsPage.close();
});

test('prop loans validate, refuse duplicates, show overdue and return', async () => {
  const page = await loadPage({ root: __dirname, page: 'props.html' });
  page.input('#prop-borrower', 'A');
  page.input('#prop-name', 'Ladder');
  page.input('#prop-due', '2025-02-03');
  await page.submit('#prop-form', '#prop-form button');
  assert.equal(page.document.querySelector('#prop-status').textContent, 'Enter a borrower name.');
  page.input('#prop-borrower', 'Stagehand');
  page.input('#prop-due', '2020-01-01');
  await page.submit('#prop-form', '#prop-form button');
  assert.equal(page.document.querySelector('#prop-status').textContent, 'Lent.');
  assert.ok(page.document.querySelector('.overdue'));
  await page.submit('#prop-form', '#prop-form button');
  assert.equal(page.document.querySelector('#prop-status').textContent, 'Prop already on loan.');
  await page.click('#prop-list button');
  assert.equal(page.document.querySelectorAll('#prop-list button').length, 0);
  page.close();
});

test('export filters rows and csv button works', async () => {
  const page = await loadPage({ root: __dirname, page: 'export.html' });
  await page.select('#export-filter', 'show');
  assert.ok(page.document.querySelector('#export-body').textContent.includes('Opening Night'));
  await page.select('#export-filter', 'all');
  await page.click('#export-csv');
  page.close();
});

test('glossary has native details entries', async () => {
  const page = await loadPage({ root: __dirname, page: 'glossary.html' });
  assert.equal(page.document.querySelectorAll('details').length, 5);
  page.close();
});
