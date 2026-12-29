const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('renders the pocket observatory collection', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const document = page.document;

    assert.equal(
      document.querySelector('header h1').textContent,
      'Pocket Observatory Matchbox Label Collection'
    );
    assert.match(
      document.querySelector('header p').textContent,
      /fictional archive of illustrated matchbox labels/
    );

    const cards = document.querySelectorAll('section.cards article.card');
    assert.equal(cards.length, 3);
    assert.deepEqual(
      Array.from(cards).map((card) => card.querySelector('h2').textContent),
      ['Lighthouse Beneath Stars', 'Red Fox Among Ferns', 'Sailing Boat on Waves']
    );

    assert.equal(document.querySelector('svg[aria-labelledby="t1"] title').textContent, 'A lighthouse beneath stars');
    assert.equal(document.querySelector('svg[aria-labelledby="t2"] title').textContent, 'A red fox among ferns');
    assert.equal(document.querySelector('svg[aria-labelledby="t3"] title').textContent, 'A sailing boat on waves');

    assert.equal(document.querySelector('section.storage h2').textContent, 'Storing Paper Labels');
    assert.match(
      document.querySelector('section.storage p').textContent,
      /away from direct sunlight and moisture/
    );

    assert.match(
      document.querySelector('footer p').textContent,
      /fictional collection created for demonstration purposes/
    );
  } finally {
    page.close();
  }
});
