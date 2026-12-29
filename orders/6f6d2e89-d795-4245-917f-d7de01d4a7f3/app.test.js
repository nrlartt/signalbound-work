const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const CONTRACT = '0xafAE89295C21B5235EAe1737700bA7a4A5449687';
const word = (value) => BigInt(value).toString(16).padStart(64, '0');
const textToBytesHex = (text) => {
  const bytes = new TextEncoder().encode(text);
  let hex = '';
  for (const byte of bytes) hex += byte.toString(16).padStart(2, '0');
  const lengthWord = word(bytes.length);
  const offsetWord = word(32);
  const paddedLength = Math.ceil(bytes.length / 32) * 32;
  let data = hex;
  while (data.length < paddedLength * 2) data += '00';
  return offsetWord + lengthWord + data;
};

function makeRpc(mode) {
  const inspector = '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
  const note = 'Merhaba \u{1F30D} \u2014 \u0130stanbul';
  const noteHex = textToBytesHex(note);
  const statuses = [0, 1, 2, 0, 1];
  const updated = 1700000000n;

  return (method, params) => {
    if (mode === 'fail') throw new Error('RPC unavailable');
    const data = String(params[0].data || '').toLowerCase();
    if (data === 'ed2cee9e') return '0x' + word(0).slice(0, 24) + inspector.slice(2);
    if (data === 'cfaf380e') return '0x' + word(3);
    const galleryMatch = data.match(/^(6392d5aa|4279167e|ba48616e)([0-9a-f]{64})$/);
    if (galleryMatch) {
      const gallery = Number(BigInt('0x' + galleryMatch[2]));
      if (galleryMatch[1] === '6392d5aa') return '0x' + word(statuses[gallery - 1]);
      if (galleryMatch[1] === '4279167e') return '0x' + noteHex;
      return '0x' + word(updated);
    }
    throw new Error('Unknown eth_call');
  };
}

test('wallet button requests accounts and shows the connected account', async () => {
  const page = await loadPage({ root: __dirname, rpc: makeRpc('ok') });
  try {
    page.window.ethereum = {
      request: async ({ method }) => {
        assert.equal(method, 'eth_requestAccounts');
        return ['0x1111111111111111111111111111111111111111'];
      }
    };
    await page.click('#connect-wallet');
    await page.flush();
    assert.equal(page.document.getElementById('account').textContent, '0x1111111111111111111111111111111111111111');
  } finally {
    page.close();
  }
});

test('populated read renders all five galleries and decodes the long UTF-8 note', async () => {
  const page = await loadPage({ root: __dirname, rpc: makeRpc('ok') });
  try {
    await page.flush();
    assert.equal(page.document.getElementById('open-count').textContent, '3');
    assert.equal(page.document.querySelectorAll('.gallery-card').length, 5);
    const body = page.document.body.textContent;
    assert.ok(body.includes('Merhaba \u{1F30D} \u2014 \u0130stanbul'));
    assert.ok(body.includes('Gallery state ready.'));
    assert.equal(page.document.getElementById('empty-state').hidden, true);
  } finally {
    page.close();
  }
});

test('failing RPC shows an error and a retry control', async () => {
  const page = await loadPage({ root: __dirname, rpc: makeRpc('fail') });
  try {
    await page.flush();
    assert.equal(page.document.getElementById('error-state').hidden, false);
    assert.ok(page.document.getElementById('error-message').textContent.length > 0);
    assert.ok(page.document.getElementById('retry') !== null);
  } finally {
    page.close();
  }
});
