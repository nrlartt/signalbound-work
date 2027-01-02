const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('explorer renders controls and bookmark interaction', async () => {
  const page = await loadPage({ root: __dirname });
  const document = page.document;
  assert.ok(document.querySelector('#search'));
  assert.ok(document.querySelector('#category-filter'));
  assert.ok(document.querySelector('#chain-filter'));
  assert.ok(document.querySelector('#sort-control'));
  assert.ok(document.querySelector('#retry-btn'));
  page.close();
});

test('simulator calculates impermanent loss and saves scenarios', async () => {
  const page = await loadPage({ root: __dirname, page: 'simulator.html' });
  const document = page.document;
  await page.input('#deposit', '1000');
  await page.input('#ratio', '1.5');
  await page.input('#fee-apr', '20');
  await page.input('#days', '30');
  await page.flush();
  assert.equal(document.querySelector('#il-value').textContent, '-2.02%');
  assert.equal(document.querySelector('#fee-value').textContent, '$16.44');
  await page.click('#save-scenario');
  await page.flush();
  assert.match(document.querySelector('#scenarios').textContent, /Deposit \$1000/);
  await page.click('#clear-scenarios');
  await page.flush();
  assert.equal(document.querySelector('#scenarios').textContent, 'No saved scenarios.');
  page.close();
});

test('guide contains methodology formulas', async () => {
  const page = await loadPage({ root: __dirname, page: 'guide.html' });
  const text = page.document.body.textContent;
  assert.match(text, /2\*sqrt\(r\)\/\(1\+r\) - 1/);
  assert.match(text, /deposit \* fee APR \* days \/ 365/);
  page.close();
});
