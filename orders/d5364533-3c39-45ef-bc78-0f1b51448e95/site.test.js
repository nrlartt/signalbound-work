const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('letter picker updates the displayed flag angles', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.select('#letter-picker', 'B');
    assert.equal(
      page.document.getElementById('angle-labels').textContent,
      'Left arm: 0 degrees. Right arm: 90 degrees.'
    );
    const svg = page.document.querySelector('#signal-display svg');
    assert.ok(svg);
  } finally {
    page.close();
  }
});

test('encoding a message shows the sequence and Previous/Next step through it', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.input('#message-input', 'HI');
    await page.click('#encode-button');
    const items = page.document.querySelectorAll('#sequence-display > div');
    assert.equal(items.length, 2);
    assert.equal(
      page.document.getElementById('current-character').textContent,
      'Current character: H (1 of 2)'
    );
    await page.click('#next-button');
    assert.equal(
      page.document.getElementById('current-character').textContent,
      'Current character: I (2 of 2)'
    );
    await page.click('#prev-button');
    assert.equal(
      page.document.getElementById('current-character').textContent,
      'Current character: H (1 of 2)'
    );
  } finally {
    page.close();
  }
});

test('invalid message shows the required error and clears the sequence', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.input('#message-input', 'Hi!');
    await page.click('#encode-button');
    assert.equal(
      page.document.getElementById('message-error').textContent,
      'Use letters and spaces only.'
    );
    assert.equal(page.document.querySelectorAll('#sequence-display > div').length, 0);
  } finally {
    page.close();
  }
});

test('save practice stores an entry, filter narrows it, and Delete removes it', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    page.window.localStorage.removeItem('semaphore.practice');
    if (page.window.SemaphoreBench && typeof page.window.SemaphoreBench.loadPractices === 'function') {
      page.window.SemaphoreBench.loadPractices();
    }

    page.window.prompt = function () { return 'My drill'; };
    await page.input('#message-input', 'SOS');
    await page.click('#encode-button');
    await page.click('#save-practice');

    assert.equal(page.document.getElementById('practice-status').textContent, 'Practice saved.');
    let rows = Array.from(page.document.querySelectorAll('#practice-list li'));
    assert.ok(rows.some(function (r) { return r.textContent.indexOf('My drill') !== -1 && r.textContent.indexOf('SOS') !== -1; }));

    await page.input('#filter-letter', 'Z');
    const filterEl = page.document.getElementById('filter-letter');
    filterEl.dispatchEvent(new page.window.Event('input', { bubbles: true }));
    rows = Array.from(page.document.querySelectorAll('#practice-list li'));
    assert.equal(rows.some(function (r) { return r.textContent.indexOf('SOS') !== -1; }), false);

    await page.input('#filter-letter', 'S');
    filterEl.dispatchEvent(new page.window.Event('input', { bubbles: true }));
    rows = Array.from(page.document.querySelectorAll('#practice-list li'));
    assert.ok(rows.some(function (r) { return r.textContent.indexOf('SOS') !== -1; }));

    const deleteBtn = Array.from(page.document.querySelectorAll('#practice-list button[data-delete]'))
      .find(function (btn) {
        const li = btn.closest('li');
        return li && li.textContent.indexOf('My drill') !== -1;
      });
    assert.ok(deleteBtn);
    const selector = '#practice-list button[data-delete="' + deleteBtn.getAttribute('data-delete') + '"]';
    await page.click(selector);

    rows = Array.from(page.document.querySelectorAll('#practice-list li'));
    assert.equal(rows.some(function (r) { return r.textContent.indexOf('My drill') !== -1; }), false);
  } finally {
    page.close();
  }
});

test('save practice rejects a short name', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    page.window.prompt = function () { return 'A'; };
    await page.input('#message-input', 'HELLO');
    await page.click('#save-practice');
    assert.equal(
      page.document.getElementById('practice-status').textContent,
      'Enter a practice name.'
    );
  } finally {
    page.close();
  }
});
