const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('index page renders the protocol explorer controls', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    assert.equal(page.document.querySelector('#search') !== null, true);
    assert.equal(page.document.querySelector('#retryButton') !== null, true);
  } finally {
    page.close();
  }
});

test('glossary health factor calculator returns a finite result', async () => {
  const page = await loadPage({ root: __dirname, page: 'glossary.html' });
  try {
    await page.input('#collateral', '100');
    await page.input('#debt', '50');
    await page.input('#threshold', '0.8');
    await page.submit('#healthForm', 'button[type="submit"]');
    assert.match(page.document.querySelector('#healthResult').textContent, /Health factor: 1\.6000/);
    assert.equal(page.isHidden('#healthError'), true);
  } finally {
    page.close();
  }
});

test('glossary health factor calculator shows an accessible error for invalid input', async () => {
  const page = await loadPage({ root: __dirname, page: 'glossary.html' });
  try {
    await page.input('#collateral', '');
    await page.input('#debt', '50');
    await page.input('#threshold', '0.8');
    await page.submit('#healthForm', 'button[type="submit"]');
    assert.equal(page.isHidden('#healthError'), false);
    assert.equal(page.document.querySelector('#healthResult').textContent, '');
  } finally {
    page.close();
  }
});

test('compare page renders its comparison heading', async () => {
  const page = await loadPage({ root: __dirname, page: 'compare.html' });
  try {
    assert.equal(page.document.querySelector('#chart-heading').textContent, 'TVL comparison');
  } finally {
    page.close();
  }
});
