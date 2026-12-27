const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const LONG_MSG = 'Merhaba 🌍 — İstanbul kaleidoscope workshop: a long UTF-8 message for decoding checks';
const SHORT_MSG = 'Mérhaba';

function readFixture(method, params, url) {
  if (method === 'eth_getBalance') {
    return '0x' + (1234567890123456789n).toString(16);
  }
  if (method === 'eth_chainId') {
    return '0xaa36a7';
  }
  return null;
}

test('MirrorKit formats wei and USDC with BigInt', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  try {
    const MirrorKit = page.window.MirrorKit;
    assert.strictEqual(MirrorKit.formatWei('1000000000000000000'), '1.000000000000000000');
    assert.strictEqual(MirrorKit.formatUsdc('1234567'), '1.234567');
    assert.strictEqual(MirrorKit.padWord(255), '0'.repeat(62) + 'ff');
  } finally {
    await page.close();
  }
});

test('connect button reports no wallet in the isolated DOM', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  try {
    await page.click('#connect-btn');
    await page.flush();
    const account = page.document.getElementById('account');
    assert.strictEqual(account.textContent, 'No wallet found. Install a browser wallet to continue.');
  } finally {
    await page.close();
  }
});

test('renders stored trax results and gas cap including multi-byte UTF-8 message', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  try {
    page.window.localStorage.setItem('mirror.trax', LONG_MSG);
    page.window.localStorage.setItem('mirror.gascap', '150000');
    page.window.refreshStored();
    await page.flush();
    const trax = page.document.getElementById('trax-results');
    const cap = page.document.getElementById('gas-cap');
    assert.strictEqual(trax.textContent, LONG_MSG);
    assert.strictEqual(cap.textContent, '150000');
    assert.ok(trax.textContent.includes('Merhaba 🌍'));
    assert.ok(trax.textContent.includes('İstanbul'));
  } finally {
    await page.close();
  }
});

test('renders empty state and short non-ASCII message, and retry refreshes', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  try {
    page.window.localStorage.removeItem('mirror.trax');
    page.window.localStorage.removeItem('mirror.gascap');
    page.window.refreshStored();
    await page.flush();
    const trax = page.document.getElementById('trax-results');
    const cap = page.document.getElementById('gas-cap');
    assert.strictEqual(trax.textContent, 'No Trax results yet.');
    assert.strictEqual(cap.textContent, 'No saved gas cap.');

    page.window.localStorage.setItem('mirror.trax', SHORT_MSG);
    page.window.refreshStored();
    await page.flush();
    assert.strictEqual(trax.textContent, SHORT_MSG);

    await page.click('#retry-btn');
    await page.flush();
    assert.strictEqual(trax.textContent, SHORT_MSG);
  } finally {
    await page.close();
  }
});

test('failing RPC shows error path with retry control and rendered values', async () => {
  const page = await loadPage({ root: __dirname, rpc: function (method) {
    if (method === 'eth_getBalance') {
      throw new Error('RPC unavailable');
    }
    if (method === 'eth_chainId') {
      return '0xaa36a7';
    }
    return null;
  } });
  try {
    page.window.localStorage.setItem('mirror.trax', 'Removed entry shown as removed');
    page.window.localStorage.removeItem('mirror.gascap');
    page.window.refreshStored();
    await page.flush();
    const trax = page.document.getElementById('trax-results');
    const cap = page.document.getElementById('gas-cap');
    const retry = page.document.getElementById('retry-btn');
    assert.strictEqual(trax.textContent, 'Removed entry shown as removed');
    assert.strictEqual(cap.textContent, 'No saved gas cap.');
    assert.ok(retry);
    await page.click('#retry-btn');
    await page.flush();
    assert.strictEqual(trax.textContent, 'Removed entry shown as removed');
  } finally {
    await page.close();
  }
});
