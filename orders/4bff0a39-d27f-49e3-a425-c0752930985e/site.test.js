const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('dispatch console renders status and station directory', async () => {
  const page = await loadPage({ root: __dirname });
  const text = page.document.body.textContent;
  assert.match(text, /Active trunk lines:\s*5/);
  assert.match(text, /Nominal line pressure:\s*0\.62 bar/);
  assert.match(text, /Capsule cruise speed:\s*10\.5 m\/s/);
  assert.match(text, /Daily sealed dispatches:\s*1,480/);
  assert.equal(page.document.querySelectorAll('#station-list li').length, 8);
  page.close();
});

test('relay vault filters by line', async () => {
  const page = await loadPage({ root: __dirname });
  await page.click('button[data-line="Hradcany"]');
  const items = page.document.querySelectorAll('#station-list li');
  assert.equal(items.length, 2);
  assert.match(page.document.body.textContent, /Hradcany Gate/);
  assert.match(page.document.body.textContent, /Castle Hill Lock/);
  assert.ok(page.document.querySelector('button[data-line="Hradcany"].active'));
  page.close();
});

test('calculator updates arrival time and pressure drop', async () => {
  const page = await loadPage({ root: __dirname });
  await page.input('#dist', '2400');
  await page.input('#pressure', '0.75');
  await page.input('#switches', '2');
  await page.flush();
  assert.equal(page.document.getElementById('dist-val').textContent, '2400');
  assert.equal(page.document.getElementById('pressure-val').textContent, '0.75');
  assert.equal(page.document.getElementById('switches-val').textContent, '2');
  assert.equal(page.document.getElementById('arrival').textContent, '236.6');
  assert.equal(page.document.getElementById('drop').textContent, '0.315');
  page.close();
});

test('inspection reset updates status', async () => {
  const page = await loadPage({ root: __dirname });
  await page.click('#reset-inspection');
  assert.equal(page.document.getElementById('insp-status').textContent, 'Checklist reset. Ready for inspection.');
  page.close();
});
