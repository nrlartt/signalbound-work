const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

async function withPage(pageName, fn) {
  const page = await loadPage({ root: __dirname, page: pageName });
  try {
    await fn(page);
  } finally {
    await page.close();
  }
}

test('overview shows bundled counts', async () => {
  await withPage('index.html', async (page) => {
    assert.equal(page.document.getElementById('model-count').textContent, '10');
    assert.equal(page.document.getElementById('complex-count').textContent, '3');
    assert.equal(page.document.getElementById('paper-count').textContent, '6');
  });
});

test('editor draws, deletes, saves and reopens creases', async () => {
  await withPage('editor.html', async (page) => {
    await page.select('#crease-mode', 'mountain');
    await page.click('[data-x="0"][data-y="0"]');
    await page.click('[data-x="1"][data-y="0"]');
    await page.flush();
    assert.equal(page.document.getElementById('mountain-count').textContent, '1');
    assert.equal(page.document.getElementById('valley-count').textContent, '0');

    await page.click('svg#crease-sheet line.mountain');
    await page.flush();
    assert.equal(page.document.getElementById('mountain-count').textContent, '0');

    await page.select('#crease-mode', 'valley');
    await page.click('[data-x="0"][data-y="0"]');
    await page.click('[data-x="0"][data-y="1"]');
    await page.flush();
    assert.equal(page.document.getElementById('valley-count').textContent, '1');

    page.input('#pattern-name', 'Test Pattern');
    await page.click('#save-pattern');
    await page.flush();
    assert.equal(page.document.getElementById('editor-status').textContent, 'Pattern saved.');
    assert.match(page.window.localStorage.getItem('foldline.patterns'), /Test Pattern/);

    const saved = page.document.querySelector('#saved-patterns button.secondary');
    assert.ok(saved);
    await page.click('#saved-patterns button.secondary');
    await page.flush();
    assert.equal(page.document.getElementById('valley-count').textContent, '1');

    await page.click('#saved-patterns button.danger');
    await page.flush();
    assert.equal(page.document.querySelectorAll('#saved-patterns button').length, 0);
  });
});

test('editor rejects an invalid pattern name', async () => {
  await withPage('editor.html', async (page) => {
    page.input('#pattern-name', 'x');
    await page.click('#save-pattern');
    await page.flush();
    assert.equal(page.document.getElementById('editor-status').textContent, 'Enter a pattern name.');
  });
});

test('checker runs Maekawa and Kawasaki and stores the result', async () => {
  await withPage('checker.html', async (page) => {
    page.input('#mountain-input', '3');
    page.input('#valley-input', '1');
    page.input('#angles-input', '90, 90, 90, 90');
    await page.submit('#checker-form', 'button[type="submit"]');
    await page.flush();
    assert.match(page.document.getElementById('maekawa-result').textContent, /passes/);
    assert.match(page.document.getElementById('kawasaki-result').textContent, /passes/);
    const checks = JSON.parse(page.window.localStorage.getItem('foldline.checks'));
    assert.equal(checks.length, 1);
    assert.equal(checks[0].maekawa, true);
    assert.equal(checks[0].kawasaki, true);
  });
});

test('catalogue filters, searches, logs, deletes and charts folds', async () => {
  await withPage('catalogue.html', async (page) => {
    assert.equal(page.document.querySelectorAll('#model-grid .card').length, 10);

    await page.select('#paper-filter', 'tanto-15');
    await page.flush();
    assert.equal(page.document.querySelectorAll('#model-grid .card').length, 2);

    await page.select('#paper-filter', '');
    page.input('#model-search', 'crane');
    await page.flush();
    assert.equal(page.document.querySelectorAll('#model-grid .card').length, 1);
    page.input('#model-search', '');
    await page.flush();

    page.input('#folder-name', 'Paper Crane');
    page.input('#fold-minutes', '12');
    page.input('#fold-neatness', '4');
    await page.submit('#fold-form', 'button[type="submit"]');
    await page.flush();
    assert.equal(page.document.getElementById('catalogue-status').textContent, 'Fold logged.');
    assert.match(page.document.getElementById('fold-list').textContent, /Paper Crane/);
    assert.match(page.document.getElementById('fold-chart').textContent, /Medium 1/);

    await page.click('#fold-list button.danger');
    await page.flush();
    assert.match(page.document.getElementById('fold-list').textContent, /No folds logged yet/);
  });
});

test('catalogue rejects invalid fold input', async () => {
  await withPage('catalogue.html', async (page) => {
    page.input('#folder-name', 'x');
    page.input('#fold-minutes', '0');
    page.input('#fold-neatness', '6');
    await page.submit('#fold-form', 'button[type="submit"]');
    await page.flush();
    assert.equal(page.document.getElementById('catalogue-status').textContent, 'Enter a folder name (2 to 40 characters).');
  });
});
