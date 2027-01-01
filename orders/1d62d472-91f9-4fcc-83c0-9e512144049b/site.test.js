const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('explorer renders primary controls', async () => {
  const page = await loadPage({ root: __dirname });
  assert.ok(page.document.querySelector('#search'));
  assert.ok(page.document.querySelector('#category'));
  assert.ok(page.document.querySelector('#chain'));
  assert.ok(page.document.querySelector('#sort'));
  assert.ok(page.document.querySelector('#retry'));
  await page.close();
});

test('calculator updates and saves scenarios', async () => {
  const page = await loadPage({ root: __dirname, page: 'calculator.html' });
  page.input('#principal', '1000');
  page.input('#apy', '10');
  await page.select('#freq', '12');
  page.input('#years', '1');
  await page.flush();
  const result = page.document.querySelector('#result').textContent;
  assert.match(result, /1104|1105/);
  await page.click('#save-scenario');
  await page.flush();
  assert.ok(page.document.querySelectorAll('#scenarios li').length >= 1);
  await page.close();
});

test('risk matrix updates composite score', async () => {
  const page = await loadPage({ root: __dirname, page: 'risks.html' });
  page.input('#w1', '50');
  page.input('#w2', '25');
  page.input('#w3', '25');
  await page.flush();
  const score = page.document.querySelector('#score').textContent;
  assert.ok(score.length > 0);
  await page.close();
});
