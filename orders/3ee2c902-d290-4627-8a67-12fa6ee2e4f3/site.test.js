const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const UTF8_MESSAGE = 'Merhaba 🌍 — İstanbul Boğazı Maeslantkering kapanış kaydı';

function word(value) {
  const v = BigInt(value);
  if (v >= 0n) return v.toString(16).padStart(64, '0');
  return ((1n << 256n) + v).toString(16).padStart(64, '0');
}

function addrWord(address) {
  return String(address).replace(/^0x/i, '').toLowerCase().padStart(64, '0');
}

const CHIEF = '0x6431509f93795Bfe032c305b6EfB0b20a2B039E9';
const RECORDER_A = '0x00000000000000000000000000000000000000a1';
const RECORDER_B = '0x00000000000000000000000000000000000000b2';

function makeRpc(config) {
  return function (method, params) {
    if (method !== 'eth_call') return '0x' + word(0);
    const call = (params && params[0]) || {};
    const data = String(call.data || '');
    if (data.startsWith('0x74095ecb')) {
      return '0x' + addrWord(config.chief);
    }
    if (data.startsWith('0xece527e2')) {
      return '0x' + word(config.count);
    }
    if (data.startsWith('0x3cf7d92c')) {
      const idx = Number(BigInt('0x' + data.slice(10)));
      const closures = config.closures || [];
      const c = closures[idx];
      if (!c) {
        return '0x' + word(0) + word(0) + word(0) + word(0) + word(0);
      }
      return (
        '0x' +
        word(c.sectorId) +
        word(c.waterLevelCmNap) +
        word(c.windKnots) +
        addrWord(c.recorder) +
        word(c.closedAt)
      );
    }
    return '0x' + word(0);
  };
}

const EMPTY_RPC = makeRpc({ chief: CHIEF, count: 0, closures: [] });

const ONE_RPC = makeRpc({
  chief: CHIEF,
  count: 1,
  closures: [
    {
      sectorId: 1,
      waterLevelCmNap: 320,
      windKnots: 85,
      recorder: RECORDER_A,
      closedAt: 1700000000
    }
  ]
});

const TWO_RPC = makeRpc({
  chief: CHIEF,
  count: 2,
  closures: [
    {
      sectorId: 1,
      waterLevelCmNap: -50,
      windKnots: 60,
      recorder: RECORDER_A,
      closedAt: 1700000000
    },
    {
      sectorId: 2,
      waterLevelCmNap: 500,
      windKnots: 120,
      recorder: RECORDER_B,
      closedAt: 1700003600
    }
  ]
});

test('renders empty state when there are no closures', async () => {
  assert.ok(Buffer.byteLength(UTF8_MESSAGE, 'utf8') > 32);
  const page = await loadPage({ root: __dirname, rpc: EMPTY_RPC });
  try {
    await page.flush();
    const chief = page.document.getElementById('barrier-chief');
    const count = page.document.getElementById('closure-count');
    const status = page.document.getElementById('status');
    const empty = page.document.getElementById('empty-state');
    const list = page.document.getElementById('closures-list');
    const address = page.document.getElementById('contract-address');

    assert.equal(address.textContent, '0x6431509f93795Bfe032c305b6EfB0b20a2B039E9');
    assert.equal(chief.textContent.toLowerCase(), CHIEF.toLowerCase());
    assert.equal(count.textContent, '0');
    assert.equal(empty.hidden, false);
    assert.equal(list.children.length, 0);
    assert.ok(status.textContent.includes('0 closures recorded'));
    assert.ok(!status.textContent.toLowerCase().includes('loading'));
    assert.equal(status.classList.contains('ready'), true);
  } finally {
    page.close();
  }
});

test('renders one closure with decoded values', async () => {
  const page = await loadPage({ root: __dirname, rpc: ONE_RPC });
  try {
    await page.flush();
    const chief = page.document.getElementById('barrier-chief');
    const count = page.document.getElementById('closure-count');
    const status = page.document.getElementById('status');
    const empty = page.document.getElementById('empty-state');
    const list = page.document.getElementById('closures-list');
    const select = page.document.getElementById('closure-select');

    assert.equal(chief.textContent.toLowerCase(), CHIEF.toLowerCase());
    assert.equal(count.textContent, '1');
    assert.equal(empty.hidden, true);
    assert.equal(list.children.length, 1);

    const itemText = list.children[0].textContent;
    assert.ok(itemText.includes('Sector 1'));
    assert.ok(itemText.includes('320 cm NAP'));
    assert.ok(itemText.includes('85 knots'));
    assert.ok(itemText.toLowerCase().includes(RECORDER_A.toLowerCase()));
    assert.ok(itemText.includes('1700000000'));

    const options = Array.from(select.querySelectorAll('option'));
    assert.equal(options.length, 1);
    assert.equal(options[0].value, '0');
    assert.ok(options[0].textContent.includes('Closure 0'));
    assert.ok(options[0].textContent.includes('sector 1'));

    assert.ok(status.textContent.includes('1 closure(s) recorded'));
    assert.equal(status.classList.contains('ready'), true);
  } finally {
    page.close();
  }
});

test('renders multiple closures and selects from populated options', async () => {
  const page = await loadPage({ root: __dirname, rpc: TWO_RPC });
  try {
    await page.flush();
    const count = page.document.getElementById('closure-count');
    const list = page.document.getElementById('closures-list');
    const select = page.document.getElementById('closure-select');
    const status = page.document.getElementById('status');

    assert.equal(count.textContent, '2');
    assert.equal(list.children.length, 2);

    const first = list.children[0].textContent;
    assert.ok(first.includes('Sector 1'));
    assert.ok(first.includes('-50 cm NAP'));
    assert.ok(first.includes('60 knots'));
    assert.ok(first.toLowerCase().includes(RECORDER_A.toLowerCase()));

    const second = list.children[1].textContent;
    assert.ok(second.includes('Sector 2'));
    assert.ok(second.includes('500 cm NAP'));
    assert.ok(second.includes('120 knots'));
    assert.ok(second.toLowerCase().includes(RECORDER_B.toLowerCase()));
    assert.ok(second.includes('1700003600'));

    const options = Array.from(select.querySelectorAll('option'));
    assert.equal(options.length, 2);
    await page.select('#closure-select', '1');
    await page.flush();
    assert.equal(select.value, '1');

    assert.ok(status.textContent.includes('2 closure(s) recorded'));
    assert.equal(status.classList.contains('ready'), true);
  } finally {
    page.close();
  }
});

test('shows error and retry on RPC failure, then retries on click', async () => {
  let calls = 0;
  const rpc = function (method, params) {
    calls += 1;
    throw new Error('RPC unavailable');
  };
  const page = await loadPage({ root: __dirname, rpc: rpc });
  try {
    await page.flush();
    const status = page.document.getElementById('status');
    const retry = page.document.getElementById('retry');

    assert.ok(status.textContent.includes('Failed to read contract state'));
    assert.equal(status.classList.contains('error'), true);
    assert.equal(retry.hidden, false);

    const before = calls;
    await page.click('#retry');
    await page.flush();
    assert.ok(calls > before);
    assert.ok(status.textContent.includes('Failed to read contract state'));
    assert.equal(retry.hidden, false);
  } finally {
    page.close();
  }
});
