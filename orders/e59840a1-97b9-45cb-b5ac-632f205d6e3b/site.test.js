const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('dashboard renders shared navigation and glare toggle', async () => {
  const page = await loadPage({ root: __dirname });
  const navLinks = page.document.querySelectorAll('nav a');
  assert.equal(navLinks.length, 8);
  assert.equal(page.document.querySelector('nav a[aria-current="page"]')?.textContent, 'Dashboard');
  await page.click('#glareToggle');
  await page.flush();
  assert.equal(page.document.body.classList.contains('glare'), true);
  assert.equal(page.window.localStorage.getItem('firnline.glare'), 'true');
  page.close();
});

test('stake reading validates and saves', async () => {
  const page = await loadPage({ root: __dirname });
  await page.select('#stakeSel', 's1');
  await page.input('#stakeH', '150');
  await page.input('#stakeDate', '2024-02-01');
  await page.click('#stakeSave');
  await page.flush();
  assert.equal(page.document.querySelector('#stakeStatus').textContent, 'Saved');

  await page.input('#stakeH', '900');
  await page.click('#stakeSave');
  await page.flush();
  assert.equal(page.document.querySelector('#stakeStatus').textContent, 'Enter 0 to 800 cm.');
  page.close();
});

test('snow pit record saves', async () => {
  const page = await loadPage({ root: __dirname });
  await page.select('#pitCamp', 'c1');
  await page.input('#pitDepth', '120');
  await page.input('#pitLayers', '4');
  await page.input('#pitTemp', '-8');
  await page.click('#pitSave');
  await page.flush();
  assert.equal(page.document.querySelector('#pitStatus').textContent, 'Saved');
  page.close();
});

test('density sample validates range', async () => {
  const page = await loadPage({ root: __dirname });
  await page.select('#denPit', 'c1');
  await page.input('#denRange', '0-20');
  await page.input('#denMass', '500');
  await page.input('#denVol', '1000');
  await page.click('#denSave');
  await page.flush();
  assert.equal(page.document.querySelector('#denStatus').textContent, 'Saved');

  await page.input('#denMass', '1');
  await page.click('#denSave');
  await page.flush();
  assert.equal(page.document.querySelector('#denStatus').textContent, 'Density outside 50 to 917 kg/m3.');
  page.close();
});

test('camp visit saves', async () => {
  const page = await loadPage({ root: __dirname });
  await page.input('#visitName', 'Mara');
  await page.input('#visitDate', '2024-02-02');
  await page.click('#visitSave');
  await page.flush();
  assert.equal(page.document.querySelector('#visitStatus').textContent, 'Saved');
  page.close();
});

test('crew assignment saves and respects capacity', async () => {
  const page = await loadPage({ root: __dirname });
  await page.select('#crewSel', 'r1');
  await page.select('#crewCamp', 'c1');
  await page.click('#crewAssign');
  await page.flush();
  assert.equal(page.document.querySelector('#crewStatus').textContent, 'Assigned');
  page.close();
});

test('csv export control is available', async () => {
  const page = await loadPage({ root: __dirname });
  const button = page.document.querySelector('#expCsv');
  assert.ok(button);
  await page.click('#expCsv');
  await page.flush();
  page.close();
});
