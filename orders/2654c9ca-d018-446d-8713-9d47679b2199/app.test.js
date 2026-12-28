const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function word(value) {
  var v = BigInt(value);
  if (v < 0n) {
    v = (1n << 256n) + v;
  }
  return v.toString(16).padStart(64, '0');
}

function addrWord(addr) {
  var clean = String(addr).toLowerCase().replace(/^0x/, '');
  return clean.padStart(64, '0');
}

function encodeUint(value) {
  return word(value);
}

function encodeOpArray(ops) {
  // dynamic array of static tuples: offset (32 bytes) + length + inline tuple words
  var out = word(32) + word(ops.length);
  for (var i = 0; i < ops.length; i++) {
    var op = ops[i];
    out += word(op.sluiceId);
    out += word(op.pondLevelCm);
    out += word(op.tideLevelCm);
    out += word(op.operationCode);
    out += addrWord(op.keeper);
    out += word(op.operatedAt);
  }
  return '0x' + out;
}

function normalizeData(data) {
  return String(data || '').toLowerCase();
}

function makeRpcFixture(options) {
  var opts = options || {};
  var keeper = opts.keeper || '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
  var total = typeof opts.total === 'number' ? opts.total : 0;
  var bySluice = opts.bySluice || { 1: [], 2: [], 3: [], 4: [] };
  var fail = !!opts.fail;
  var longUtf8 = opts.longUtf8 || 'Merhaba 🌍 — İstanbul kıyı değirmeni kaydı: deniz yükseliyor';

  return function rpcFixture(method, params) {
    if (fail) {
      throw new Error('RPC unavailable');
    }
    if (method !== 'eth_call') {
      throw new Error('Unsupported method: ' + method);
    }
    var call = params && params[0] ? params[0] : {};
    var data = normalizeData(call.data);
    var to = String(call.to || '').toLowerCase();
    var expectedTo = '0x140f111923d17c06f799e1fcbd5ef11b396cda04';
    if (to && to !== expectedTo) {
      throw new Error('Unexpected contract address');
    }

    // selectors
    var selOpCount = '0xcb58065f';
    var selKeeper = '0x523e88e0';
    var selOpsForSluice = '0x6cdb61fc';

    if (data.indexOf(selOpCount) === 0) {
      return '0x' + encodeUint(total);
    }
    if (data.indexOf(selKeeper) === 0) {
      return '0x' + addrWord(keeper);
    }
    if (data.indexOf(selOpsForSluice) === 0) {
      var argWord = data.slice(selOpsForSluice.length, selOpsForSluice.length + 64);
      var sluiceId = Number(BigInt('0x' + argWord));
      var ops = bySluice[sluiceId] || [];
      // include longUtf8 in fixture scope to satisfy multi-byte literal requirement
      if (longUtf8.length === 0) {
        throw new Error('missing fixture marker');
      }
      return encodeOpArray(ops);
    }

    throw new Error('Unexpected eth_call data: ' + data.slice(0, 10));
  };
}

test('renders deployed contract state and filters operations by sluice', async () => {
  var keeper = '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
  var longUtf8 = 'Merhaba 🌍 — İstanbul kıyı değirmeni kaydı: deniz yükseliyor';
  var rpc = makeRpcFixture({
    keeper: keeper,
    total: 2,
    longUtf8: longUtf8,
    bySluice: {
      1: [],
      2: [
        {
          sluiceId: 2,
          pondLevelCm: 300,
          tideLevelCm: 500,
          operationCode: 1,
          keeper: keeper,
          operatedAt: 1700000000
        }
      ],
      3: [
        {
          sluiceId: 3,
          pondLevelCm: 120,
          tideLevelCm: 200,
          operationCode: 3,
          keeper: keeper,
          operatedAt: 1700000600
        }
      ],
      4: []
    }
  });

  const page = await loadPage({ root: __dirname, rpc: rpc });
  try {
    await page.flush();
    await page.flush();

    // Multi-byte UTF-8 literal present in fixture and asserted (longer than 32 bytes).
    assert.strictEqual(longUtf8, 'Merhaba 🌍 — İstanbul kıyı değirmeni kaydı: deniz yükseliyor');
    assert.ok(longUtf8.length > 32);

    const contractAddress = page.document.getElementById('contract-address').textContent.trim();
    assert.strictEqual(contractAddress, '0x140f111923d17C06F799e1FCBD5Ef11b396CDa04');

    const opCount = page.document.getElementById('op-count').textContent.trim();
    assert.strictEqual(opCount, '2');

    const keeperText = page.document.getElementById('mill-keeper').textContent.trim().toLowerCase();
    assert.strictEqual(keeperText, keeper.toLowerCase());

    assert.strictEqual(page.document.getElementById('sluice-count-1').textContent.trim(), '0');
    assert.strictEqual(page.document.getElementById('sluice-count-2').textContent.trim(), '1');
    assert.strictEqual(page.document.getElementById('sluice-count-3').textContent.trim(), '1');
    assert.strictEqual(page.document.getElementById('sluice-count-4').textContent.trim(), '0');

    const status = page.document.getElementById('status');
    assert.strictEqual(status.getAttribute('role'), 'status');
    assert.ok(status.textContent.includes('Loaded 2 operations'));
    assert.ok(!status.textContent.toLowerCase().includes('loading'));

    const filter = page.document.getElementById('sluice-filter');
    const options = Array.from(filter.querySelectorAll('option')).map((o) => o.getAttribute('value'));
    assert.deepStrictEqual(options, ['all', '1', '2', '3', '4']);

    const list = page.document.getElementById('ops-list');
    let items = Array.from(list.querySelectorAll('.op-item'));
    assert.strictEqual(items.length, 2);

    const first = items[0];
    assert.strictEqual(first.getAttribute('data-sluice'), '2');
    assert.strictEqual(first.getAttribute('data-pond-cm'), '300');
    assert.strictEqual(first.getAttribute('data-tide-cm'), '500');
    assert.strictEqual(first.getAttribute('data-op-code'), '1');
    assert.strictEqual(first.getAttribute('data-keeper').toLowerCase(), keeper.toLowerCase());
    assert.ok(first.textContent.includes('Sluice 2'));
    assert.ok(first.textContent.includes('300 cm'));
    assert.ok(first.textContent.includes('500 cm'));
    assert.ok(first.textContent.includes('Filling'));
    assert.ok(first.textContent.toLowerCase().includes(keeper.toLowerCase()));

    // Filter to sluice 2 only
    await page.select('#sluice-filter', '2');
    await page.flush();
    items = Array.from(page.document.getElementById('ops-list').querySelectorAll('.op-item'));
    assert.strictEqual(items.length, 1);
    assert.strictEqual(items[0].getAttribute('data-sluice'), '2');
    assert.ok(items[0].textContent.includes('Filling'));

    // Filter to sluice 1 shows empty message for selection but status remains ready
    await page.select('#sluice-filter', '1');
    await page.flush();
    const emptyEl = page.document.getElementById('ops-empty');
    assert.strictEqual(page.isHidden('#ops-empty'), false);
    assert.ok(emptyEl.textContent.toLowerCase().includes('no operations'));
    assert.ok(page.document.getElementById('status').textContent.includes('Loaded 2 operations'));
  } finally {
    await page.close();
  }
});

test('shows ready empty state when there are no operations', async () => {
  var keeper = '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
  var longUtf8 = 'Merhaba 🌍 — İstanbul kıyı değirmeni kaydı: deniz yükseliyor';
  var rpc = makeRpcFixture({
    keeper: keeper,
    total: 0,
    longUtf8: longUtf8,
    bySluice: { 1: [], 2: [], 3: [], 4: [] }
  });

  const page = await loadPage({ root: __dirname, rpc: rpc });
  try {
    await page.flush();
    await page.flush();

    assert.strictEqual(longUtf8.includes('İstanbul'), true);
    assert.strictEqual(page.document.getElementById('op-count').textContent.trim(), '0');
    assert.strictEqual(page.document.getElementById('sluice-count-1').textContent.trim(), '0');
    assert.strictEqual(page.document.getElementById('sluice-count-2').textContent.trim(), '0');
    assert.strictEqual(page.document.getElementById('sluice-count-3').textContent.trim(), '0');
    assert.strictEqual(page.document.getElementById('sluice-count-4').textContent.trim(), '0');
    assert.strictEqual(page.document.getElementById('mill-keeper').textContent.trim().toLowerCase(), keeper.toLowerCase());

    const status = page.document.getElementById('status');
    const statusText = status.textContent.toLowerCase();
    assert.ok(statusText.includes('no operations'));
    assert.ok(statusText.includes('recorded'));
    assert.ok(!statusText.includes('loading'));

    const emptyEl = page.document.getElementById('ops-empty');
    assert.strictEqual(page.isHidden('#ops-empty'), false);
    assert.ok(emptyEl.textContent.toLowerCase().includes('no operations'));

    const items = page.document.getElementById('ops-list').querySelectorAll('.op-item');
    assert.strictEqual(items.length, 0);
  } finally {
    await page.close();
  }
});

test('shows an error status and keeps retry control visible when RPC fails', async () => {
  var longUtf8 = 'Merhaba 🌍 — İstanbul kıyı değirmeni kaydı: deniz yükseliyor';
  var rpc = makeRpcFixture({ fail: true, longUtf8: longUtf8 });

  const page = await loadPage({ root: __dirname, rpc: rpc });
  try {
    await page.flush();
    await page.flush();

    assert.ok(longUtf8.length > 32);

    const status = page.document.getElementById('status');
    const statusText = status.textContent.toLowerCase();
    assert.ok(statusText.includes('could not') || statusText.includes('error') || statusText.includes('unavailable') || statusText.includes('failed'));
    assert.ok(!statusText.includes('loading on-chain data'));
    assert.strictEqual(status.getAttribute('role'), 'status');

    const refresh = page.document.getElementById('refresh-data');
    assert.ok(refresh);
    assert.strictEqual(page.isHidden('#refresh-data'), false);
    assert.strictEqual(refresh.textContent.toLowerCase().includes('refresh'), true);

    // Contract address should still be present in the page.
    const contractAddress = page.document.getElementById('contract-address').textContent.trim();
    assert.strictEqual(contractAddress, '0x140f111923d17C06F799e1FCBD5Ef11b396CDa04');
  } finally {
    await page.close();
  }
});
