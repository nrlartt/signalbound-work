const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const CONTRACT = '0x505f03DCa230d38B442291A5987B030186989E45';
const DIRECTOR = '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
const ANALYST = '0x1111111111111111111111111111111111111111';
const LONG_UTF8 = 'Merhaba 🌍 — İstanbul';

function word(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function addressWord(addr) {
  return addr.toLowerCase().replace(/^0x/, '').padStart(64, '0');
}

function bytes32TextWord(text) {
  const bytes = new TextEncoder().encode(text);
  const padded = new Uint8Array(32);
  padded.set(bytes.slice(0, 32), 0);
  return Array.from(padded).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function makeRpc(mode) {
  return async function rpc(method, params) {
    if (mode === 'fail') throw new Error('RPC unavailable');
    const data = params && params[0] ? (params[0].data || '') : '';
    if (data.startsWith('0x639b04b4')) return '0x' + addressWord(DIRECTOR);
    if (data.startsWith('0xda112e21')) return '0x' + word(mode === 'empty' ? 0 : 1);
    if (data.startsWith('0x07e72129')) {
      const code = bytes32TextWord(LONG_UTF8);
      return '0x' + code + word(1) + word(1) + word(0);
    }
    if (data.startsWith('0x45aff0f7')) {
      return '0x' + word(1200) + word(30) + addressWord(ANALYST) + word(1700000000) + word(0);
    }
    throw new Error('Unexpected call');
  };
}

test('empty state settles to ready with rendered values', async () => {
  const page = await loadPage({ root: __dirname, rpc: makeRpc('empty') });
  try {
    await page.flush();
    assert.strictEqual(page.document.getElementById('status').textContent, '0 samples');
    assert.strictEqual(page.document.getElementById('sample-count').textContent, '0');
    assert.strictEqual(page.document.getElementById('lab-director').textContent.toLowerCase(), DIRECTOR.toLowerCase());
    assert.strictEqual(page.document.getElementById('contract-address').textContent, CONTRACT);
    assert.strictEqual(page.isHidden('#empty-state'), false);
    assert.strictEqual(page.document.getElementById('sample-list').children.length, 0);
  } finally {
    page.close();
  }
});

test('populated sample renders decoded values and filter works', async () => {
  const page = await loadPage({ root: __dirname, rpc: makeRpc('one') });
  try {
    await page.flush();
    assert.strictEqual(page.document.getElementById('sample-count').textContent, '1');
    assert.strictEqual(page.document.getElementById('lab-director').textContent.toLowerCase(), DIRECTOR.toLowerCase());
    assert.strictEqual(page.document.getElementById('status').textContent, '1 samples loaded');

    const list = page.document.getElementById('sample-list');
    assert.strictEqual(list.children.length, 1);
    const listText = list.textContent;
    assert.ok(listText.includes(LONG_UTF8));
    assert.ok(listText.includes('Charcoal'));
    assert.ok(listText.includes('1200 ± 30 BP'));
    assert.ok(listText.includes('Pretreated'));

    const timelineText = page.document.getElementById('timeline').textContent;
    assert.ok(timelineText.includes(LONG_UTF8));
    assert.ok(timelineText.includes('1200 BP'));

    const filter = page.document.getElementById('material-filter');
    assert.strictEqual(filter.value, 'all');
    assert.ok(filter.options.length >= 5);

    await page.select('#material-filter', '1');
    await page.flush();
    assert.strictEqual(page.document.getElementById('sample-list').children.length, 1);
    assert.ok(page.document.getElementById('sample-list').textContent.includes(LONG_UTF8));

    await page.select('#material-filter', '2');
    await page.flush();
    assert.strictEqual(page.document.getElementById('sample-list').children.length, 0);
  } finally {
    page.close();
  }
});

test('failing RPC shows error and retry control', async () => {
  const page = await loadPage({ root: __dirname, rpc: makeRpc('fail') });
  try {
    await page.flush();
    const status = page.document.getElementById('status').textContent;
    assert.ok(status.includes('RPC unavailable'));
    assert.strictEqual(page.isHidden('#error-state'), false);
    assert.strictEqual(page.isHidden('#retry-load'), false);
    assert.strictEqual(page.document.getElementById('retry-load').textContent, 'Retry');
  } finally {
    page.close();
  }
});

test('connect wallet requests accounts only after click', async () => {
  const page = await loadPage({ root: __dirname, rpc: makeRpc('empty') });
  try {
    let requested = false;
    page.window.ethereum = {
      request: async ({ method }) => {
        requested = method === 'eth_requestAccounts';
        return ['0xabc123'];
      }
    };
    assert.strictEqual(requested, false);
    await page.click('#connect-wallet');
    await page.flush();
    assert.strictEqual(requested, true);
    assert.strictEqual(page.document.getElementById('wallet-account').textContent, '0xabc123');
  } finally {
    page.close();
  }
});
