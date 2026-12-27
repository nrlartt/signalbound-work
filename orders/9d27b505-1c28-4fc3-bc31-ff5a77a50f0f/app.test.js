const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');
const FlakeAtlas = require('./app.js');

function makeLocalStorage() {
  const data = new Map();
  return {
    getItem(key) {
      return data.has(String(key)) ? data.get(String(key)) : null;
    },
    setItem(key, value) {
      data.set(String(key), String(value));
    },
    removeItem(key) {
      data.delete(String(key));
    }
  };
}

test('exports the agreed FlakeAtlas API and fixed shape data', () => {
  assert.equal(typeof FlakeAtlas.init, 'function');
  assert.equal(typeof FlakeAtlas.createStore, 'function');
  assert.equal(typeof FlakeAtlas.validatePlace, 'function');
  assert.equal(typeof FlakeAtlas.validateTemp, 'function');
  assert.equal(typeof FlakeAtlas.validateWidth, 'function');
  assert.equal(typeof FlakeAtlas.validateScale, 'function');
  assert.equal(typeof FlakeAtlas.computeRealWidth, 'function');
  assert.equal(typeof FlakeAtlas.formatMm, 'function');
  assert.equal(typeof FlakeAtlas.mostCommonShape, 'function');
  assert.ok(Array.isArray(FlakeAtlas.SHAPES));
  assert.ok(Array.isArray(FlakeAtlas.FAMILIES));
  assert.equal(FlakeAtlas.SHAPES.length, 6);

  const expected = [
    { id: 'stellar-dendrite', label: 'Stellar dendrite', family: 'branched' },
    { id: 'plate', label: 'Plate', family: 'flat' },
    { id: 'column', label: 'Column', family: 'long' },
    { id: 'needle', label: 'Needle', family: 'long' },
    { id: 'capped-column', label: 'Capped column', family: 'long' },
    { id: 'irregular', label: 'Irregular', family: 'irregular' }
  ];
  expected.forEach((shape, index) => {
    const actual = FlakeAtlas.SHAPES[index];
    assert.equal(actual.id, shape.id);
    assert.equal(actual.label, shape.label);
    assert.equal(actual.family, shape.family);
    assert.equal(typeof actual.svg, 'string');
    assert.match(actual.svg, /<svg[\s>]/);
  });

  const familyIds = FlakeAtlas.FAMILIES.map((f) => f.id);
  assert.deepEqual(familyIds, ['all', 'branched', 'flat', 'long', 'irregular']);
});

test('validates place, temperature, width and scale with the agreed messages', () => {
  assert.deepEqual(FlakeAtlas.validatePlace('  Lake Shore  '), { ok: true, value: 'Lake Shore' });
  assert.deepEqual(FlakeAtlas.validatePlace('A'), { ok: false, error: 'Enter a place.' });
  assert.deepEqual(FlakeAtlas.validatePlace('x'.repeat(41)), { ok: false, error: 'Enter a place.' });

  assert.deepEqual(FlakeAtlas.validateTemp('-40'), { ok: true, value: -40 });
  assert.deepEqual(FlakeAtlas.validateTemp('5'), { ok: true, value: 5 });
  assert.deepEqual(FlakeAtlas.validateTemp('-12.5'), { ok: true, value: -12.5 });
  assert.deepEqual(FlakeAtlas.validateTemp('-41'), { ok: false, error: 'Enter -40 to 5 C.' });
  assert.deepEqual(FlakeAtlas.validateTemp('5.1'), { ok: false, error: 'Enter -40 to 5 C.' });
  assert.deepEqual(FlakeAtlas.validateTemp('cold'), { ok: false, error: 'Enter -40 to 5 C.' });

  assert.deepEqual(FlakeAtlas.validateWidth('0.1'), { ok: true, value: 0.1 });
  assert.deepEqual(FlakeAtlas.validateWidth('15'), { ok: true, value: 15 });
  assert.deepEqual(FlakeAtlas.validateWidth('0.09'), { ok: false, error: 'Enter 0.1 to 15 mm.' });
  assert.deepEqual(FlakeAtlas.validateWidth('15.01'), { ok: false, error: 'Enter 0.1 to 15 mm.' });

  assert.deepEqual(FlakeAtlas.validateScale('1'), { ok: true, value: 1 });
  assert.deepEqual(FlakeAtlas.validateScale('100'), { ok: true, value: 100 });
  assert.deepEqual(FlakeAtlas.validateScale('0'), { ok: false, error: 'Enter 1 to 100.' });
  assert.deepEqual(FlakeAtlas.validateScale('101'), { ok: false, error: 'Enter 1 to 100.' });
  assert.deepEqual(FlakeAtlas.validateScale(''), { ok: false, error: 'Enter 1 to 100.' });
});

test('computes and formats real crystal width', () => {
  assert.equal(FlakeAtlas.computeRealWidth(10, 4), 2.5);
  assert.equal(FlakeAtlas.computeRealWidth(3, 2), 1.5);
  assert.equal(FlakeAtlas.formatMm(2.5), '2.50');
  assert.equal(FlakeAtlas.formatMm(1.234), '1.23');
  assert.equal(FlakeAtlas.formatMm(1.235), '1.24');
  assert.equal(FlakeAtlas.formatMm(0), '0.00');
});

test('finds the most common shape and returns null when there are no sightings', () => {
  assert.equal(FlakeAtlas.mostCommonShape([]), null);
  assert.equal(FlakeAtlas.mostCommonShape(null), null);

  const sightings = [
    { id: '1', place: 'A', date: '2026-01-01', tempC: -5, shape: 'plate', widthMm: 2 },
    { id: '2', place: 'B', date: '2026-01-02', tempC: -4, shape: 'needle', widthMm: 1 },
    { id: '3', place: 'C', date: '2026-01-03', tempC: -3, shape: 'plate', widthMm: 3 }
  ];
  assert.deepEqual(FlakeAtlas.mostCommonShape(sightings), { id: 'plate', label: 'Plate', count: 2 });
});

test('store loads, adds, removes and resets sightings using the storage key', () => {
  const original = globalThis.localStorage;
  const fake = makeLocalStorage();
  globalThis.localStorage = fake;
  try {
    const store = FlakeAtlas.createStore('flake.sightings');
    assert.deepEqual(store.load(), []);

    const first = { id: 's1', place: 'Field', date: '2026-02-01', tempC: -2, shape: 'plate', widthMm: 1.2 };
    const second = { id: 's2', place: 'Hill', date: '2026-02-02', tempC: -8, shape: 'needle', widthMm: 0.8 };
    store.add(first);
    const afterSecond = store.add(second);
    assert.equal(afterSecond.length, 2);
    assert.equal(afterSecond[1].id, 's2');

    const raw = fake.getItem('flake.sightings');
    assert.equal(typeof raw, 'string');
    const parsed = JSON.parse(raw);
    assert.equal(parsed.length, 2);
    assert.equal(parsed[0].place, 'Field');

    const afterRemove = store.remove('s1');
    assert.deepEqual(afterRemove.map((s) => s.id), ['s2']);

    store.reset();
    assert.deepEqual(store.load(), []);
    assert.equal(fake.getItem('flake.sightings'), '[]');
  } finally {
    if (original === undefined) {
      delete globalThis.localStorage;
    } else {
      globalThis.localStorage = original;
    }
  }
});

test('store falls back to memory when localStorage is unavailable', () => {
  const original = globalThis.localStorage;
  globalThis.localStorage = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('blocked');
    },
    removeItem() {
      throw new Error('blocked');
    }
  };
  try {
    const store = FlakeAtlas.createStore('flake.sightings');
    const saved = store.add({ id: 'm1', place: 'Porch', date: '2026-01-10', tempC: -1, shape: 'irregular', widthMm: 2 });
    assert.equal(saved.length, 1);
    assert.equal(store.load()[0].place, 'Porch');
    store.reset();
    assert.deepEqual(store.load(), []);
  } finally {
    if (original === undefined) {
      delete globalThis.localStorage;
    } else {
      globalThis.localStorage = original;
    }
  }
});

test('DOM: logs a sighting, updates totals, filters guide, and deletes a row', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const guide = page.document.getElementById('shape-guide');
    assert.ok(guide);
    assert.equal(guide.querySelectorAll('.shape-card').length, 6);

    await page.select('#shape-family-filter', 'long');
    await page.flush();
    const longCards = page.document.getElementById('shape-guide').querySelectorAll('.shape-card');
    assert.equal(longCards.length, 3);

    await page.select('#shape-family-filter', 'all');
    await page.flush();

    await page.input('#place', 'Frost Park');
    await page.input('#sighting-date', '2026-02-14');
    await page.input('#temp-c', '-6');
    await page.select('#shape-select', 'plate');
    await page.input('#width-mm', '2.4');
    await page.click('#sighting-form button[type="submit"]');
    await page.flush();

    assert.equal(page.document.getElementById('sighting-total').textContent, '1');
    assert.match(page.document.getElementById('most-common-shape').textContent, /Plate/);
    assert.match(page.document.getElementById('form-status').textContent, /Sighting logged/);

    const list = page.document.getElementById('sighting-list');
    assert.match(list.textContent, /Frost Park/);
    assert.match(list.textContent, /Plate/);
    assert.match(list.textContent, /2\.40 mm/);

    await page.input('#place', 'River Bench');
    await page.input('#sighting-date', '2026-02-15');
    await page.input('#temp-c', '-3');
    await page.select('#shape-select', 'needle');
    await page.input('#width-mm', '1.1');
    await page.click('#sighting-form button[type="submit"]');
    await page.flush();

    assert.equal(page.document.getElementById('sighting-total').textContent, '2');
    await page.select('#sighting-filter', 'needle');
    await page.flush();
    const filteredRows = page.document.getElementById('sighting-list').querySelectorAll('.sighting-row');
    assert.equal(filteredRows.length, 1);
    assert.match(page.document.getElementById('sighting-list').textContent, /River Bench/);

    await page.select('#sighting-filter', 'all');
    await page.flush();

    const deleteButton = page.document.querySelector('.delete-sighting');
    assert.ok(deleteButton);
    await page.click('.delete-sighting');
    await page.flush();

    assert.equal(page.document.getElementById('sighting-total').textContent, '1');
    assert.match(page.document.getElementById('form-status').textContent, /Sighting removed/);
  } finally {
    await page.close();
  }
});

test('DOM: shows validation errors and computes size estimate', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('#sighting-form button[type="submit"]');
    await page.flush();

    assert.equal(page.document.getElementById('place-error').textContent, 'Enter a place.');
    assert.equal(page.document.getElementById('temp-error').textContent, 'Enter -40 to 5 C.');
    assert.equal(page.document.getElementById('width-error').textContent, 'Enter 0.1 to 15 mm.');
    assert.match(page.document.getElementById('form-status').textContent, /Please fix/);

    await page.input('#photo-width', '12');
    await page.input('#scale-factor', '4');
    await page.click('#size-form button[type="submit"]');
    await page.flush();

    assert.equal(page.document.getElementById('size-error').textContent, '');
    assert.equal(page.document.getElementById('size-result').textContent, '3.00 mm');

    await page.input('#photo-width', '10');
    await page.input('#scale-factor', '101');
    await page.click('#size-form button[type="submit"]');
    await page.flush();

    assert.equal(page.document.getElementById('size-error').textContent, 'Enter 1 to 100.');
    assert.equal(page.document.getElementById('size-result').textContent, '');
  } finally {
    await page.close();
  }
});
