const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('quiz accepts correct answers', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.check('input[name="q1"][value="calcite"]', true);
    await page.check('input[name="q2"][value="calcium"]', true);
    await page.check('input[name="q3"][value="hierapolis"]', true);
    await page.check('input[name="q4"][value="no-shoes"]', true);
    await page.submit('#quiz-form', 'button[type="submit"]');
    await page.flush();
    assert.equal(page.document.getElementById('quiz-result').textContent, 'Score: 4/4');
  } finally {
    await page.close();
  }
});

test('scroll progress moves marker and reveals cards', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    page.input('#scroll-range', '50');
    const range = page.document.querySelector('#scroll-range');
    range.dispatchEvent(new page.window.Event('input', { bubbles: true }));
    await page.flush();

    const marker = page.document.getElementById('terrace-marker');
    assert.equal(marker.getAttribute('cy'), '230');

    const cards = Array.from(page.document.querySelectorAll('.info-card'));
    const revealed = cards.filter((card) => card.classList.contains('revealed')).length;
    assert.equal(revealed, 3);
  } finally {
    await page.close();
  }
});
