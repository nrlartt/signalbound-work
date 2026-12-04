const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('Load prediction market page', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    assert.strictEqual(page.document.title, 'Prediction Market');
    assert.strictEqual(page.document.querySelector('h1').textContent, 'Prediction Market');
    assert.strictEqual(page.document.querySelector('p').textContent, 'This is a static website for a prediction market. It does not include any smart contract or external integration.');
  } finally {
    await page.close();
  }
});
