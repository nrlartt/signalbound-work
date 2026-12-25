const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('telemetry strip shows the four station values', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const values = Array.from(page.document.querySelectorAll('.tel-value')).map((el) => el.textContent);
    assert.deepEqual(values, ['18', '1,940 kJ/kg', '60.4 MW', '82 C']);
  } finally {
    page.close();
  }
});

test('borehole sector filters update the directory', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('button[data-sector="Caldera Floor"]');
    await page.flush();
    assert.equal(page.document.querySelectorAll('#borehole-list .borehole-item').length, 3);
    assert.equal(page.isHidden('#directory-empty'), true);

    await page.click('button[data-sector="Reinjection Field"]');
    await page.flush();
    assert.equal(page.document.querySelectorAll('#borehole-list .borehole-item').length, 3);

    await page.click('button[data-sector="all"]');
    await page.flush();
    assert.equal(page.document.querySelectorAll('#borehole-list .borehole-item').length, 8);
  } finally {
    page.close();
  }
});

test('heating calculator updates power and homes from slider input', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.input('#flow', '100');
    await page.flush();
    assert.equal(page.document.getElementById('flow-val').textContent, '100');
    assert.equal(page.document.getElementById('power').textContent, '17.58');
    assert.equal(page.document.getElementById('homes').textContent, '1465');
  } finally {
    page.close();
  }
});

test('winter dispatch checklist tracks and resets completion', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.check('.chk[data-id="1"]', true);
    await page.flush();
    assert.equal(page.document.getElementById('dispatch-status').textContent, '1 of 5 complete');

    await page.click('#reset-checklist');
    await page.flush();
    assert.equal(page.document.getElementById('dispatch-status').textContent, '0 of 5 complete');
    assert.equal(page.document.querySelector('.chk[data-id="1"]').checked, false);
  } finally {
    page.close();
  }
});
