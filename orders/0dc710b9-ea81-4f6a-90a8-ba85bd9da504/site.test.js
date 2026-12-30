const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('Ferrotype card renders its required content', async () => {
  const page = await loadPage({ root: __dirname });

  assert.equal(page.document.title, 'Ferrotype Tintype Portrait Studio Card');
  assert.ok(page.document.querySelector('header.card-header h1#studio-title'));
  assert.equal(page.document.querySelector('header.card-header h1#studio-title').textContent, 'Ferrotype Tintype Portrait Studio');
  assert.equal(page.document.querySelectorAll('figure.portrait').length, 3);
  assert.equal(page.document.querySelectorAll('figure.portrait svg.tintype').length, 3);
  assert.equal(page.document.querySelectorAll('figure.portrait figcaption').length, 3);
  assert.ok(page.document.querySelector('section.sittings ul.price-list'));
  assert.match(page.document.body.textContent, /20 minutes, \$180/);
  assert.match(page.document.body.textContent, /45 minutes, \$320/);
  assert.match(page.document.body.textContent, /75 minutes, \$520/);
  assert.ok(page.document.querySelector('footer.card-footer address'));
  assert.match(page.document.querySelector('footer.card-footer address').textContent, /14 Copper Lane/);
  assert.match(page.document.body.textContent, /Sittings are by appointment\./);

  page.close();
});
