const test = require('node:test');
const assert = require('node:assert/strict');

function makeLocalStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(String(key)) ? store.get(String(key)) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(String(key));
    },
    clear() {
      store.clear();
    },
    _store: store
  };
}

// Provide localStorage before loading the app module so storage functions can run in Node.
globalThis.localStorage = makeLocalStorage();
const Kelpline = require('./app.js');

test('exports the Kelpline namespace and storage key', () => {
  assert.equal(typeof Kelpline, 'object');
  assert.equal(Kelpline.STORAGE_KEY, 'kelpline.inspections');
});

test('defines six buoys with required fields and known statuses', () => {
  assert.ok(Array.isArray(Kelpline.BUOYS));
  assert.equal(Kelpline.BUOYS.length, 6);
  const ids = new Set();
  const allowed = new Set(['Seeded', 'Growing', 'Ready', 'Fallow']);
  Kelpline.BUOYS.forEach((b) => {
    assert.equal(typeof b.id, 'string');
    assert.equal(typeof b.label, 'string');
    assert.match(b.label, /Buoy K-\d/);
    assert.equal(typeof b.depthM, 'number');
    assert.ok(b.depthM > 0);
    assert.equal(typeof b.lineCount, 'number');
    assert.ok(b.lineCount > 0);
    assert.ok(allowed.has(b.status), 'status should be a known farm status');
    assert.ok(!ids.has(b.id), 'buoy ids should be unique');
    ids.add(b.id);
  });
});

test('validateBladeLength accepts 0-300 and rejects invalid values with the specified message', () => {
  const okZero = Kelpline.validateBladeLength(0);
  assert.deepEqual(okZero, { ok: true, value: 0 });

  const okMax = Kelpline.validateBladeLength(300);
  assert.deepEqual(okMax, { ok: true, value: 300 });

  const okMid = Kelpline.validateBladeLength('45.5');
  assert.equal(okMid.ok, true);
  assert.equal(okMid.value, 45.5);

  const badCases = ['', null, undefined, -1, 301, 'abc', NaN, Infinity];
  badCases.forEach((input) => {
    const result = Kelpline.validateBladeLength(input);
    assert.equal(result.ok, false, 'expected invalid for ' + String(input));
    assert.equal(result.message, 'Enter 0 to 300 cm.');
  });
});

test('validateTempC accepts -2 to 30 and rejects invalid values with the specified message', () => {
  const okMin = Kelpline.validateTempC(-2);
  assert.deepEqual(okMin, { ok: true, value: -2 });

  const okMax = Kelpline.validateTempC(30);
  assert.deepEqual(okMax, { ok: true, value: 30 });

  const okMid = Kelpline.validateTempC('12.5');
  assert.equal(okMid.ok, true);
  assert.equal(okMid.value, 12.5);

  const badCases = ['', null, undefined, -2.1, 31, 'warm', NaN, Infinity];
  badCases.forEach((input) => {
    const result = Kelpline.validateTempC(input);
    assert.equal(result.ok, false, 'expected invalid for ' + String(input));
    assert.equal(result.message, 'Enter -2 to 30 C.');
  });
});

test('estimateHarvestKg multiplies yield per metre by line length and line count', () => {
  assert.equal(Kelpline.estimateHarvestKg(2, 12, 8), 192);
  assert.equal(Kelpline.estimateHarvestKg(0.5, 10, 6), 30);
  // Fractional example: 1.5 kg/m * 15 m * 10 lines = 225 kg
  assert.equal(Kelpline.estimateHarvestKg(1.5, 15, 10), 225);
  // Smallest/base-style check: 0.1 * 1 * 1 = 0.1
  assert.equal(Kelpline.estimateHarvestKg(0.1, 1, 1), 0.1);
});

test('formatKg formats numbers to one decimal place', () => {
  assert.equal(Kelpline.formatKg(0), '0.0');
  assert.equal(Kelpline.formatKg(192), '192.0');
  assert.equal(Kelpline.formatKg(12.34), '12.3');
  assert.equal(Kelpline.formatKg(12.35), '12.4');
  assert.equal(Kelpline.formatKg(0.1), '0.1');
  assert.equal(Kelpline.formatKg(NaN), '0.0');
  assert.equal(Kelpline.formatKg(Infinity), '0.0');
});

test('saveInspections persists to the exact localStorage key and loadInspections reads it back', () => {
  globalThis.localStorage = makeLocalStorage();
  const records = [
    { id: 'i1', buoyId: 'k1', date: '2026-04-01', bladeCm: 42, tempC: 8, notes: 'First check' },
    { id: 'i2', buoyId: 'k3', date: '2026-04-10', bladeCm: 120, tempC: 10.5, notes: '' }
  ];

  Kelpline.saveInspections(records);

  const raw = globalThis.localStorage.getItem('kelpline.inspections');
  assert.equal(typeof raw, 'string');
  const parsed = JSON.parse(raw);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].buoyId, 'k1');
  assert.equal(parsed[1].notes, '');

  const loaded = Kelpline.loadInspections();
  assert.equal(loaded.length, 2);
  assert.equal(loaded[0].id, 'i1');
  assert.equal(loaded[0].buoyId, 'k1');
  assert.equal(loaded[0].date, '2026-04-01');
  assert.equal(loaded[0].bladeCm, 42);
  assert.equal(loaded[0].tempC, 8);
  assert.equal(loaded[0].notes, 'First check');
  assert.equal(loaded[1].id, 'i2');
  assert.equal(loaded[1].bladeCm, 120);
});

test('loadInspections returns [] for missing, bad JSON, or non-array storage data', () => {
  globalThis.localStorage = makeLocalStorage();
  assert.deepEqual(Kelpline.loadInspections(), []);

  globalThis.localStorage.setItem('kelpline.inspections', '{not json');
  assert.deepEqual(Kelpline.loadInspections(), []);

  globalThis.localStorage.setItem('kelpline.inspections', JSON.stringify({ buoyId: 'k1' }));
  assert.deepEqual(Kelpline.loadInspections(), []);

  globalThis.localStorage.setItem('kelpline.inspections', JSON.stringify([null, 42, { buoyId: 'k2', date: '2026-05-01', bladeCm: 50, tempC: 9, notes: 'ok' }]));
  const loaded = Kelpline.loadInspections();
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].buoyId, 'k2');
  assert.equal(loaded[0].bladeCm, 50);
});

test('saveInspections is a no-throw no-op when storage is unavailable and loadInspections returns []', () => {
  const original = globalThis.localStorage;
  delete globalThis.localStorage;
  try {
    assert.doesNotThrow(() => {
      Kelpline.saveInspections([{ id: 'x', buoyId: 'k1', date: '2026-01-01', bladeCm: 10, tempC: 5, notes: '' }]);
    });
    const loaded = Kelpline.loadInspections();
    assert.deepEqual(loaded, []);
  } finally {
    globalThis.localStorage = original;
  }
});

test('latestBladeByBuoy returns the latest blade length per buoy by date then entry order', () => {
  const inspections = [
    { id: 'a', buoyId: 'k1', date: '2026-04-01', bladeCm: 30, tempC: 7, notes: '' },
    { id: 'b', buoyId: 'k1', date: '2026-04-15', bladeCm: 55, tempC: 8, notes: '' },
    { id: 'c', buoyId: 'k2', date: '2026-04-10', bladeCm: 20, tempC: 7, notes: '' },
    { id: 'd', buoyId: 'k2', date: '2026-04-10', bladeCm: 25, tempC: 8, notes: 'later same day' },
    { id: 'e', buoyId: 'k3', date: '2026-03-01', bladeCm: 10, tempC: 6, notes: '' }
  ];

  const latest = Kelpline.latestBladeByBuoy(inspections);
  assert.deepEqual(latest, {
    k1: 55,
    k2: 25,
    k3: 10
  });

  assert.deepEqual(Kelpline.latestBladeByBuoy([]), {});
  assert.deepEqual(Kelpline.latestBladeByBuoy(null), {});
});

test('safeStorage returns localStorage when available and null when unavailable', () => {
  globalThis.localStorage = makeLocalStorage();
  assert.equal(Kelpline.safeStorage(), globalThis.localStorage);

  const original = globalThis.localStorage;
  delete globalThis.localStorage;
  try {
    assert.equal(Kelpline.safeStorage(), null);
  } finally {
    globalThis.localStorage = original;
  }
});
