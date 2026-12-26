const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadApp(options) {
  const opts = options || {};
  const code = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
  const mod = { exports: {} };
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    Date,
    Math,
    JSON,
    Number,
    String,
    Array,
    Object,
    RegExp,
    isFinite,
    isNaN,
    parseInt,
    parseFloat,
    module: mod,
    exports: mod.exports
  };

  if (opts.withWindow !== false) {
    const winObj = opts.windowObj || {};
    sandbox['window'] = winObj;
  }

  if (opts.documentObj) {
    sandbox['document'] = opts.documentObj;
  }

  if (Object.prototype.hasOwnProperty.call(opts, 'localStorageObj')) {
    sandbox['localStorage'] = opts.localStorageObj;
    if (sandbox['window'] && opts.localStorageObj !== undefined) {
      sandbox['window'].localStorage = opts.localStorageObj;
    }
  }

  vm.runInNewContext(code, sandbox, { filename: 'app.js' });
  if (sandbox['window'] && sandbox['window'].Cipherwave) {
    return sandbox['window'].Cipherwave;
  }
  return mod.exports;
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

test('exports STORAGE_KEY and six schedule slots', () => {
  const api = loadApp();
  assert.equal(api.STORAGE_KEY, 'cipherwave.receptions');
  assert.ok(Array.isArray(api.SCHEDULES));
  assert.equal(api.SCHEDULES.length, 6);
  api.SCHEDULES.forEach((slot) => {
    assert.equal(typeof slot.label, 'string');
    assert.equal(typeof slot.frequencyKHz, 'number');
    assert.equal(typeof slot.weekdayUTC, 'number');
    assert.equal(typeof slot.timeUTC, 'string');
    assert.ok(slot.mode === 'voice' || slot.mode === 'morse');
  });
});

test('isDueToday compares UTC weekday to the provided date', () => {
  const api = loadApp();
  const d = new Date('2026-05-10T12:00:00Z');
  const day = d.getUTCDay();
  assert.equal(api.isDueToday(day, d), true);
  assert.equal(api.isDueToday((day + 1) % 7, d), false);
});

test('validateReception rejects invalid input with friendly errors', () => {
  const api = loadApp();
  assert.deepEqual(
    plain(api.validateReception({ station: 'A', frequency: 5000, strength: 3, groups: 1 })),
    { ok: false, error: 'Enter a station label.' }
  );
  assert.deepEqual(
    plain(api.validateReception({ station: 'Station K-12', frequency: 200, strength: 3, groups: 1 })),
    { ok: false, error: 'Enter 3000 to 30000 kHz.' }
  );
  assert.deepEqual(
    plain(api.validateReception({ station: 'Station K-12', frequency: 5000, strength: 0, groups: 1 })),
    { ok: false, error: 'Enter signal strength from 1 to 5.' }
  );
  assert.deepEqual(
    plain(api.validateReception({ station: 'Station K-12', frequency: 5000, strength: 3, groups: 0 })),
    { ok: false, error: 'Enter 1 to 200 groups.' }
  );
});

test('validateReception accepts valid input and normalizes values', () => {
  const api = loadApp();
  const res = api.validateReception({
    station: '  Station K-12  ',
    frequency: '4625',
    strength: '4',
    groups: '12',
    notes: ' clear signal '
  });
  assert.equal(res.ok, true);
  assert.equal(res.value.station, 'Station K-12');
  assert.equal(res.value.frequency, 4625);
  assert.equal(res.value.strength, 4);
  assert.equal(res.value.groups, 12);
  assert.equal(res.value.notes, 'clear signal');
  assert.equal(typeof res.value.id, 'string');
  assert.equal(typeof res.value.createdAt, 'string');
});

test('shiftDigit shifts backward by key and wraps 0-9', () => {
  const api = loadApp();
  assert.equal(api.shiftDigit('0', 1), '9');
  assert.equal(api.shiftDigit('1', 1), '0');
  assert.equal(api.shiftDigit('5', 3), '2');
  assert.equal(api.shiftDigit('2', 5), '7');
  assert.equal(api.shiftDigit('9', 0), '9');
});

test('decodeGroups maps shifted digit pairs to letters/spaces and rejects invalid input', () => {
  const api = loadApp();

  // key 1: "12 23" -> shift back by 1 => "01 12" => A L
  const res = api.decodeGroups('12 23', 1);
  assert.equal(res.ok, true);
  assert.equal(res.output, 'AL');

  // 00 maps to space
  const spaceRes = api.decodeGroups('00', 0);
  assert.equal(spaceRes.ok, true);
  assert.equal(spaceRes.output, ' ');

  // invalid characters
  assert.deepEqual(plain(api.decodeGroups('12 AB', 1)), { ok: false, error: 'Use digits and spaces only.' });
  assert.deepEqual(plain(api.decodeGroups('12-34', 1)), { ok: false, error: 'Use digits and spaces only.' });
});

test('loadReceptions and saveReceptions are resilient when localStorage is unavailable', () => {
  const api = loadApp({ withWindow: true });
  assert.deepEqual(plain(api.loadReceptions()), []);
  assert.doesNotThrow(() => {
    api.saveReceptions([{ id: 'r1', station: 'Test', frequency: 5000, strength: 3, groups: 1, notes: '', createdAt: '2026-01-01T00:00:00Z' }]);
  });
  assert.deepEqual(plain(api.loadReceptions()), []);
});

test('loadReceptions and saveReceptions handle broken storage gracefully', () => {
  const broken = {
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
  const api = loadApp({ withWindow: true, localStorageObj: broken });
  assert.deepEqual(plain(api.loadReceptions()), []);
  assert.doesNotThrow(() => {
    api.saveReceptions([{ id: 'r2', station: 'Broken', frequency: 7000, strength: 2, groups: 5, notes: '', createdAt: '2026-01-01T00:00:00Z' }]);
  });
});

test('saveReceptions and loadReceptions round-trip when storage is available', () => {
  const store = new Map();
  const localStorageStub = {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    }
  };
  const api = loadApp({ withWindow: true, localStorageObj: localStorageStub });
  const list = [
    {
      id: 'r1',
      station: 'Station K-12',
      frequency: 4625,
      strength: 4,
      groups: 10,
      notes: 'clear',
      createdAt: '2026-01-01T00:00:00Z'
    }
  ];
  api.saveReceptions(list);
  const loaded = api.loadReceptions();
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].id, 'r1');
  assert.equal(loaded[0].station, 'Station K-12');
  assert.equal(loaded[0].frequency, 4625);
  assert.equal(loaded[0].strength, 4);
  assert.equal(loaded[0].groups, 10);
  assert.equal(loaded[0].notes, 'clear');
});
