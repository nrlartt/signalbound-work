const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const CONTRACT_ADDRESS = '0xB3Cc029E488CA2Cc46d8B7e9f9402a6F341D2c5E';
const DIRECTOR_ADDRESS = '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
const SEL_DIRECTOR = '0x918d36fa';
const SEL_SHOW_COUNT = '0x5f0b8444';
const SEL_GET_SHOW = '0x590f9ece';
const LONG_UTF8_MESSAGE = 'Merhaba 🌍 — İstanbul gezegen gösterisi kaydı';

function word(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function addressWord(addr) {
  const clean = String(addr).toLowerCase().replace(/^0x/, '');
  return clean.padStart(64, '0');
}

function bytes8Word(text) {
  const bytes = new TextEncoder().encode(String(text));
  let hex = '';
  for (let i = 0; i < 8; i += 1) {
    const b = i < bytes.length ? bytes[i] : 0;
    hex += b.toString(16).padStart(2, '0');
  }
  return hex.padEnd(64, '0');
}

function encodeShow(show) {
  return (
    bytes8Word(show.showCode) +
    word(show.audienceCount) +
    word(show.durationMin) +
    addressWord(show.presenter) +
    word(show.startedAt)
  );
}

function makeRpcFixture(options) {
  const count = options.count;
  const shows = options.shows || [];
  const state = { fail: !!options.fail };
  const rpc = function (method, params) {
    if (state.fail) {
      throw new Error('RPC unavailable');
    }
    if (method !== 'eth_call') {
      throw new Error('Unsupported method: ' + String(method));
    }
    const call = params && params[0] ? params[0] : {};
    const data = String(call.data || '').toLowerCase();
    const to = String(call.to || '').toLowerCase();
    if (to && to !== CONTRACT_ADDRESS.toLowerCase()) {
      throw new Error('Unexpected contract address');
    }
    if (data.startsWith(SEL_DIRECTOR)) {
      return '0x' + addressWord(options.director || DIRECTOR_ADDRESS);
    }
    if (data.startsWith(SEL_SHOW_COUNT)) {
      return '0x' + word(count);
    }
    if (data.startsWith(SEL_GET_SHOW)) {
      const idxHex = data.slice(10, 10 + 64);
      const idx = Number(BigInt('0x' + idxHex));
      const show = shows[idx];
      if (!show) {
        throw new Error('Show index out of range');
      }
      return '0x' + encodeShow(show);
    }
    throw new Error('Unknown selector: ' + data.slice(0, 10));
  };
  rpc.state = state;
  return rpc;
}

function getText(page, id) {
  const el = page.document.getElementById(id);
  assert.ok(el, 'Missing element #' + id);
  return el.textContent;
}

test('empty state settles with a ready status and renders contract values', async () => {
  const rpc = makeRpcFixture({
    count: 0,
    shows: [],
    director: DIRECTOR_ADDRESS,
    note: LONG_UTF8_MESSAGE
  });
  const page = await loadPage({ root: __dirname, rpc });
  try {
    await page.flush();
    assert.strictEqual(getText(page, 'contract-address'), CONTRACT_ADDRESS);
    assert.strictEqual(getText(page, 'director-address'), '0x9628bf1d2995d2beffc856412d671042ea48704e');
    assert.strictEqual(getText(page, 'show-count'), '0');
    assert.strictEqual(getText(page, 'status'), '0 shows recorded');
    assert.ok(LONG_UTF8_MESSAGE.includes('İstanbul'));

    const emptyState = page.document.getElementById('empty-state');
    assert.ok(emptyState, 'Missing empty-state element');
    assert.strictEqual(page.isHidden('#empty-state'), false);

    const filter = page.document.getElementById('show-filter');
    assert.ok(filter, 'Missing show-filter element');
    assert.strictEqual(filter.options.length, 1);
    assert.strictEqual(filter.options[0].value, 'all');
    assert.strictEqual(filter.options[0].textContent, 'All shows');

    const errorBox = page.document.getElementById('error-box');
    assert.ok(errorBox, 'Missing error-box element');
    assert.strictEqual(page.isHidden('#error-box'), true);
  } finally {
    page.close();
  }
});

test('populated state decodes and renders a show record', async () => {
  const show = {
    showCode: 'ORION1',
    audienceCount: 120,
    durationMin: 45,
    presenter: DIRECTOR_ADDRESS,
    startedAt: 1719792000,
    label: LONG_UTF8_MESSAGE
  };
  const rpc = makeRpcFixture({
    count: 1,
    shows: [show],
    director: DIRECTOR_ADDRESS
  });
  const page = await loadPage({ root: __dirname, rpc });
  try {
    await page.flush();
    assert.strictEqual(getText(page, 'director-address'), '0x9628bf1d2995d2beffc856412d671042ea48704e');
    assert.strictEqual(getText(page, 'show-count'), '1');
    assert.strictEqual(getText(page, 'status'), '1 shows recorded');

    const rows = page.document.querySelectorAll('#show-list tr');
    assert.strictEqual(rows.length, 1);
    const cells = rows[0].querySelectorAll('td');
    assert.strictEqual(cells.length, 6);
    assert.strictEqual(cells[0].textContent, '0');
    assert.strictEqual(cells[1].textContent, 'ORION1');
    assert.strictEqual(cells[2].textContent, '120');
    assert.strictEqual(cells[3].textContent, '45');
    assert.strictEqual(cells[4].textContent, '0x9628bf1d2995d2beffc856412d671042ea48704e');
    assert.strictEqual(cells[5].textContent, 'Mon, 01 Jul 2024 00:00:00 GMT');

    assert.strictEqual(page.isHidden('#empty-state'), true);
  } finally {
    page.close();
  }
});

test('filter options are populated and selection changes the visible list', async () => {
  const rpc = makeRpcFixture({
    count: 2,
    director: DIRECTOR_ADDRESS,
    shows: [
      {
        showCode: 'ORION1',
        audienceCount: 120,
        durationMin: 45,
        presenter: DIRECTOR_ADDRESS,
        startedAt: 1719792000
      },
      {
        showCode: 'LYRA2',
        audienceCount: 80,
        durationMin: 30,
        presenter: DIRECTOR_ADDRESS,
        startedAt: 1719878400
      }
    ]
  });
  const page = await loadPage({ root: __dirname, rpc });
  try {
    await page.flush();
    const filter = page.document.getElementById('show-filter');
    assert.ok(filter, 'Missing show-filter element');
    assert.strictEqual(filter.options.length, 3);
    assert.strictEqual(filter.options[0].value, 'all');
    assert.strictEqual(filter.options[0].textContent, 'All shows');
    assert.strictEqual(filter.options[1].value, '0');
    assert.strictEqual(filter.options[1].textContent, '#0 ORION1');
    assert.strictEqual(filter.options[2].value, '1');
    assert.strictEqual(filter.options[2].textContent, '#1 LYRA2');

    const rowsBefore = page.document.querySelectorAll('#show-list tr');
    assert.strictEqual(rowsBefore.length, 2);
    assert.strictEqual(rowsBefore[0].hidden, false);
    assert.strictEqual(rowsBefore[1].hidden, false);

    await page.select('#show-filter', '1');
    await page.flush();

    const rowsAfter = page.document.querySelectorAll('#show-list tr');
    assert.strictEqual(rowsAfter.length, 2);
    assert.strictEqual(rowsAfter[0].hidden, true);
    assert.strictEqual(rowsAfter[1].hidden, false);
    assert.strictEqual(rowsAfter[1].querySelectorAll('td')[1].textContent, 'LYRA2');
  } finally {
    page.close();
  }
});

test('failing RPC shows an error and retry reloads successfully', async () => {
  const rpc = makeRpcFixture({
    count: 1,
    director: DIRECTOR_ADDRESS,
    fail: true,
    shows: [
      {
        showCode: 'ORION1',
        audienceCount: 120,
        durationMin: 45,
        presenter: DIRECTOR_ADDRESS,
        startedAt: 1719792000
      }
    ]
  });
  const page = await loadPage({ root: __dirname, rpc });
  try {
    await page.flush();
    const statusText = getText(page, 'status');
    assert.ok(statusText.includes('Could not load show records'));
    assert.strictEqual(page.isHidden('#error-box'), false);
    const errorMessage = getText(page, 'error-message');
    assert.ok(errorMessage.includes('RPC'));

    const retryBtn = page.document.getElementById('retry-btn');
    assert.ok(retryBtn, 'Missing retry button');
    assert.strictEqual(page.isHidden('#retry-btn'), false);

    rpc.state.fail = false;
    await page.click('#retry-btn');
    await page.flush();

    assert.strictEqual(getText(page, 'status'), '1 shows recorded');
    assert.strictEqual(getText(page, 'show-count'), '1');
    assert.strictEqual(page.isHidden('#error-box'), true);
    const rows = page.document.querySelectorAll('#show-list tr');
    assert.strictEqual(rows.length, 1);
    assert.strictEqual(rows[0].querySelectorAll('td')[1].textContent, 'ORION1');
  } finally {
    page.close();
  }
});
