const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('index page renders the panorama and ready status', async () => {
  const page = await loadPage({ root: __dirname });
  assert.match(page.document.title, /Kinderdijk Windmills/);
  assert.ok(page.document.querySelector('svg.panorama'));
  assert.equal(page.document.getElementById('status').textContent, 'Ready.');
  page.close();
});

test('mills page labels both mill types and mechanisms', async () => {
  const page = await loadPage({ root: __dirname, page: 'mills.html' });
  const text = page.document.body.textContent;
  assert.match(text, /Round stone mills/);
  assert.match(text, /Octagonal mills/);
  assert.match(text, /scoop wheel/);
  assert.match(text, /Archimedes screw/);
  page.close();
});

test('water page reports pumping state from slider levels', async () => {
  const page = await loadPage({ root: __dirname, page: 'water.html' });
  const status = page.document.getElementById('waterStatus');
  assert.equal(status.textContent, 'Low mills pumping. High mills pumping.');

  await page.input('#polderLevel', '30');
  assert.equal(status.textContent, 'Low mills idle. High mills pumping.');

  await page.input('#lowBasin', '10');
  assert.equal(status.textContent, 'Low mills pumping. High mills idle.');

  await page.click('#waterRetry');
  assert.match(status.textContent, /Retried\.$/);
  page.close();
});

test('calculator computes hours for valid input and rejects invalid input', async () => {
  const page = await loadPage({ root: __dirname, page: 'calculator.html' });
  const result = page.document.getElementById('calcResult');
  const error = page.document.getElementById('calcError');

  await page.input('#volume', '6000');
  await page.input('#mills', '1');
  await page.submit('#calcForm', '#calculate');
  assert.equal(result.textContent, 'Estimated time: 1.67 hours.');
  assert.equal(error.textContent, '');

  await page.input('#volume', '');
  await page.input('#mills', '');
  await page.submit('#calcForm', '#calculate');
  assert.match(error.textContent, /Enter a volume from 1000 to 500000/);
  assert.equal(result.textContent, '');

  await page.click('#resetCalc');
  assert.equal(page.document.getElementById('volume').value, '');
  assert.equal(page.document.getElementById('mills').value, '');
  page.close();
});

test('visit page includes routes and glossary terms', async () => {
  const page = await loadPage({ root: __dirname, page: 'visit.html' });
  const text = page.document.body.textContent;
  assert.match(text, /Walking route/);
  assert.match(text, /Cycling route/);
  assert.match(text, /Polder/);
  assert.match(text, /Scoop wheel/);
  assert.match(text, /Archimedes screw/);
  assert.match(text, /Basin/);
  page.close();
});
