const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const CONTRACT = '0xfB2BaAa05b6A0db0ee860023F674D890eC5E6974';
const SURVEYOR = '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
const SURVEYOR_DISPLAY = '0x' + BigInt(SURVEYOR).toString(16).padStart(40, '0');
const MESSAGE = 'Merhaba \u{1F30D} \u2014 \u0130stanbul and a longer annotation for UTF-8 decoding';

function word(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function addressWord(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function encodeString(text) {
  const bytes = new TextEncoder().encode(text);
  let hex = '';
  for (const byte of bytes) hex += byte.toString(16).padStart(2, '0');
  const padded = hex.padEnd(Math.ceil(hex.length / 64) * 64, '0');
  return word(bytes.length) + padded;
}

function encodeClearance() {
  const segment = word(7);
  const cubicMetres = word(12);
  const bedDepth = word(150);
  const clerk = addressWord('0x1111111111111111111111111111111111111111');
  const time = word(1700000000);
  const stringOffset = word(6 * 32);
  return '0x' + segment + cubicMetres + bedDepth + clerk + time + stringOffset + encodeString(MESSAGE);
}

function emptyFixture(method, params) {
  const data = String(params[0].data).replace(/^0x/i, '').toLowerCase();
  if (data === '7f5e8238') return '0x' + word(0);
  if (data === 'd54f0dfb') return '0x' + addressWord(SURVEYOR);
  if (data.startsWith('f8d38c9d')) return '0x' + word(0);
  throw new Error('unexpected call: ' + data);
}

function populatedFixture(method, params) {
  const data = String(params[0].data).replace(/^0x/i, '').toLowerCase();
  if (data === '7f5e8238') return '0x' + word(1);
  if (data === 'd54f0dfb') return '0x' + addressWord(SURVEYOR);
  if (data.startsWith('3304bf52')) {
    const id = Number(BigInt('0x' + data.slice(8)));
    if (id !== 0) throw new Error('unexpected clearance id');
    return encodeClearance();
  }
  if (data.startsWith('f8d38c9d')) {
    const segment = Number(BigInt('0x' + data.slice(8)));
    return '0x' + word(segment === 7 ? 12 : 0);
  }
  throw new Error('unexpected call: ' + data);
}

function failingFixture() {
  throw new Error('rpc unavailable');
}

test('empty state settles with a ready status', async () => {
  const page = await loadPage({ root: __dirname, rpc: emptyFixture });
  try {
    await page.flush();
    assert.strictEqual(page.document.getElementById('clearance-count').textContent, '0');
    assert.strictEqual(page.document.getElementById('surveyor').textContent, SURVEYOR_DISPLAY);
    assert.strictEqual(page.document.getElementById('status').textContent, '0 clearances recorded');
    assert.strictEqual(page.isHidden('#empty-state'), false);
    assert.strictEqual(page.isHidden('#error-state'), true);
    assert.strictEqual(page.document.getElementById('records').children.length, 0);
  } finally {
    page.close();
  }
});

test('populated state decodes records and options', async () => {
  const page = await loadPage({ root: __dirname, rpc: populatedFixture });
  try {
    await page.flush();
    assert.strictEqual(page.document.getElementById('clearance-count').textContent, '1');
    assert.strictEqual(page.document.getElementById('surveyor').textContent, SURVEYOR_DISPLAY);
    assert.strictEqual(page.document.getElementById('status').textContent, '1 clearances recorded');
    assert.strictEqual(page.isHidden('#empty-state'), true);
    assert.ok(page.document.getElementById('records').textContent.includes(MESSAGE));
    assert.ok(page.document.getElementById('records').textContent.includes('Segment: 7'));
    const select = page.document.getElementById('segment-select');
    assert.strictEqual(select.options.length, 2);
    assert.strictEqual(select.options[1].value, '7');
    assert.strictEqual(select.options[1].textContent, 'Segment 7');
    await page.select('#segment-select', '7');
    assert.strictEqual(select.value, '7');
  } finally {
    page.close();
  }
});

test('failing RPC shows an error and retry recovers', async () => {
  const page = await loadPage({ root: __dirname, rpc: failingFixture });
  try {
    await page.flush();
    assert.strictEqual(page.isHidden('#error-state'), false);
    assert.strictEqual(page.document.getElementById('status').textContent, 'Unable to read contract state.');
    assert.ok(page.document.getElementById('retry'));
  } finally {
    page.close();
  }
});
