const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('Geode Lanterns poster renders the required content', async () => {
  const page = await loadPage({ root: __dirname });
  const document = page.document;

  assert.equal(document.title, 'Geode Lanterns: A Little Mineral Cabinet');
  assert.match(document.querySelector('meta[name="description"]').getAttribute('content'), /fictional mineral cabinet/i);
  assert.equal(document.querySelector('header h1').textContent, 'Geode Lanterns: A Little Mineral Cabinet');
  assert.match(document.querySelector('header p').textContent, /fictional cabinet of split geodes/i);

  const minerals = document.querySelectorAll('main .minerals .mineral');
  assert.equal(minerals.length, 4);

  const expectedTitles = [
    'Amethyst geode illustration',
    'Agate geode illustration',
    'Citrine geode illustration',
    'Celestine geode illustration'
  ];
  const svgTitles = Array.from(document.querySelectorAll('main .mineral svg title')).map((node) => node.textContent);
  assert.deepEqual(svgTitles, expectedTitles);

  const descriptions = Array.from(document.querySelectorAll('main .mineral p')).map((node) => node.textContent);
  assert.equal(descriptions.length, 4);
  assert.match(descriptions[0], /violet crystals/i);
  assert.match(descriptions[1], /banded rings/i);
  assert.match(descriptions[2], /amber points/i);
  assert.match(descriptions[3], /pale blue crystals/i);

  const rows = document.querySelectorAll('main .cabinet-details table tbody tr');
  assert.equal(rows.length, 2);
  assert.match(document.querySelector('main .cabinet-details table caption').textContent, /Fictional display information/i);
  assert.match(document.querySelector('main .cabinet-details table tbody tr:first-child th').textContent, /Display shelf/i);
  assert.match(document.querySelector('main .cabinet-details table tbody tr:first-child td').textContent, /Upper east cabinet, shelf three/i);
  assert.match(document.querySelector('main .cabinet-details table tbody tr:last-child th').textContent, /Viewing hours/i);
  assert.match(document.querySelector('main .cabinet-details table tbody tr:last-child td').textContent, /Tuesday to Sunday, 10:00 to 16:00/i);

  assert.equal(document.querySelector('footer p').textContent, 'Please look without touching the specimens.');
  assert.equal(document.querySelector('link[rel="stylesheet"]').getAttribute('href'), 'css/geode.css');

  page.close();
});
