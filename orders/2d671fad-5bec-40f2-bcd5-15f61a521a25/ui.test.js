const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('each product button opens its own visible detail and focuses its heading', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const products = [
      ['#product-seed', 'detail-seed', '#seed-heading'],
      ['#product-root', 'detail-root', '#root-heading'],
      ['#product-bloom', 'detail-bloom', '#bloom-heading']
    ];
    for (const [button, targetId, heading] of products) {
      await page.click(button);
      assert.equal(page.document.activeElement, page.document.querySelector(heading));
      assert.equal(page.isHidden('#' + targetId), false);
      assert.ok(page.calls.some(call => call.method === 'scrollIntoView' && JSON.stringify(call).includes(targetId)));
    }
    assert.match(page.document.querySelector('#interaction-status').textContent, /Showing/);
    page.assertHealthy();
  } finally {
    page.close();
  }
});

test('arrow keys move focus between product buttons', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const seed = page.document.querySelector('#product-seed');
    const root = page.document.querySelector('#product-root');
    seed.focus();

    const right = new page.window.Event('keydown', { bubbles: true, cancelable: true });
    Object.defineProperty(right, 'key', { value: 'ArrowRight' });
    seed.dispatchEvent(right);
    assert.equal(page.document.activeElement, root);

    const left = new page.window.Event('keydown', { bubbles: true, cancelable: true });
    Object.defineProperty(left, 'key', { value: 'ArrowLeft' });
    root.dispatchEvent(left);
    assert.equal(page.document.activeElement, seed);
    page.assertHealthy();
  } finally {
    page.close();
  }
});

test('FAQ answers open and close through their actual buttons', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    assert.equal(page.isHidden('#faq-answer-1'), true);
    await page.click('#faq-button-1');
    assert.equal(page.isHidden('#faq-answer-1'), false);
    assert.equal(page.document.querySelector('#faq-button-1').getAttribute('aria-expanded'), 'true');
    await page.click('#faq-button-1');
    assert.equal(page.isHidden('#faq-answer-1'), true);
    assert.equal(page.document.querySelector('#faq-button-1').getAttribute('aria-expanded'), 'false');
    await page.click('#faq-button-2');
    assert.equal(page.isHidden('#faq-answer-2'), false);
    await page.click('#faq-button-3');
    assert.equal(page.isHidden('#faq-answer-3'), false);
    page.assertHealthy();
  } finally {
    page.close();
  }
});
