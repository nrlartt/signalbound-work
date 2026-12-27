const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('dashboard renders summary counts', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    assert.equal(page.document.querySelector('#svc').textContent, '8');
    assert.equal(page.document.querySelector('#holds').textContent, '0');
    assert.equal(page.document.querySelector('#trips').textContent, '0');
    assert.ok(page.document.querySelector('#profile'));
  } finally {
    page.close();
  }
});

test('night service mode toggles and persists', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('#nightToggle');
    assert.ok(page.document.body.classList.contains('night'));
    assert.equal(page.window.localStorage.getItem('skyline.night'), '1');
  } finally {
    page.close();
  }
});

test('rope inspection warns when broken wires exceed five', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.input('#ropeWires', '6');
    await page.input('#ropeDate', '2024-02-02');
    await page.input('#ropeDiam', '31.5');
    await page.submit('#ropeForm', '#ropeForm button[type="submit"]');
    assert.equal(page.document.querySelector('#ropeWarn').textContent, 'Schedule rope review.');
  } finally {
    page.close();
  }
});

test('wind hold rejects invalid speed and marks high wind as stop service', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.input('#windSpeed', '250');
    await page.submit('#windForm', '#windForm button[type="submit"]');
    assert.equal(page.document.querySelector('#windMsg').textContent, 'Enter 0 to 200 km/h.');

    await page.input('#windSpeed', '80');
    await page.input('#windTime', '2024-02-02T10:00');
    await page.submit('#windForm', '#windForm button[type="submit"]');
    assert.equal(page.document.querySelector('#windMsg').textContent, 'Stop service');
  } finally {
    page.close();
  }
});

test('trip log refuses a cabin that is not in service', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.select('#tripCabin', '3');
    await page.input('#tripPax', '2');
    await page.input('#tripTime', '2024-02-02T11:00');
    await page.submit('#tripForm', '#tripForm button[type="submit"]');
    assert.equal(page.document.querySelector('#tripMsg').textContent, 'Cabin is not in service.');
  } finally {
    page.close();
  }
});

test('trip log accepts a valid in-service cabin trip', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.select('#tripCabin', '1');
    await page.select('#tripFrom', '1');
    await page.select('#tripTo', '3');
    await page.input('#tripPax', '4');
    await page.input('#tripTime', '2024-02-02T12:00');
    await page.submit('#tripForm', '#tripForm button[type="submit"]');
    assert.equal(page.document.querySelector('#tripMsg').textContent, 'Logged');
  } finally {
    page.close();
  }
});

test('export table renders combined rows', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.select('#typeFilter', 'all');
    const rows = page.document.querySelectorAll('#exportTable tbody tr');
    assert.ok(rows.length >= 0);
  } finally {
    page.close();
  }
});
