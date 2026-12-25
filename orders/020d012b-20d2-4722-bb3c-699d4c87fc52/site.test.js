const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('telemetry values are displayed', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const doc = page.document;
    assert.match(doc.body.textContent, /243 m/);
    assert.match(doc.body.textContent, /565 C/);
    assert.match(doc.body.textContent, /290 C/);
    assert.match(doc.body.textContent, /7\.5 h/);
    assert.match(doc.body.textContent, /915 W\/m2/);
  } finally {
    page.close();
  }
});

test('sector filters update the visible grid', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.select('#sector-filter', 'Inner Ring');
    await page.flush();
    assert.equal(page.document.getElementById('sector-status').textContent, '2 of 8 sectors shown.');

    await page.select('#sector-filter', 'all');
    await page.select('#status-filter', 'stowed');
    await page.flush();
    assert.equal(page.document.getElementById('sector-status').textContent, '3 of 8 sectors shown.');
  } finally {
    page.close();
  }
});

test('molten-salt simulator calculates dispatch values', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.input('#hot-mass', '2000');
    await page.input('#hot-temp', '480');
    await page.input('#turbine-output', '50');
    await page.click('#calculate-dispatch');
    await page.flush();

    assert.equal(page.document.getElementById('thermal-mwh').textContent, '160.4');
    assert.equal(page.document.getElementById('dispatch-hours').textContent, '1.32');
    assert.match(page.document.getElementById('simulator-status').textContent, /160\.4 MWh thermal/);
  } finally {
    page.close();
  }
});

test('high-wind protocol and dispatch notes are present', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const text = page.document.body.textContent;
    assert.match(text, /High-wind stow protocol/);
    assert.match(text, /Night-shift dispatch notes/);
    assert.match(text, /Outer Perimeter and East Wing/);
  } finally {
    page.close();
  }
});
