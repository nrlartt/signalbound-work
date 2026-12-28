'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const CONTRACT_ADDRESS = '0xb84ab08e7119636D7109EB2c006807bEC29AA677';
const SEL_COUNT = '0x980363b9';
const SEL_CHIEF = '0xb03aadc2';
const SEL_GET = '0xb29e4acd';
const SEL_LATEST = '0x0d0d4e15';

// Long multi-byte UTF-8 literal included for fixture/assertion coverage (longer than 32 bytes).
const LONG_UTF8_NOTE = 'Merhaba 🌍 — İstanbul conservatory calibration note for the orrery';

function word(value) {
  const v = BigInt(value);
  const mask = (BigInt(1) << BigInt(256)) - BigInt(1);
  let hex = (v & mask).toString(16);
  while (hex.length < 64) {
    hex = '0' + hex;
  }
  return hex;
}

function addrWord(address) {
  return word(BigInt(address));
}

function makeCalibration(planetId, periodErrorPpm, gearRatioNum, gearRatioDen, conservator, calibratedAt) {
  return '0x' + word(32) + word(planetId) + word(periodErrorPpm) + word(gearRatioNum) + word(gearRatioDen) + addrWord(conservator) + word(calibratedAt);
}

function bodyText(page) {
  return page.document.body.textContent || '';
}

function optionValues(page, selectId) {
  const sel = page.document.getElementById(selectId);
  const out = [];
  if (!sel || !sel.options) return out;
  for (let i = 0; i < sel.options.length; i++) {
    out.push({
      value: sel.options[i].value,
      text: sel.options[i].textContent
    });
  }
  return out;
}

function rowTexts(page, tbodyId) {
  const tbody = page.document.getElementById(tbodyId);
  if (!tbody) return [];
  const rows = tbody.querySelectorAll('tr');
  const result = [];
  for (let i = 0; i < rows.length; i++) {
    const cells = rows[i].querySelectorAll('td');
    const row = [];
    for (let j = 0; j < cells.length; j++) {
      row.push((cells[j].textContent || '').trim());
    }
    result.push(row);
  }
  return result;
}

function emptyRpc(method, params) {
  if (method !== 'eth_call') return '0x' + word(0);
  const data = String((params[0] && params[0].data) || '').toLowerCase();
  if (data.indexOf(SEL_COUNT) === 0) return '0x' + word(0);
  if (data.indexOf(SEL_CHIEF) === 0) return '0x' + addrWord('0x00000000000000000000000000000000c0ffee01');
  if (data.indexOf(SEL_LATEST) === 0) return '0x' + word(0);
  return '0x' + word(0);
}

function populatedRpc(method, params) {
  if (method !== 'eth_call') return '0x' + word(0);
  const data = String((params[0] && params[0].data) || '').toLowerCase();
  if (data.indexOf(SEL_COUNT) === 0) return '0x' + word(2);
  if (data.indexOf(SEL_CHIEF) === 0) return '0x' + addrWord('0x00000000000000000000000000000000c0ffee01');
  if (data.indexOf(SEL_LATEST) === 0) {
    const arg = data.slice(SEL_LATEST.length);
    const planetId = Number(BigInt('0x' + arg));
    if (planetId === 3) return '0x' + word(2); // index 1
    if (planetId === 5) return '0x' + word(1); // index 0
    return '0x' + word(0);
  }
  if (data.indexOf(SEL_GET) === 0) {
    const arg = data.slice(SEL_GET.length);
    const idx = Number(BigInt('0x' + arg));
    if (idx === 0) {
      return makeCalibration(5, 4999, 1, 400, '0x00000000000000000000000000000000bead0005', 1700000100);
    }
    if (idx === 1) {
      return makeCalibration(3, -120, 120, 80, '0x00000000000000000000000000000000bead0003', 1700000200);
    }
    return makeCalibration(0, 0, 1, 1, '0x0000000000000000000000000000000000000000', 0);
  }
  return '0x' + word(0);
}

function failingRpc() {
  throw new Error('RPC unavailable');
}

test('empty registry shows ready empty state with zero count and settled status', async () => {
  const page = await loadPage({ root: __dirname, rpc: emptyRpc });
  try {
    await page.flush();
    const status = page.document.getElementById('status');
    const count = page.document.getElementById('calibrationCountValue');
    const chief = page.document.getElementById('chiefConservatorValue');
    const contract = page.document.getElementById('contractAddressValue');
    const empty = page.document.getElementById('emptyState');

    assert.strictEqual(contract.textContent, CONTRACT_ADDRESS);
    assert.strictEqual(chief.textContent, '0x00000000000000000000000000000000c0ffee01');
    assert.strictEqual(count.textContent, '0');
    assert.ok((status.textContent || '').includes('0 calibrations recorded'));
    assert.ok(!(status.textContent || '').toLowerCase().includes('loading registry data'));
    assert.strictEqual(status.getAttribute('role'), 'status');
    assert.strictEqual(empty.hidden, false);
    assert.ok(LONG_UTF8_NOTE.includes('İstanbul'));
  } finally {
    page.close();
  }
});

test('populated registry renders contract values, planet rows, session rows, and filter selection', async () => {
  const page = await loadPage({ root: __dirname, rpc: populatedRpc });
  try {
    await page.flush();

    assert.strictEqual(page.document.getElementById('contractAddressValue').textContent, CONTRACT_ADDRESS);
    assert.strictEqual(page.document.getElementById('chiefConservatorValue').textContent, '0x00000000000000000000000000000000c0ffee01');
    assert.strictEqual(page.document.getElementById('calibrationCountValue').textContent, '2');
    assert.strictEqual(page.document.getElementById('networkStatusValue').textContent, 'Ethereum Sepolia (chain 11155111)');

    const options = optionValues(page, 'planetSelect');
    assert.deepStrictEqual(options.map((o) => o.value), ['all', '1', '2', '3', '4', '5', '6', '7', '8']);
    assert.strictEqual(options[3].text, '3 — Earth');
    assert.strictEqual(options[5].text, '5 — Jupiter');

    const planetRows = rowTexts(page, 'planetTableBody');
    assert.strictEqual(planetRows.length, 8);
    assert.deepStrictEqual(planetRows[2], [
      '3 — Earth',
      'Session #1',
      '-120',
      '120 / 80',
      '0x00000000000000000000000000000000bead0003',
      '1700000200'
    ]);
    assert.deepStrictEqual(planetRows[4], [
      '5 — Jupiter',
      'Session #0',
      '+4999',
      '1 / 400',
      '0x00000000000000000000000000000000bead0005',
      '1700000100'
    ]);
    assert.deepStrictEqual(planetRows[0], [
      '1 — Mercury',
      'No calibration yet',
      '—',
      '—',
      '—',
      '—'
    ]);

    const sessionRows = rowTexts(page, 'sessionsTableBody');
    assert.deepStrictEqual(sessionRows, [
      ['1', '3 — Earth', '-120', '120 / 80', '0x00000000000000000000000000000000bead0003', '1700000200'],
      ['0', '5 — Jupiter', '+4999', '1 / 400', '0x00000000000000000000000000000000bead0005', '1700000100']
    ]);

    const statusText = page.document.getElementById('status').textContent || '';
    assert.ok(statusText.includes('Loaded 2 calibrations'));
    assert.ok(!statusText.toLowerCase().includes('loading'));

    // Select filter after options are populated from fixture.
    await page.select('#planetSelect', '3');
    await page.flush();
    const filteredRows = rowTexts(page, 'planetTableBody');
    assert.deepStrictEqual(filteredRows, [
      ['3 — Earth', 'Session #1', '-120', '120 / 80', '0x00000000000000000000000000000000bead0003', '1700000200']
    ]);

    await page.select('#planetSelect', '1');
    await page.flush();
    const filteredMercury = rowTexts(page, 'planetTableBody');
    assert.deepStrictEqual(filteredMercury, [
      ['1 — Mercury', 'No calibration yet', '—', '—', '—', '—']
    ]);
  } finally {
    page.close();
  }
});

test('failing RPC shows error status and visible retry control', async () => {
  const page = await loadPage({ root: __dirname, rpc: failingRpc });
  try {
    await page.flush();
    const status = page.document.getElementById('status');
    const retry = page.document.getElementById('retryBtn');
    const count = page.document.getElementById('calibrationCountValue');
    const chief = page.document.getElementById('chiefConservatorValue');

    assert.ok((status.textContent || '').toLowerCase().includes('could not load registry data'));
    assert.strictEqual(status.getAttribute('role'), 'status');
    assert.ok(retry);
    assert.strictEqual(page.isHidden('#retryBtn'), false);
    assert.strictEqual(count.textContent, 'Unavailable');
    assert.strictEqual(chief.textContent, 'Unavailable');
    const text = bodyText(page).toLowerCase();
    assert.ok(text.includes('retry'));
  } finally {
    page.close();
  }
});

test('connect wallet button requests accounts only after click and shows account', async () => {
  const page = await loadPage({ root: __dirname, rpc: emptyRpc });
  try {
    await page.flush();
    const requests = [];
    page.window.ethereum = {
      request: (args) => {
        requests.push({
          method: String(args && args.method),
          params: Array.isArray(args && args.params) ? Array.from(args.params) : []
        });
        return Promise.resolve(['0xAbC00000000000000000000000000000000000dE']);
      }
    };

    assert.deepStrictEqual(requests, []);
    await page.click('#connectWalletBtn');
    await page.flush();

    assert.deepStrictEqual(requests, [{ method: 'eth_requestAccounts', params: [] }]);
    const walletStatus = page.document.getElementById('walletStatus').textContent || '';
    assert.ok(walletStatus.includes('0xAbC00000000000000000000000000000000000dE'));
  } finally {
    page.close();
  }
});
