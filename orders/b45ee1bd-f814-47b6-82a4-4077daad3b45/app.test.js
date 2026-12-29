const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const CONTRACT = '0x94C9dc3f52B9C4e57a778369FeFc69f659b1b66f';
const word = (value) => BigInt(value).toString(16).padStart(64, '0');
const addrWord = (value) => '0'.repeat(24) + value.replace(/^0x/, '').toLowerCase();
const bytes32Word = (text) => Array.from(new TextEncoder().encode(text)).map((b) => b.toString(16).padStart(2, '0')).join('').padEnd(64, '0');

const STOP_NAME = 'Merhaba 🌍 — İstanbul flüt';

function rpcFixture(mode) {
  return async (method, params, url) => {
    if (mode === 'fail') throw new Error('RPC unavailable');
    const data = String(params[0].data || '').toLowerCase();
    if (data.startsWith('0x73cd8336')) return '0x' + word(mode === 'empty' ? 0 : 1);
    if (data.startsWith('0x402ff0db')) {
      return '0x' + addrWord('0x1111111111111111111111111111111111111111') + bytes32Word(STOP_NAME) + word(1) + word(1) + word(1) + word(1);
    }
    if (data.startsWith('0xc9b9307a')) return '0x' + word(32) + word(1) + word(60);
    if (data.startsWith('0xe0879b9d')) return '0x' + word(10) + word(2) + word(1);
    throw new Error('unexpected call ' + data);
  };
}

test('empty state settles and shows no sessions', async () => {
  const page = await loadPage({ root: __dirname, rpc: rpcFixture('empty') });
  try {
    await page.flush();
    assert.strictEqual(page.document.getElementById('session-count').textContent, '0');
    assert.strictEqual(page.document.getElementById('status').textContent, '0 sessions recorded');
    assert.strictEqual(page.isHidden('#empty-state'), false);
    assert.strictEqual(page.isHidden('#error-state'), true);
    assert.strictEqual(page.document.getElementById('session-list').children.length, 0);
  } finally {
    page.close();
  }
});

test('populated session renders details pipes and green keyboard', async () => {
  const page = await loadPage({ root: __dirname, rpc: rpcFixture('populated') });
  try {
    await page.flush();
    assert.strictEqual(page.document.getElementById('session-count').textContent, '1');
    await page.click('#session-list li');
    await page.flush();
    assert.strictEqual(page.document.getElementById('session-stop').textContent, STOP_NAME);
    assert.strictEqual(page.document.getElementById('session-organ').textContent, '1');
    assert.strictEqual(page.document.getElementById('session-tuner').textContent, '0x1111111111111111111111111111111111111111');
    assert.strictEqual(page.document.getElementById('session-closed').textContent, 'Yes');
    assert.strictEqual(page.document.getElementById('session-satisfactory').textContent, 'Yes');
    const rows = page.document.querySelectorAll('#pipe-table-body tr');
    assert.strictEqual(rows.length, 1);
    const cells = rows[0].querySelectorAll('td');
    assert.strictEqual(cells.length, 3);
    assert.strictEqual(cells[0].textContent, '60');
    assert.strictEqual(cells[1].textContent, '10');
    assert.strictEqual(cells[2].textContent, '2');
    const keys = page.document.querySelectorAll('#piano-keyboard .key');
    assert.strictEqual(keys.length, 1);
    assert.ok(keys[0].classList.contains('ok'));
    assert.strictEqual(keys[0].textContent, '60');
  } finally {
    page.close();
  }
});

test('failing rpc shows error and retry control', async () => {
  const page = await loadPage({ root: __dirname, rpc: rpcFixture('fail') });
  try {
    await page.flush();
    assert.strictEqual(page.isHidden('#error-state'), false);
    assert.ok(page.document.getElementById('status').textContent.includes('Unable to read sessions'));
    assert.strictEqual(page.isHidden('#retry'), false);
  } finally {
    page.close();
  }
});
