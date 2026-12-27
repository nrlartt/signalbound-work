const test = require('node:test');
const assert = require('node:assert/strict');

const { LockData, Wardkey } = require('./app.js');

function withLocalStorage(run) {
  const store = new Map();
  const stub = {
    getItem(key) {
      return store.has(String(key)) ? store.get(String(key)) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(String(key));
    }
  };
  const prev = global.localStorage;
  global.localStorage = stub;
  try {
    return run(store);
  } finally {
    if (prev === undefined) {
      delete global.localStorage;
    } else {
      global.localStorage = prev;
    }
  }
}

test('LockData bundles the expected bench inventory', () => {
  assert.equal(Array.isArray(LockData.blanks), true);
  assert.equal(Array.isArray(LockData.cylinders), true);
  assert.equal(Array.isArray(LockData.orders), true);
  assert.equal(LockData.blanks.length, 10);
  assert.equal(LockData.cylinders.length, 6);
  assert.equal(LockData.orders.length, 7);

  const blank = LockData.blanks[0];
  assert.deepEqual(Object.keys(blank).sort(), ['id', 'material', 'name', 'pins', 'profile', 'stock'].sort());
  assert.equal(blank.id, 'b1');
  assert.equal(blank.name, 'Yale 5-pin');
  assert.equal(blank.pins, 5);
  assert.equal(blank.material, 'Brass');

  const cylinder = LockData.cylinders[0];
  assert.deepEqual(Object.keys(cylinder).sort(), ['blankId', 'id', 'label', 'pins', 'status'].sort());
  assert.equal(cylinder.status, 'Open');

  const order = LockData.orders[0];
  assert.deepEqual(Object.keys(order).sort(), ['blankId', 'copies', 'customer', 'done', 'dueDate', 'id'].sort());
  assert.equal(order.done, true);

  const pinCounts = new Set(LockData.blanks.map((b) => b.pins));
  assert.equal(pinCounts.has(4), true);
  assert.equal(pinCounts.has(7), true);
  const materials = new Set(LockData.blanks.map((b) => b.material));
  assert.deepEqual(Array.from(materials).sort(), ['Brass', 'Nickel']);
});

test('storage keys and escapeHTML are stable', () => {
  assert.deepEqual(Wardkey.storageKeys, {
    stock: 'wardkey.stock',
    pins: 'wardkey.pins',
    orders: 'wardkey.orders'
  });
  assert.equal(Wardkey.escapeHTML('<b>O\'Hara & Co</b>'), '&lt;b&gt;O&#39;Hara &amp; Co&lt;/b&gt;');
  assert.equal(Wardkey.escapeHTML(null), '');
});

test('validatePinCode accepts one digit per pin and rejects bad input', () => {
  const ok = Wardkey.validatePinCode('35124', 5);
  assert.deepEqual(ok, { ok: true, value: '35124' });

  const trimmed = Wardkey.validatePinCode(' 1234 ', 4);
  assert.deepEqual(trimmed, { ok: true, value: '1234' });

  const wrongLength = Wardkey.validatePinCode('1234', 5);
  assert.equal(wrongLength.ok, false);
  assert.equal(wrongLength.error, 'Enter one digit per pin.');

  const nonDigit = Wardkey.validatePinCode('12a45', 5);
  assert.equal(nonDigit.ok, false);
  assert.equal(nonDigit.error, 'Enter one digit per pin.');

  const empty = Wardkey.validatePinCode('', 5);
  assert.equal(empty.ok, false);
  assert.equal(empty.error, 'Enter one digit per pin.');

  const tooLong = Wardkey.validatePinCode('123456', 5);
  assert.equal(tooLong.ok, false);
  assert.equal(tooLong.error, 'Enter one digit per pin.');
});

test('validateOrder enforces customer, stock, copies, and due date rules', () => {
  const blanks = [
    { id: 'b1', name: 'Yale 5-pin', stock: 3 },
    { id: 'b2', name: 'Rim 5-pin', stock: 0 }
  ];
  const ctx = { blanks, stockById: { b1: 3, b2: 0 }, todayISO: '2026-06-10' };

  const ok = Wardkey.validateOrder(
    { customer: 'Ada Morgan', blankId: 'b1', copies: '2', dueDate: '2026-06-15' },
    ctx
  );
  assert.deepEqual(ok, {
    ok: true,
    value: { customer: 'Ada Morgan', blankId: 'b1', copies: 2, dueDate: '2026-06-15' }
  });

  const shortName = Wardkey.validateOrder(
    { customer: 'A', blankId: 'b1', copies: '1', dueDate: '2026-06-15' },
    ctx
  );
  assert.equal(shortName.ok, false);
  assert.equal(shortName.error, 'Enter a customer name.');

  const longName = Wardkey.validateOrder(
    { customer: 'This customer name is definitely longer than forty chars', blankId: 'b1', copies: '1', dueDate: '2026-06-15' },
    ctx
  );
  assert.equal(longName.ok, false);
  assert.equal(longName.error, 'Enter a customer name.');

  const outOfStock = Wardkey.validateOrder(
    { customer: 'Ben Carter', blankId: 'b2', copies: '1', dueDate: '2026-06-15' },
    ctx
  );
  assert.equal(outOfStock.ok, false);
  assert.equal(outOfStock.error, 'Blank out of stock.');

  const missingBlank = Wardkey.validateOrder(
    { customer: 'Ben Carter', blankId: 'missing', copies: '1', dueDate: '2026-06-15' },
    ctx
  );
  assert.equal(missingBlank.ok, false);
  assert.equal(missingBlank.error, 'Choose a key blank.');

  const zeroCopies = Wardkey.validateOrder(
    { customer: 'Ben Carter', blankId: 'b1', copies: '0', dueDate: '2026-06-15' },
    ctx
  );
  assert.equal(zeroCopies.ok, false);
  assert.equal(zeroCopies.error, 'Copies must be a whole number from 1 to 20.');

  const tooMany = Wardkey.validateOrder(
    { customer: 'Ben Carter', blankId: 'b1', copies: '21', dueDate: '2026-06-15' },
    ctx
  );
  assert.equal(tooMany.ok, false);
  assert.equal(tooMany.error, 'Copies must be a whole number from 1 to 20.');

  const fractional = Wardkey.validateOrder(
    { customer: 'Ben Carter', blankId: 'b1', copies: '2.5', dueDate: '2026-06-15' },
    ctx
  );
  assert.equal(fractional.ok, false);
  assert.equal(fractional.error, 'Copies must be a whole number from 1 to 20.');

  const badDate = Wardkey.validateOrder(
    { customer: 'Ben Carter', blankId: 'b1', copies: '2', dueDate: 'next week' },
    ctx
  );
  assert.equal(badDate.ok, false);
  assert.equal(badDate.error, 'Choose a due date.');
});

test('isOverdue flags only open orders past the due date', () => {
  assert.equal(Wardkey.isOverdue({ done: false, dueDate: '2026-05-01' }, '2026-06-10'), true);
  assert.equal(Wardkey.isOverdue({ done: false, dueDate: '2026-06-10' }, '2026-06-10'), false);
  assert.equal(Wardkey.isOverdue({ done: false, dueDate: '2026-06-11' }, '2026-06-10'), false);
  assert.equal(Wardkey.isOverdue({ done: true, dueDate: '2026-05-01' }, '2026-06-10'), false);
  assert.equal(Wardkey.isOverdue({ done: false, dueDate: 'bad' }, '2026-06-10'), false);
  assert.equal(Wardkey.isOverdue(null, '2026-06-10'), false);
});

test('ordersPerBlank counts orders for every blank', () => {
  const blanks = [
    { id: 'b1', name: 'Yale 5-pin' },
    { id: 'b2', name: 'Schlage 5-pin' },
    { id: 'b3', name: 'Kwikset 5-pin' }
  ];
  const orders = [
    { id: 'o1', blankId: 'b1' },
    { id: 'o2', blankId: 'b1' },
    { id: 'o3', blankId: 'b3' },
    { id: 'o4', blankId: 'missing' }
  ];
  const rows = Wardkey.ordersPerBlank(orders, blanks);
  assert.deepEqual(rows, [
    { blankId: 'b1', name: 'Yale 5-pin', count: 2 },
    { blankId: 'b2', name: 'Schlage 5-pin', count: 0 },
    { blankId: 'b3', name: 'Kwikset 5-pin', count: 1 }
  ]);
});

test('stock storage uses wardkey.stock and normalizes values', () => {
  withLocalStorage((store) => {
    const blanks = [
      { id: 'b1', stock: 5 },
      { id: 'b2', stock: 2 }
    ];

    const initial = Wardkey.Store.getStockMap(blanks);
    assert.deepEqual(initial, { b1: 5, b2: 2 });

    Wardkey.Store.setStock('b1', 9);
    assert.equal(store.has('wardkey.stock'), true);
    const saved = JSON.parse(store.get('wardkey.stock'));
    assert.equal(saved.b1, 9);

    const after = Wardkey.Store.getStockMap(blanks);
    assert.equal(after.b1, 9);
    assert.equal(after.b2, 2);

    store.set('wardkey.stock', JSON.stringify({ b1: '3.9', b2: -4, b3: 99 }));
    const normalized = Wardkey.Store.getStockMap(blanks);
    assert.deepEqual(normalized, { b1: 3, b2: 0 });
  });
});

test('pin storage uses wardkey.pins and preserves codes by cylinder', () => {
  withLocalStorage((store) => {
    assert.deepEqual(Wardkey.Store.getPinsMap(), {});

    Wardkey.Store.setPinCode('c1', '12345');
    Wardkey.Store.setPinCode('c2', '4321');
    assert.equal(store.has('wardkey.pins'), true);

    const pins = Wardkey.Store.getPinsMap();
    assert.deepEqual(pins, { c1: '12345', c2: '4321' });

    store.set('wardkey.pins', '{bad json');
    assert.deepEqual(Wardkey.Store.getPinsMap(), {});
  });
});

test('order storage uses wardkey.orders and falls back to seed data', () => {
  withLocalStorage((store) => {
    const seed = [
      { id: 'o1', customer: 'Ada Morgan', blankId: 'b1', copies: 2, dueDate: '2026-05-10', done: true }
    ];

    const initial = Wardkey.Store.getOrders(seed);
    assert.deepEqual(initial, seed);
    assert.notEqual(initial, seed);

    const next = initial.concat([
      { id: 'o2', customer: 'Ben Carter', blankId: 'b2', copies: 1, dueDate: '2026-06-01', done: false }
    ]);
    Wardkey.Store.saveOrders(next);
    assert.equal(store.has('wardkey.orders'), true);

    const loaded = Wardkey.Store.getOrders(seed);
    assert.equal(loaded.length, 2);
    assert.equal(loaded[1].id, 'o2');
    assert.equal(loaded[1].done, false);

    store.set('wardkey.orders', JSON.stringify({ not: 'an array' }));
    const fallback = Wardkey.Store.getOrders(seed);
    assert.deepEqual(fallback, seed);
  });
});
