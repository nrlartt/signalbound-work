const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function text(page, selector) {
  const el = page.document.querySelector(selector);
  assert.ok(el, 'missing element: ' + selector);
  return el.textContent.trim();
}

function clearStorage(page) {
  try {
    page.window.localStorage.clear();
  } catch (error) {
    // Continue if storage is unavailable.
  }
}

test('default recipe calculates exact volumes and updates SVG globe size', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    clearStorage(page);
    await page.flush();

    const recipe = text(page, '#recipe');
    assert.equal(
      recipe,
      'Capacity: 832.4 ml; purified water: 749.2 ml; glycerin: 83.2 ml (9:1); glitter: 1.66 g.'
    );

    const sphere = page.document.querySelector('#globeSphere');
    assert.ok(sphere, 'missing globe sphere');
    assert.equal(sphere.getAttribute('r'), '44.6');

    const diameterError = text(page, '#diameterError');
    assert.equal(diameterError, '');
  } finally {
    page.close();
  }
});

test('out-of-range diameter shows inline alert error and clears recipe', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    clearStorage(page);
    await page.input('#diameter', '31');
    await page.flush();

    const error = page.document.querySelector('#diameterError');
    assert.ok(error, 'missing diameter error');
    assert.equal(error.textContent.trim(), 'Diameter must be between 5 and 30 cm.');
    assert.equal(error.getAttribute('role'), 'alert');

    const recipe = text(page, '#recipe');
    assert.equal(recipe, '');
  } finally {
    page.close();
  }
});

test('changing diameter, comfort ratio, and glitter updates the recipe and globe size', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    clearStorage(page);

    await page.input('#diameter', '10');
    await page.flush();
    await page.input('#comfort', '1');
    await page.flush();
    await page.select('#glitter', 'stars');
    await page.flush();

    const recipe = text(page, '#recipe');
    assert.equal(
      recipe,
      'Capacity: 481.7 ml; purified water: 385.4 ml; glycerin: 96.3 ml (4:1); glitter: 1.93 g.'
    );

    const sphere = page.document.querySelector('#globeSphere');
    assert.equal(sphere.getAttribute('r'), '39');
  } finally {
    page.close();
  }
});

test('save globe form validates scene name and stores the calculated recipe', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    clearStorage(page);
    await page.flush();

    // Invalid: blank scene name shows visible error in a live region.
    await page.input('#sceneName', '');
    await page.submit('#keepGlobeForm', '#saveGlobe');
    await page.flush();

    const statusEl = page.document.querySelector('#status');
    assert.ok(statusEl, 'missing status');
    assert.equal(statusEl.textContent.trim(), 'Scene name must be 2 to 36 characters.');
    assert.equal(statusEl.getAttribute('role'), 'status');

    // Valid: populated scene name saves the globe.
    await page.input('#sceneName', 'Winter village');
    await page.submit('#keepGlobeForm', '#saveGlobe');
    await page.flush();

    assert.equal(statusEl.textContent.trim(), 'Saved Winter village.');
    const list = page.document.querySelector('#globeList');
    assert.ok(list, 'missing globe list');
    const items = list.querySelectorAll('li');
    assert.equal(items.length, 1);
    assert.match(items[0].textContent, /Winter village/);
    assert.match(items[0].textContent, /Capacity: 832\.4 ml/);

    const stored = JSON.parse(page.window.localStorage.getItem('snowlet.globes') || '[]');
    assert.equal(stored.length, 1);
    assert.equal(stored[0].scene, 'Winter village');
    assert.match(stored[0].recipe, /Capacity: 832\.4 ml/);
  } finally {
    page.close();
  }
});

test('saved globes can be searched and removed via the list parent listener', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    clearStorage(page);
    await page.flush();

    // Save two globes.
    await page.input('#sceneName', 'Forest cabin');
    await page.submit('#keepGlobeForm', '#saveGlobe');
    await page.flush();

    await page.input('#diameter', '10');
    await page.flush();
    await page.input('#sceneName', 'Tiny star');
    await page.submit('#keepGlobeForm', '#saveGlobe');
    await page.flush();

    let items = page.document.querySelectorAll('#globeList li');
    assert.equal(items.length, 2);

    // Search filters by scene name.
    await page.input('#searchGlobes', 'forest');
    await page.flush();
    items = page.document.querySelectorAll('#globeList li');
    assert.equal(items.length, 1);
    assert.match(items[0].textContent, /Forest cabin/);

    // Clear search to show all.
    await page.input('#searchGlobes', '');
    await page.flush();
    items = page.document.querySelectorAll('#globeList li');
    assert.equal(items.length, 2);

    // Remove the first visible globe by clicking its remove button.
    const removeButton = page.document.querySelector('#globeList button[data-index="0"]');
    assert.ok(removeButton, 'missing remove button');
    assert.equal(removeButton.textContent.trim(), 'Remove');
    await page.click('#globeList button[data-index="0"]');
    await page.flush();

    items = page.document.querySelectorAll('#globeList li');
    assert.equal(items.length, 1);
    assert.match(items[0].textContent, /Tiny star/);

    const status = text(page, '#status');
    assert.equal(status, 'Removed Forest cabin.');

    const stored = JSON.parse(page.window.localStorage.getItem('snowlet.globes') || '[]');
    assert.equal(stored.length, 1);
    assert.equal(stored[0].scene, 'Tiny star');
  } finally {
    page.close();
  }
});

test('hidden placeholder remove control is hidden and diameter input receives focus', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    assert.equal(page.isHidden('#removeGlobe'), true);

    const diameter = page.document.querySelector('#diameter');
    assert.ok(diameter, 'missing diameter input');
    diameter.focus();
    assert.equal(page.document.activeElement, diameter);
    assert.ok(diameter instanceof page.window.HTMLElement);
  } finally {
    page.close();
  }
});
