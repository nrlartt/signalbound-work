const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const CONTRACT_ADDRESS = '0xD172441b9BCdFD44B16318756422cE7918b14Bae';
const CURATOR = '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
const LONG_CROP = 'Merhaba \u{1F30D} \u2014 \u0130stanbul';

function word(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function rpcFixture(mode) {
  return async function (method, params, url) {
    if (mode === 'error') throw new Error('RPC unavailable');
    const data = params && params[0] && params[0].data ? params[0].data : '';
    const selector = data.slice(0, 10);
    if (selector === '0xb9c3ee48') return '0x' + word(mode === 'empty' ? 0 : 1);
    if (selector === '0xe66f53b7') return '0x' + word(CURATOR);
    throw new Error('unexpected selector ' + selector);
  };
}

test('empty state settles to ready message', async () => {
  const page = await loadPage({ root: __dirname, rpc: rpcFixture('empty') });
  try {
    await page.flush();
    const status = page.document.getElementById('status');
    const empty = page.document.getElementById('empty-state');
    const count = page.document.getElementById('accession-count');
    const curator = page.document.getElementById('curator-address');
    assert.strictEqual(status.textContent, 'No accessions registered yet');
    assert.strictEqual(empty.hidden, false);
    assert.strictEqual(count.textContent, '0');
    assert.strictEqual(curator.textContent.toLowerCase(), CURATOR.toLowerCase());
    assert.ok(!page.isHidden('#refresh-accessions'));
  } finally {
    page.close();
  }
});

test('renderAccessions puts flagged accessions first', async () => {
  const page = await loadPage({ root: __dirname, rpc: rpcFixture('empty') });
  try {
    await page.flush();
    const App = page.window.site.App;
    App.renderAccessions([
      { code: 'BETA', cropName: 'Barley', seedCount: 300, lastGerminationPercent: 92, needsRegeneration: false },
      { code: 'ALPHA', cropName: LONG_CROP, seedCount: 400, lastGerminationPercent: 80, needsRegeneration: true }
    ]);
    const rows = page.document.querySelectorAll('#accessions-body tr');
    assert.strictEqual(rows.length, 2);
    assert.ok(rows[0].textContent.includes('ALPHA'));
    assert.ok(rows[0].textContent.includes(LONG_CROP));
    assert.ok(rows[0].classList.contains('flagged'));
    assert.ok(rows[1].textContent.includes('BETA'));
  } finally {
    page.close();
  }
});

test('failing RPC shows error and retry control', async () => {
  const page = await loadPage({ root: __dirname, rpc: rpcFixture('error') });
  try {
    await page.flush();
    const status = page.document.getElementById('status');
    assert.ok(status.textContent.startsWith('Error loading accessions:'));
    assert.ok(!page.isHidden('#refresh-accessions'));
  } finally {
    page.close();
  }
});

test('decodeAccession decodes tuple head words and UTF-8 crop', async () => {
  const page = await loadPage({ root: __dirname, rpc: rpcFixture('empty') });
  try {
    const App = page.window.site.App;
    const encoder = new page.window.TextEncoder();
    const cropBytes = encoder.encode(LONG_CROP);
    let cropHex = '';
    for (let i = 0; i < cropBytes.length; i++) cropHex += cropBytes[i].toString(16).padStart(2, '0');
    const codeText = 'ABC123';
    const codeBytes = new Uint8Array(16);
    for (let i = 0; i < codeText.length; i++) codeBytes[i] = codeText.charCodeAt(i);
    let codeHex = '';
    for (let i = 0; i < codeBytes.length; i++) codeHex += codeBytes[i].toString(16).padStart(2, '0');
    const codeWord = codeHex.padEnd(64, '0');
    const result = '0x' +
      codeWord +
      word(5 * 32) +
      word(400) +
      word(80) +
      word(1) +
      word(cropBytes.length) +
      cropHex;
    const decoded = App.decodeAccession(result);
    assert.strictEqual(decoded.code, 'ABC123');
    assert.strictEqual(decoded.cropName, LONG_CROP);
    assert.strictEqual(decoded.seedCount, 400n);
    assert.strictEqual(decoded.lastGerminationPercent, 80n);
    assert.strictEqual(decoded.needsRegeneration, true);
  } finally {
    page.close();
  }
});
