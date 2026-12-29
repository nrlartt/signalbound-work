const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('Fold & Flutter card renders the fan title and welcome', async () => {
  const page = await loadPage({ root: __dirname });
  const doc = page.document;
  assert.equal(doc.querySelector('title').textContent, 'Fold & Flutter Paper Fan Reading Card');
  assert.equal(doc.querySelector('#fan-title').textContent, 'An unfolded folding fan with decorated ribs and a silk leaf');
  assert.equal(doc.querySelector('#welcome-heading').textContent, 'Welcome');
  assert.match(doc.querySelector('.welcome p').textContent, /mend bamboo ribs and repaint silk leaves/);
  page.close();
});

test('Fold & Flutter card lists three restoration examples', async () => {
  const page = await loadPage({ root: __dirname });
  const doc = page.document;
  const items = [...doc.querySelectorAll('.examples li')];
  assert.equal(items.length, 3);
  assert.match(items[0].textContent, /Bridal lace fan/);
  assert.match(items[1].textContent, /Painted opera fan/);
  assert.match(items[2].textContent, /Child's paper fan/);
  page.close();
});

test('Fold & Flutter card shows studio details and contact', async () => {
  const page = await loadPage({ root: __dirname });
  const doc = page.document;
  const terms = [...doc.querySelectorAll('dt')].map((el) => el.textContent);
  assert.deepEqual(terms, ['Drop-off hours', 'Collection days', 'Consultation cost']);
  assert.match(doc.querySelector('footer').textContent, /studio@example\.com/);
  assert.match(doc.querySelector('footer').textContent, /wheelchair accessible/);
  page.close();
});
