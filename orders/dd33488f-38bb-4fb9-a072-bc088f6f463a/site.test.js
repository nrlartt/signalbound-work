const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('index page shows the bridge introduction and key facts', async () => {
  const page = await loadPage({ root: __dirname });
  const doc = page.document;
  assert.match(doc.querySelector('h1').textContent, /Tower Bridge/);
  assert.match(doc.querySelector('.facts-strip').textContent, /1894/);
  assert.match(doc.querySelector('.facts-strip').textContent, /Two/);
  assert.match(doc.querySelector('.facts-strip').textContent, /High-level/);
  assert.ok(doc.querySelector('svg[aria-label*="Twin towers"]'));
  page.close();
});

test('bascules page has the labelled diagram and nine glossary terms', async () => {
  const page = await loadPage({ root: __dirname, page: 'bascules.html' });
  const doc = page.document;
  assert.ok(doc.querySelector('svg[aria-label*="bascule leaf"]'));
  assert.equal(doc.querySelectorAll('dl dt').length, 9);
  assert.match(doc.querySelector('dl').textContent, /Counterweight/);
  page.close();
});

test('lifts page lists seven timed stages', async () => {
  const page = await loadPage({ root: __dirname, page: 'lifts.html' });
  const doc = page.document;
  const steps = doc.querySelectorAll('.lift-steps li');
  assert.equal(steps.length, 7);
  assert.match(steps[0].textContent, /Road closes/);
  assert.match(steps[6].textContent, /Normal traffic resumes/);
  page.close();
});

test('planner calculates clearance and reports when no lift is needed', async () => {
  const page = await loadPage({ root: __dirname, page: 'planner.html' });
  await page.input('#draught', '10');
  await page.input('#tide', '2');
  await page.submit('#planner-form', '#calculate');
  await page.flush();
  assert.equal(page.document.getElementById('planner-status').textContent, 'Calculation complete.');
  assert.equal(page.document.getElementById('planner-result').textContent, 'Clearance: 3.6 m. No lift is needed.');
  page.close();
});

test('planner reports a needed lift for insufficient clearance', async () => {
  const page = await loadPage({ root: __dirname, page: 'planner.html' });
  await page.input('#draught', '40');
  await page.input('#tide', '7');
  await page.submit('#planner-form', '#calculate');
  await page.flush();
  assert.match(page.document.getElementById('planner-result').textContent, /A lift is needed\./);
  page.close();
});

test('planner shows an accessible error for invalid input', async () => {
  const page = await loadPage({ root: __dirname, page: 'planner.html' });
  await page.input('#draught', '');
  await page.input('#tide', '2');
  await page.submit('#planner-form', '#calculate');
  await page.flush();
  const status = page.document.getElementById('planner-status');
  assert.equal(status.textContent, 'Enter a draught from 3 to 42 m and a tide from 0 to 7 m.');
  assert.equal(status.getAttribute('role'), 'status');
  assert.equal(status.getAttribute('aria-live'), 'polite');
  assert.equal(page.document.getElementById('planner-result').textContent, '');
  page.close();
});

test('planner reset clears the calculation', async () => {
  const page = await loadPage({ root: __dirname, page: 'planner.html' });
  await page.input('#draught', '10');
  await page.input('#tide', '2');
  await page.submit('#planner-form', '#calculate');
  await page.flush();
  await page.click('#reset-planner');
  await page.flush();
  assert.equal(page.document.getElementById('draught').value, '');
  assert.equal(page.document.getElementById('tide').value, '');
  assert.equal(page.document.getElementById('planner-status').textContent, '');
  assert.equal(page.document.getElementById('planner-result').textContent, '');
  page.close();
});

test('visit page includes accessibility notes and a printable checklist', async () => {
  const page = await loadPage({ root: __dirname, page: 'visit.html' });
  const doc = page.document;
  assert.match(doc.body.textContent, /Lifts, ramps, and accessible toilets/);
  assert.equal(doc.querySelectorAll('#checklist li').length, 4);
  assert.ok(doc.getElementById('print-checklist'));
  page.close();
});

test('every page repeats the side rail navigation', async () => {
  for (const pageName of ['index.html', 'bascules.html', 'lifts.html', 'planner.html', 'visit.html']) {
    const page = await loadPage({ root: __dirname, page: pageName === 'index.html' ? undefined : pageName });
    assert.equal(page.document.querySelectorAll('.side-rail a').length, 5);
    page.close();
  }
});
