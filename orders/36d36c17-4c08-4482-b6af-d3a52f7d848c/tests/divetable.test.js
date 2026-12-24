const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const DiveTable = require(path.join(__dirname, '..', 'app.js'));

function makeStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    _store: store
  };
}

function withStorage(storage, fn) {
  const prev = globalThis.localStorage;
  globalThis.localStorage = storage;
  try {
    return fn();
  } finally {
    if (prev === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prev;
  }
}

test('tables expose the embedded NDL table and gas mixes', () => {
  const { NDL_TABLE, GAS_MIXES } = DiveTable.tables;
  assert.ok(Array.isArray(NDL_TABLE));
  assert.ok(NDL_TABLE.length >= 10);
  assert.deepEqual(NDL_TABLE[0], { depth: 6, ndl: 240 });
  assert.deepEqual(NDL_TABLE[NDL_TABLE.length - 1], { depth: 40, ndl: 20 });
  assert.deepEqual(GAS_MIXES.map((g) => g.id), ['air', 'ean32', 'ean36']);
  assert.equal(GAS_MIXES[0].o2, 21);
  assert.equal(GAS_MIXES[1].o2, 32);
  assert.equal(GAS_MIXES[2].o2, 36);
});

test('ndlForDepth returns exact table values and interpolates between rows', () => {
  const { ndlForDepth } = DiveTable.calc;
  assert.equal(ndlForDepth(6), 240);
  assert.equal(ndlForDepth(18), 72);
  assert.equal(ndlForDepth(40), 20);
  // midpoint between 18 m (72) and 21 m (55) -> 63.5 rounds to 64
  assert.equal(ndlForDepth(19.5), 64);
  // clamped below and above the table
  assert.equal(ndlForDepth(3), 240);
  assert.equal(ndlForDepth(60), 20);
  assert.equal(ndlForDepth(NaN), 0);
});

test('modForMix computes 1.4 bar PO2 maximum operating depth', () => {
  const { modForMix } = DiveTable.calc;
  // (1.4 / 0.21 - 1) * 10 = 56.67 -> 56.7
  assert.equal(modForMix(21), 56.7);
  // (1.4 / 0.32 - 1) * 10 = 33.75 -> 33.8
  assert.equal(modForMix(32), 33.8);
  // (1.4 / 0.36 - 1) * 10 = 28.89 -> 28.9
  assert.equal(modForMix(36), 28.9);
  assert.equal(modForMix(0), 0);
});

test('safetyStop is 3 minutes at 5 metres', () => {
  assert.deepEqual(DiveTable.calc.safetyStop(), { minutes: 3, depthMeters: 5 });
});

test('evaluate validates ranges and reports field errors', () => {
  const { evaluate } = DiveTable.calc;
  const bad = evaluate({ depth: 4, bottomTime: 200, gasId: 'air', surfaceInterval: 300 });
  assert.equal(bad.ok, false);
  assert.equal(bad.errors.depth, 'Enter 6 to 40 metres.');
  assert.equal(bad.errors.bottomTime, 'Enter 5 to 120 minutes.');
  assert.equal(bad.errors.surfaceInterval, 'Enter 0 to 240 minutes.');
  assert.equal(bad.ndl, 0);
  assert.equal(bad.margin, 0);
});

test('evaluate classifies safe, near and exceeding NDL', () => {
  const { evaluate } = DiveTable.calc;
  const safe = evaluate({ depth: 18, bottomTime: 40, gasId: 'air', surfaceInterval: 60 });
  assert.equal(safe.ok, true);
  assert.equal(safe.ndl, 72);
  assert.equal(safe.margin, 32);
  assert.equal(safe.status, 'safe');
  assert.equal(safe.statusLabel, 'Safe');
  assert.equal(safe.mod, 56.7);
  assert.deepEqual(safe.stop, { minutes: 3, depthMeters: 5 });

  const near = evaluate({ depth: 18, bottomTime: 70, gasId: 'ean32', surfaceInterval: 0 });
  assert.equal(near.ok, true);
  assert.equal(near.margin, 2);
  assert.equal(near.status, 'near');
  assert.equal(near.statusLabel, 'Near NDL');
  assert.equal(near.mod, 33.8);

  const exceeds = evaluate({ depth: 30, bottomTime: 45, gasId: 'air', surfaceInterval: 0 });
  assert.equal(exceeds.ok, true);
  assert.equal(exceeds.ndl, 32);
  assert.equal(exceeds.margin, -13);
  assert.equal(exceeds.status, 'exceeds');
  assert.equal(exceeds.statusLabel, 'Exceeds NDL \u2014 shorten dive');
});

test('buildProfile produces a descent, bottom, safety stop and ascent', () => {
  const { buildProfile } = DiveTable.profile;
  const profile = buildProfile({ depth: 18, bottomTime: 40, stop: { minutes: 3, depthMeters: 5 } });
  assert.equal(profile.maxDepth, 18);
  assert.ok(profile.points.length >= 6);
  assert.deepEqual(profile.points[0], { t: 0, d: 0 });
  assert.equal(profile.points[1].d, 18);
  assert.equal(profile.points[profile.points.length - 1].d, 0);
  const depths = profile.points.map((p) => p.d);
  assert.ok(depths.includes(5), 'profile should include the 5 m safety stop');
  // time is monotonically non-decreasing
  for (let i = 1; i < profile.points.length; i++) {
    assert.ok(profile.points[i].t >= profile.points[i - 1].t);
  }
  assert.equal(profile.totalMinutes, profile.points[profile.points.length - 1].t);
});

test('buildProfile skips the safety stop when depth is at or above 5 m', () => {
  const { buildProfile } = DiveTable.profile;
  const profile = buildProfile({ depth: 5, bottomTime: 10, stop: { minutes: 3, depthMeters: 5 } });
  const depths = profile.points.map((p) => p.d);
  assert.ok(!depths.includes(5) || profile.points.length === 4);
  assert.equal(profile.points[profile.points.length - 1].d, 0);
});

test('renderSvg builds an inline SVG element with a polyline for the profile', () => {
  const { buildProfile, renderSvg } = DiveTable.profile;
  const created = [];
  const fakeDoc = {
    createElementNS: (ns, name) => {
      const el = {
        ns,
        name,
        attrs: {},
        children: [],
        textContent: '',
        setAttribute(k, v) { this.attrs[k] = v; },
        getAttribute(k) { return this.attrs[k]; },
        appendChild(child) { this.children.push(child); return child; }
      };
      created.push(el);
      return el;
    }
  };
  const profile = buildProfile({ depth: 18, bottomTime: 40, stop: { minutes: 3, depthMeters: 5 } });
  const svg = renderSvg(profile, { document: fakeDoc });
  assert.equal(svg.name, 'svg');
  assert.equal(svg.attrs.role, 'img');
  assert.ok(svg.attrs.viewBox);
  const polylines = created.filter((el) => el.name === 'polyline');
  assert.equal(polylines.length, 1);
  assert.ok(polylines[0].attrs.points.split(' ').length >= 6);
});

test('log storage round-trips entries and survives corrupt data', () => {
  const storage = makeStorage();
  withStorage(storage, () => {
    const { load, save, STORAGE_KEY } = DiveTable.log;
    assert.equal(STORAGE_KEY, 'divetable.logs');
    assert.deepEqual(load(), []);
    assert.equal(save([{ id: 'a', site: 'Kelp Wall', depth: 18, duration: 40, gasId: 'air', visibility: 8 }]), true);
    const loaded = load();
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].site, 'Kelp Wall');
    storage.setItem(STORAGE_KEY, '{not json');
    assert.deepEqual(load(), []);
    storage.setItem(STORAGE_KEY, JSON.stringify({ nope: true }));
    assert.deepEqual(load(), []);
  });
});

test('log storage degrades gracefully when localStorage is unavailable', () => {
  const broken = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('denied'); },
    removeItem() { throw new Error('denied'); }
  };
  withStorage(broken, () => {
    assert.deepEqual(DiveTable.log.load(), []);
    assert.equal(DiveTable.log.save([{ id: 'x' }]), false);
    const res = DiveTable.log.add({ site: 'Reef', depth: 12, duration: 30, gasId: 'air', visibility: 5 });
    assert.equal(res.ok, false);
    assert.ok(res.error);
  });
});

test('validate enforces site, depth, duration and visibility ranges', () => {
  const { validate } = DiveTable.log;
  const ok = validate({ site: 'Kelp Wall', depth: 18, duration: 40, visibility: 8 });
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.errors, {});

  const bad = validate({ site: 'x', depth: 3, duration: 200, visibility: 99 });
  assert.equal(bad.ok, false);
  assert.equal(bad.errors.site, 'Site name must be 2 to 40 characters.');
  assert.equal(bad.errors.depth, 'Enter 6 to 40 metres.');
  assert.equal(bad.errors.duration, 'Enter 5 to 120 minutes.');
  assert.equal(bad.errors.visibility, 'Enter 0 to 60 metres.');
});

test('add, remove, filterByGas and totalBottomTime operate on stored entries', () => {
  const storage = makeStorage();
  withStorage(storage, () => {
    const { add, remove, load, filterByGas, totalBottomTime } = DiveTable.log;
    const first = add({ site: 'Kelp Wall', depth: 18, duration: 40, gasId: 'air', visibility: 8, notes: 'calm' });
    assert.equal(first.ok, true);
    assert.equal(first.entries.length, 1);
    const second = add({ site: 'Coral Garden', depth: 24, duration: 30, gasId: 'ean32', visibility: 12 });
    assert.equal(second.ok, true);
    assert.equal(second.entries.length, 2);

    const invalid = add({ site: 'A', depth: 18, duration: 40, gasId: 'air', visibility: 8 });
    assert.equal(invalid.ok, false);
    assert.ok(invalid.error);

    const all = load();
    assert.equal(all.length, 2);
    assert.equal(totalBottomTime(all), 70);
    assert.equal(filterByGas(all, 'ean32').length, 1);
    assert.equal(filterByGas(all, 'ean32')[0].site, 'Coral Garden');
    assert.equal(filterByGas(all, null).length, 2);
    assert.equal(totalBottomTime(filterByGas(all, 'air')), 40);

    const removed = remove(all[0].id);
    assert.equal(removed.ok, true);
    assert.equal(removed.entries.length, 1);
    assert.equal(load().length, 1);
  });
});
