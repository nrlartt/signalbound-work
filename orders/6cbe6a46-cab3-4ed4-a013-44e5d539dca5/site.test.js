const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function getStatus(page) {
  return page.document.querySelector('#status');
}

function getChecks(page) {
  return JSON.parse(page.window.localStorage.getItem('gnomon.checks') || '[]');
}

test('computes equation of time, longitude correction, and sundial time when inputs change', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.input('#date-input', '2024-01-01');
    await page.input('#longitude-input', '29');
    await page.input('#offset-input', '3');
    await page.input('#clock-hour', '12');
    await page.input('#clock-minute', '0');
    await page.input('#latitude-input', '41');
    await page.input('#sundial-hour-input', '12');
    await page.flush();

    assert.equal(page.document.querySelector('#day-number').textContent, '1');
    assert.equal(page.document.querySelector('#equation-of-time').textContent, '-3.6');
    assert.equal(page.document.querySelector('#longitude-correction').textContent, '-64.0');
    assert.equal(page.document.querySelector('#sundial-time').textContent, '652');
    assert.equal(page.document.querySelector('#clock-time-result').textContent, '13:08');

    const note = page.document.querySelector('#approximation-note');
    assert.match(note.textContent, /approximation/i);

    const svg = page.document.querySelector('#sundial-svg');
    const lines = svg.querySelectorAll('line');
    const polygon = svg.querySelector('polygon');
    assert.ok(lines.length >= 7, 'expected hour lines and shadow to be drawn');
    assert.ok(polygon, 'expected gnomon triangle to be drawn');

    // Changing longitude updates the computed results.
    await page.input('#longitude-input', '45');
    await page.flush();
    assert.equal(page.document.querySelector('#longitude-correction').textContent, '0.0');
    assert.equal(page.document.querySelector('#sundial-time').textContent, '716');
    assert.equal(page.document.querySelector('#clock-time-result').textContent, '12:04');
  } finally {
    page.close();
  }
});

test('shows longitude validation in an accessible live status region', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.input('#date-input', '2024-01-01');
    await page.input('#longitude-input', '200');
    await page.flush();

    const status = getStatus(page);
    assert.equal(status.textContent, 'Enter a longitude from -180 to 180.');
    assert.equal(status.getAttribute('role'), 'status');
    assert.equal(status.getAttribute('aria-live'), 'polite');
  } finally {
    page.close();
  }
});

test('saves, sorts, and deletes dial checks with accessible name validation', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.input('#date-input', '2024-06-01');
    await page.input('#longitude-input', '29');
    await page.input('#offset-input', '3');
    await page.input('#clock-hour', '12');
    await page.input('#clock-minute', '0');
    await page.input('#latitude-input', '41');
    await page.flush();

    // Blank/invalid name shows visible error in a live region.
    await page.submit('#check-form', '#save-check-button');
    const status = getStatus(page);
    assert.equal(status.textContent, 'Enter a dial name.');
    assert.equal(status.getAttribute('role'), 'status');
    assert.equal(status.getAttribute('aria-live'), 'polite');

    // Populated input succeeds and stores the check.
    await page.input('#dial-name-input', 'Zulu Dial');
    await page.input('#check-note-input', 'afternoon check');
    await page.submit('#check-form', '#save-check-button');
    await page.flush();

    assert.equal(getStatus(page).textContent, 'Check saved.');
    let stored = getChecks(page);
    assert.equal(stored.length, 1);
    assert.equal(stored[0].name, 'Zulu Dial');
    assert.equal(stored[0].date, '2024-06-01');
    assert.equal(stored[0].note, 'afternoon check');
    assert.equal(typeof stored[0].eot, 'number');
    assert.equal(typeof stored[0].sundialTime, 'number');

    const list = page.document.querySelector('#checks-list');
    assert.match(list.textContent, /Zulu Dial/);
    assert.match(list.textContent, /afternoon check/);

    // Add an earlier check, then sort by date.
    await page.input('#date-input', '2024-01-01');
    await page.input('#dial-name-input', 'Alpha Dial');
    await page.input('#check-note-input', 'morning check');
    await page.submit('#check-form', '#save-check-button');
    await page.flush();

    stored = getChecks(page);
    assert.equal(stored.length, 2);

    await page.click('#sort-checks-button');
    await page.flush();

    stored = getChecks(page);
    assert.equal(stored[0].name, 'Alpha Dial');
    assert.equal(stored[1].name, 'Zulu Dial');
    const items = page.document.querySelectorAll('#checks-list li');
    assert.equal(items.length, 2);
    assert.match(items[0].textContent, /Alpha Dial/);
    assert.match(items[1].textContent, /Zulu Dial/);

    // Delete the first check via delegation on the list.
    const deleteBtn = page.document.querySelector('#checks-list li button[data-delete-index="0"]');
    assert.ok(deleteBtn, 'expected a delete button in the check row');
    deleteBtn.dispatchEvent(new page.window.MouseEvent('click', { bubbles: true }));
    await page.flush();

    stored = getChecks(page);
    assert.equal(stored.length, 1);
    assert.equal(stored[0].name, 'Zulu Dial');
    assert.equal(page.document.querySelectorAll('#checks-list li').length, 1);
    assert.equal(getStatus(page).textContent, 'Check deleted.');
  } finally {
    page.close();
  }
});
