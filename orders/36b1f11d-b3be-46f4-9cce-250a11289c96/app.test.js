const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const CONTRACT_ADDRESS = '0xb3F92D398B3f498ddDBAa20f8127a3b6B0cB51Ed';
const ARCHIVIST = '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
const NEIGHBOURHOOD = 'Merhaba 🌍 — İstanbul';

function word(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function addressWord(addr) {
  return String(addr).replace(/^0x/, '').toLowerCase().padStart(64, '0');
}

function encodeInt16(value) {
  let n = BigInt(value);
  if (n < 0n) n += 1n << 16n;
  return n.toString(16).padStart(64, '0');
}

function encodeStringResult(id, text, retired) {
  const bytes = new TextEncoder().encode(text);
  const offset = 96;
  let hex = word(id) + word(offset) + word(retired ? 1 : 0) + word(bytes.length);
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  while (hex.length % 64 !== 0) hex += '0';
  return '0x' + hex;
}

function makeRpc(mode) {
  return function rpc(method, params) {
    if (method !== 'eth_call') throw new Error('unexpected method');
    const data = String(params[0].data || '').replace(/^0x/, '').toLowerCase();
    if (mode === 'fail') throw new Error('RPC unavailable');
    if (data.startsWith('5b70fdd7')) {
      return '0x' + addressWord(ARCHIVIST);
    }
    if (data.startsWith('ffeb20f8')) {
      return mode === 'empty' ? '0x' + word(0) : '0x' + word(1);
    }
    if (data.startsWith('455268d1')) {
      return encodeStringResult(1, NEIGHBOURHOOD, false);
    }
    if (data.startsWith('d05a6425')) {
      return '0x' + word(mode === 'empty' ? 0 : 1);
    }
    if (data.startsWith('8ce42da5')) {
      return '0x' + encodeInt16(-50) + encodeInt16(120) + word(35) + encodeInt16(170);
    }
    throw new Error('unknown selector');
  };
}

test('empty archive shows empty state and ready status', async () => {
  const page = await loadPage({ root: __dirname, rpc: makeRpc('empty') });
  try {
    const status = page.document.querySelector('[role="status"][aria-live="polite"]');
    const emptyState = page.document.getElementById('empty-state');
    const countEl = page.document.getElementById('tower-count');
    const archivistEl = page.document.getElementById('archivist-address');
    assert.ok(status);
    assert.strictEqual(status.textContent, 'No towers yet. 0 towers registered.');
    assert.strictEqual(emptyState.hidden, false);
    const emptyMessage = page.document.getElementById('empty-message');
    assert.ok(emptyMessage.textContent.includes('No towers yet'));
    const list = page.document.getElementById('tower-list');
    assert.strictEqual(list.textContent, '');
    assert.strictEqual(countEl.textContent, '0');
    assert.strictEqual(archivistEl.textContent, ARCHIVIST.toLowerCase());
  } finally {
    page.close();
  }
});

test('populated archive renders tower values and filter options', async () => {
  const page = await loadPage({ root: __dirname, rpc: makeRpc('populated') });
  try {
    const status = page.document.querySelector('[role="status"][aria-live="polite"]');
    const list = page.document.getElementById('tower-list');
    const filter = page.document.getElementById('tower-filter');
    const archivistEl = page.document.getElementById('archivist-address');
    const countEl = page.document.getElementById('tower-count');
    assert.ok(list);
    assert.ok(filter);
    assert.strictEqual(status.textContent, '1 tower loaded');
    assert.strictEqual(countEl.textContent, '1');
    assert.strictEqual(archivistEl.textContent, ARCHIVIST.toLowerCase());
    assert.strictEqual(filter.options.length, 1);
    assert.strictEqual(filter.options[0].value, '1');
    assert.strictEqual(filter.options[0].textContent, NEIGHBOURHOOD);
    const heading = list.querySelector('h2');
    assert.strictEqual(heading.textContent, NEIGHBOURHOOD);
    const meta = list.querySelector('.meta');
    assert.strictEqual(meta.textContent, 'Tower 1');
    const readingValues = list.querySelectorAll('.reading-grid div');
    assert.strictEqual(readingValues.length, 2);
    assert.strictEqual(readingValues[0].textContent, 'Indoor-5.0 °C');
    assert.strictEqual(readingValues[1].textContent, 'Outdoor12.0 °C');
    assert.ok(list.textContent.includes('Average cooling difference: 17.0 °C'));
    await page.select('#tower-filter', '1');
    assert.strictEqual(filter.value, '1');
  } finally {
    page.close();
  }
});

test('failing RPC shows error state and retry control', async () => {
  const page = await loadPage({ root: __dirname, rpc: makeRpc('fail') });
  try {
    const errorState = page.document.getElementById('error-state');
    const retryButton = page.document.getElementById('retry-button');
    const status = page.document.querySelector('[role="status"][aria-live="polite"]');
    assert.strictEqual(errorState.hidden, false);
    assert.ok(retryButton);
    assert.strictEqual(status.textContent, 'Could not load archive: RPC unavailable');
  } finally {
    page.close();
  }
});
