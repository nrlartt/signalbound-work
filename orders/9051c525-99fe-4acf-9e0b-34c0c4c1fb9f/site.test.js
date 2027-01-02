const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('faq accordion entry opens when its summary is clicked', async () => {
  const page = await loadPage({ root: __dirname, page: 'faq.html' });
  await page.click('details.faq-item summary');
  const item = page.document.querySelector('details.faq-item');
  assert.equal(item.open, true);
  page.close();
});

test('faq calculator shows estimated received for valid input', async () => {
  const page = await loadPage({ root: __dirname, page: 'faq.html' });
  await page.input('#amount', '1000');
  await page.input('#fee-bps', '30');
  await page.input('#slippage-bps', '50');
  await page.submit('#calc-form', '#calculate');
  await page.flush();
  const result = page.document.querySelector('#calc-result');
  assert.match(result.textContent, /Estimated received:/);
  page.close();
});

test('faq calculator shows accessible error for invalid input', async () => {
  const page = await loadPage({ root: __dirname, page: 'faq.html' });
  await page.input('#amount', '-1');
  await page.submit('#calc-form', '#calculate');
  await page.flush();
  const error = page.document.querySelector('#calc-error');
  assert.equal(error.hidden, false);
  assert.equal(error.getAttribute('role'), 'alert');
  page.close();
});
