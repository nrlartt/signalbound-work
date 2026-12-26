const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('calculator shows default results and updates when inputs change', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    assert.equal(page.document.querySelector('#figure-travel').textContent, '14.40');
    assert.equal(page.document.querySelector('#rise-angle').textContent, '180');
    assert.equal(page.document.querySelector('#spring-cycles').textContent, '4');

    await page.input('#cam-lift', '10');
    await page.input('#cam-side-arm', '20');
    await page.input('#figure-side-arm', '50');
    await page.input('#spring-turns', '10');
    await page.input('#rotations-per-turn', '1.5');

    assert.equal(page.document.querySelector('#figure-travel').textContent, '25.00');
    assert.equal(page.document.querySelector('#rise-angle').textContent, '180');
    assert.equal(page.document.querySelector('#spring-cycles').textContent, '15');

    const leverText = page.document.querySelector('#lever-diagram').textContent;
    assert.match(leverText, /cam side 20 mm/);
    assert.match(leverText, /figure side 50 mm/);
  } finally {
    page.close();
  }
});

test('cam type selection updates rise angle and draws snail drop marker', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.select('#cam-type', 'snail');
    assert.equal(page.document.querySelector('#rise-angle').textContent, '360');
    const snailSvgText = page.document.querySelector('#cam-profile').textContent;
    assert.match(snailSvgText, /drop/);
    assert.match(snailSvgText, /lift/);

    await page.select('#cam-type', 'heart');
    assert.equal(page.document.querySelector('#rise-angle').textContent, '180');

    await page.select('#cam-type', 'eccentric');
    assert.equal(page.document.querySelector('#rise-angle').textContent, '180');
  } finally {
    page.close();
  }
});

test('save figure validates name, stores entries, filters by cam type, and deletes via delegation', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const alerts = [];
    let promptValue = '';
    page.window.prompt = () => promptValue;
    page.window.alert = (msg) => { alerts.push(String(msg)); };

    // invalid name shows error and does not save
    await page.click('#save-figure');
    assert.deepEqual(alerts, ['Enter a figure name.']);
    assert.equal(page.document.querySelectorAll('#figure-list li').length, 0);
    assert.equal(page.isHidden('#log-empty'), false);

    // save a valid figure with default eccentric settings
    promptValue = 'Nodding Bird';
    await page.click('#save-figure');
    let items = page.document.querySelectorAll('#figure-list li');
    assert.equal(items.length, 1);
    assert.match(items[0].textContent, /Nodding Bird/);
    assert.match(items[0].textContent, /eccentric/);
    assert.match(items[0].textContent, /lift 6/);
    assert.match(items[0].textContent, /travel 14\.40/);
    assert.equal(page.isHidden('#log-empty'), true);

    // change cam type and save another figure
    await page.select('#cam-type', 'snail');
    await page.input('#cam-lift', '9');
    promptValue = 'Snail Drummer';
    await page.click('#save-figure');
    items = page.document.querySelectorAll('#figure-list li');
    assert.equal(items.length, 2);

    // filter by cam type
    await page.select('#filter-type', 'snail');
    items = page.document.querySelectorAll('#figure-list li');
    assert.equal(items.length, 1);
    assert.match(items[0].textContent, /Snail Drummer/);
    assert.match(items[0].textContent, /snail/);
    assert.match(items[0].textContent, /lift 9/);

    await page.select('#filter-type', 'eccentric');
    items = page.document.querySelectorAll('#figure-list li');
    assert.equal(items.length, 1);
    assert.match(items[0].textContent, /Nodding Bird/);

    // delete the filtered entry via the rendered Delete button (delegation on list)
    await page.click('.delete-figure');
    items = page.document.querySelectorAll('#figure-list li');
    assert.equal(items.length, 0);

    await page.select('#filter-type', 'all');
    items = page.document.querySelectorAll('#figure-list li');
    assert.equal(items.length, 1);
    assert.match(items[0].textContent, /Snail Drummer/);
  } finally {
    page.close();
  }
});
