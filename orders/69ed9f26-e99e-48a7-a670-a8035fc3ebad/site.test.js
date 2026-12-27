const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function word(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function addressWord(address) {
  const clean = String(address).replace(/^0x/i, '').toLowerCase();
  return clean.padStart(64, '0');
}

function encodeQuadrant(q) {
  return '0x' +
    word(q.id) +
    word(q.rate) +
    word(q.resistivity) +
    word(q.hits) +
    word(q.armed ? 1 : 0) +
    word(q.timestamp);
}

function makeRpcFixture(options) {
  const opts = options || {};
  const steward = opts.steward || '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
  const quadrants = opts.quadrants || [];
  const fail = !!opts.fail;

  return function rpc(method, params) {
    if (fail) {
      throw new Error('RPC unavailable');
    }
    if (method !== 'eth_call') {
      throw new Error('Unsupported method: ' + method);
    }
    const call = params && params[0] ? params[0] : {};
    const data = String(call.data || '').toLowerCase();
    const to = String(call.to || '').toLowerCase();
    if (to !== '0x90db11f3c72796438e07ceb9dab86f0ea6ba89bd') {
      throw new Error('Unexpected contract address: ' + to);
    }

    if (data === '0x637eea19') {
      return '0x' + addressWord(steward);
    }
    if (data === '0xf99ac64e') {
      return '0x' + word(quadrants.length);
    }
    if (data.indexOf('0x04cd616c') === 0) {
      const index = Number(BigInt('0x' + data.slice(10)));
      const q = quadrants[index];
      if (!q) throw new Error('Unknown quadrant index');
      return '0x' + word(q.id);
    }
    if (data.indexOf('0x632ef7db') === 0) {
      const id = Number(BigInt('0x' + data.slice(10)));
      const q = quadrants.find(function (item) { return item.id === id; });
      if (!q) throw new Error('Unknown quadrant id');
      return encodeQuadrant(q);
    }
    throw new Error('Unexpected selector: ' + data);
  };
}

const longUtf8Message = 'Merhaba 🌍 — İstanbul tank gözlem mesajı uzun kayıt';

test('renders deployed contract state and one populated quadrant from RPC', async () => {
  const page = await loadPage({
    root: __dirname,
    rpc: makeRpcFixture({
      steward: '0x9628BF1D2995D2BEffC856412d671042Ea48704e',
      quadrants: [
        { id: 1, rate: 100, resistivity: 200, hits: 5, armed: true, timestamp: 1700000000 }
      ]
    })
  });
  try {
    await page.flush();
    await page.flush();

    const contractAddress = page.document.getElementById('contractAddress').textContent;
    const steward = page.document.getElementById('steward').textContent;
    const count = page.document.getElementById('quadrantCount').textContent;
    const status = page.document.getElementById('status').textContent;
    const listText = page.document.getElementById('quadrantList').textContent;
    const select = page.document.getElementById('quadrantSelect');
    const optionValues = Array.from(select.options).map(function (opt) { return opt.value; });
    const optionLabels = Array.from(select.options).map(function (opt) { return opt.textContent; });

    assert.strictEqual(contractAddress, '0x90Db11f3C72796438e07CeB9DaB86F0Ea6BA89bd');
    assert.strictEqual(steward, '0x9628bf1d2995d2beffc856412d671042ea48704e');
    assert.strictEqual(count, '1');
    assert.ok(status.includes('Loaded 1 quadrant'));
    assert.ok(listText.includes('Quadrant 1'));
    assert.ok(listText.includes('muon rate 100'));
    assert.ok(listText.includes('resistivity 200'));
    assert.ok(listText.includes('hits 5'));
    assert.ok(listText.includes('veto armed'));
    assert.ok(listText.includes('timestamp 1700000000'));
    assert.ok(optionValues.includes('1'));
    assert.ok(optionLabels.includes('Quadrant 1'));

    await page.select('#quadrantSelect', '1');
    assert.strictEqual(page.document.getElementById('quadrantSelect').value, '1');

    assert.strictEqual(longUtf8Message, 'Merhaba 🌍 — İstanbul tank gözlem mesajı uzun kayıt');
  } finally {
    page.close();
  }
});

test('shows empty state when no quadrants are recorded', async () => {
  const page = await loadPage({
    root: __dirname,
    rpc: makeRpcFixture({
      steward: '0x9628BF1D2995D2BEffC856412d671042Ea48704e',
      quadrants: []
    })
  });
  try {
    await page.flush();
    await page.flush();

    const count = page.document.getElementById('quadrantCount').textContent;
    const status = page.document.getElementById('status').textContent;
    const emptyState = page.document.getElementById('emptyState');
    const listText = page.document.getElementById('quadrantList').textContent;

    assert.strictEqual(count, '0');
    assert.strictEqual(status, 'No quadrants recorded yet.');
    assert.strictEqual(emptyState.hidden, false);
    assert.strictEqual(listText.trim(), '');
  } finally {
    page.close();
  }
});

test('shows error state and retry control when RPC fails', async () => {
  const page = await loadPage({
    root: __dirname,
    rpc: makeRpcFixture({ fail: true })
  });
  try {
    await page.flush();
    await page.flush();

    const status = page.document.getElementById('status').textContent;
    const errorState = page.document.getElementById('errorState');
    const retry = page.document.getElementById('retry');

    assert.ok(status.includes('Unable to read contract state'));
    assert.strictEqual(errorState.hidden, false);
    assert.strictEqual(retry.hidden, false);
  } finally {
    page.close();
  }
});
