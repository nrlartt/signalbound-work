const test=require('node:test');
const assert=require('node:assert/strict');
const {loadPage}=require('./signalbound-browser.js');

test('Frostmere helper interactions', async (t) => {
  const page = await loadPage({root:__dirname});
  t.after(() => page.close());

  const doc = page.document;
  assert.equal(doc.querySelector('.skip-link').getAttribute('href'), '#session-helper');
  assert.equal(doc.querySelector('#session-helper').id, 'session-helper');

  await page.input('#session-time', '10:00');
  assert.equal(doc.querySelector('#session-result').textContent, 'Open now until 11:30');
  await page.input('#session-time', '11:30');
  assert.equal(doc.querySelector('#session-result').textContent, 'Next session at 12:30');
  await page.input('#session-time', '21:31');
  assert.equal(doc.querySelector('#session-result').textContent, 'Next session tomorrow at 10:00');
  await page.input('#session-time', '');
  assert.equal(doc.querySelector('#session-result').textContent, 'Type a time as HH:MM');

  await page.input('#foot-length', '200');
  assert.equal(doc.querySelector('#size-result').textContent, 'Your skate size: 33');
  await page.input('#foot-length', '321');
  assert.equal(doc.querySelector('#size-result').textContent, 'Foot length must be 200-320 mm');

  await page.input('#age', '11');
  await page.input('#hours', '4');
  assert.equal(doc.querySelector('#price-result').textContent, 'Hire: £10.00');
  await page.input('#age', '12');
  await page.input('#hours', '4');
  assert.equal(doc.querySelector('#price-result').textContent, 'Hire: £12.00');
  await page.input('#hours', '0');
  assert.equal(doc.querySelector('#price-result').textContent, 'Check age and hours');

  for (const selector of ['#session-result', '#size-result', '#price-result', '#ice-countdown']) {
    const el = doc.querySelector(selector);
    assert.ok(el);
    assert.ok(el.getAttribute('role') === 'status' || el.getAttribute('aria-live'));
  }
  assert.match(doc.querySelector('#ice-countdown').textContent, /^New ice surface in \d+ days, \d+ hours, \d+ minutes$|^The new ice is open$/);
});
