const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('dashboard renders active Friday windows', async () => {
  const page = await loadPage({ root: __dirname });
  const text = page.document.getElementById('dashWindows').textContent;
  assert.match(text, /Active Friday windows:/);
  page.close();
});

test('high contrast toggle updates the page', async () => {
  const page = await loadPage({ root: __dirname });
  await page.click('#contrastToggle');
  assert.ok(page.document.body.classList.contains('high-contrast'));
  page.close();
});

test('valid permit order shows confirmation', async () => {
  const page = await loadPage({ root: __dirname });
  page.input('#permitQty', '2');
  await page.submit('#permitForm', 'button[type="submit"]');
  assert.equal(page.document.getElementById('permitResult').textContent, 'Confirmed. Cancel available.');
  page.close();
});

test('invalid permit quantity shows the limit message', async () => {
  const page = await loadPage({ root: __dirname });
  page.input('#permitQty', '7');
  await page.submit('#permitForm', 'button[type="submit"]');
  assert.equal(page.document.getElementById('permitResult').textContent, 'Up to 6 permits per order.');
  page.close();
});

test('corridor map pin highlights a corridor card', async () => {
  const page = await loadPage({ root: __dirname });
  await page.click('#tramMap circle');
  const card = page.document.querySelector('#corridorCards .card');
  assert.match(card.style.outline, /EAB308/);
  page.close();
});

test('wagon profile shows selection prompt without an id', async () => {
  const page = await loadPage({ root: __dirname });
  assert.equal(page.document.getElementById('wagonDetail').textContent, 'Select a wagon.');
  page.close();
});
