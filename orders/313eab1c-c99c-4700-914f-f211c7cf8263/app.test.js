const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function word(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function encodeString(s) {
  const bytes = Buffer.from(s, 'utf8');
  const len = bytes.length;
  const paddedLen = Math.ceil(len / 32) * 32;
  let hex = word(len);
  for (let i = 0; i < paddedLen; i++) {
    const b = i < len ? bytes[i] : 0;
    hex += b.toString(16).padStart(2, '0');
  }
  return hex;
}

function makeLog(id, authorHex, message, timestamp) {
  const head = word(64) + word(timestamp);
  const tail = encodeString(message);
  const topicId = '0x' + word(id);
  const topicAuthor = '0x' + word(BigInt(authorHex));
  return {
    address: '0x2473544d4bc0a28e2c0b9a639178f776197dcc9a',
    topics: ['0x' + word(0), topicId, topicAuthor],
    data: '0x' + head + tail
  };
}

const longMessage = "Merhaba 🌍 — İstanbul'dan uzun bir misafir defteri notu";
const authorA = '0x00000000000000000000000000000000000000ab';

function readFixture(method, params) {
  if (method === 'eth_call') {
    const data = params && params[0] && params[0].data ? params[0].data : '';
    if (data.indexOf('0x317a4c76') === 0) {
      return '0x' + word(1);
    }
    if (data.indexOf('0x200894a9') === 0) {
      return '0x' + word(0);
    }
    return '0x' + word(0);
  }
  if (method === 'eth_getLogs') {
    return [makeLog(1, authorA, longMessage, 1704067200)];
  }
  throw new Error('unexpected method ' + method);
}

function emptyFixture(method) {
  if (method === 'eth_call') {
    return '0x' + word(0);
  }
  if (method === 'eth_getLogs') {
    return [];
  }
  throw new Error('unexpected method ' + method);
}

function failingFixture() {
  throw new Error('rpc unavailable');
}

test('renders note count and decoded long UTF-8 message', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  try {
    await page.flush();
    assert.strictEqual(page.document.getElementById('note-count').textContent, '1');
    const listText = page.document.getElementById('notes-list').textContent;
    assert.ok(listText.includes(longMessage));
    assert.ok(listText.includes('#1'));
    assert.ok(listText.includes('0x00000000000000000000000000000000000000ab'));
    assert.strictEqual(page.document.getElementById('status').textContent, '1 notes loaded');
  } finally {
    page.close();
  }
});

test('filter is populated from fixture and can be selected', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  try {
    await page.flush();
    const filter = page.document.getElementById('notes-filter');
    assert.ok(filter.options.length >= 2);
    const authorValue = filter.options[1].value;
    assert.ok(authorValue.toLowerCase().indexOf('ab') !== -1);
    await page.select('#notes-filter', authorValue);
    await page.flush();
    const listText = page.document.getElementById('notes-list').textContent;
    assert.ok(listText.includes(longMessage));
  } finally {
    page.close();
  }
});

test('empty state settles to ready', async () => {
  const page = await loadPage({ root: __dirname, rpc: emptyFixture });
  try {
    await page.flush();
    assert.strictEqual(page.document.getElementById('note-count').textContent, '0');
    assert.strictEqual(page.document.getElementById('status').textContent, '0 notes posted');
    assert.strictEqual(page.isHidden('#notes-empty'), false);
  } finally {
    page.close();
  }
});

test('failing rpc shows error and retry control', async () => {
  const page = await loadPage({ root: __dirname, rpc: failingFixture });
  try {
    await page.flush();
    const status = page.document.getElementById('status').textContent;
    assert.ok(status.indexOf('Error') !== -1);
    assert.strictEqual(page.isHidden('#retry'), false);
  } finally {
    page.close();
  }
});
