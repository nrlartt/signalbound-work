const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function word(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function encodeUint256(value) {
  return word(value);
}

function encodeAddress(address) {
  const clean = String(address).toLowerCase().replace(/^0x/, '');
  return clean.padStart(64, '0');
}

function bytes8WordFromAscii(text) {
  const bytes = Buffer.from(String(text), 'utf8');
  let hex = '';
  for (let i = 0; i < 8; i += 1) {
    const b = i < bytes.length ? bytes[i] : 0;
    hex += b.toString(16).padStart(2, '0');
  }
  return hex.padEnd(64, '0');
}

function bytes8HexFromAscii(text) {
  const bytes = Buffer.from(String(text), 'utf8');
  let hex = '';
  for (let i = 0; i < 8; i += 1) {
    const b = i < bytes.length ? bytes[i] : 0;
    hex += b.toString(16).padStart(2, '0');
  }
  return hex;
}

function utf8Hex(text) {
  return Buffer.from(String(text), 'utf8').toString('hex');
}

function padHexToWords(hex) {
  const clean = String(hex || '');
  const pad = (32 - ((clean.length / 2) % 32)) % 32;
  return clean + '0'.repeat(pad * 2);
}

function encodeDynamicBytesFromUtf8(text) {
  const dataHex = utf8Hex(text);
  const len = Buffer.from(String(text), 'utf8').length;
  return word(len) + padHexToWords(dataHex);
}

function encodeGetPatternResult(codeAscii, title, hookCount, isSealed, cardCount) {
  const head0 = bytes8WordFromAscii(codeAscii);
  const head1 = word(5 * 32);
  const head2 = word(hookCount);
  const head3 = word(isSealed ? 1 : 0);
  const head4 = word(cardCount);
  const tail = encodeDynamicBytesFromUtf8(title);
  return '0x' + head0 + head1 + head2 + head3 + head4 + tail;
}

function selectorFor(data) {
  return String(data || '').slice(0, 10).toLowerCase();
}

function argWord(data, index) {
  const clean = String(data || '').replace(/^0x/, '');
  const start = 8 + index * 64;
  return clean.slice(start, start + 64);
}

async function waitForText(page, selector, expected, attempts) {
  const max = attempts || 40;
  for (let i = 0; i < max; i += 1) {
    await page.flush();
    const el = page.document.querySelector(selector);
    const text = el ? (el.textContent || '') : '';
    if (text.indexOf(expected) !== -1) return text;
  }
  const el = page.document.querySelector(selector);
  return el ? (el.textContent || '') : '';
}

async function waitForCondition(page, fn, attempts) {
  const max = attempts || 40;
  for (let i = 0; i < max; i += 1) {
    await page.flush();
    const value = fn();
    if (value) return value;
  }
  return fn();
}

test('renders empty archive state and settled status', async () => {
  const curator = '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
  const rpc = (method, params) => {
    if (method === 'eth_call') {
      const data = params && params[0] ? params[0].data : '';
      const sel = selectorFor(data);
      if (sel === '0x29cd3347') return '0x' + encodeAddress(curator);
      if (sel === '0x75810496') return '0x' + encodeUint256(0);
      return '0x' + word(0);
    }
    if (method === 'eth_getLogs') return [];
    return '0x' + word(0);
  };

  const page = await loadPage({ root: __dirname, rpc });
  try {
    const statusText = await waitForText(page, '#status', 'No patterns registered.');
    assert.strictEqual(statusText, 'No patterns registered.');
    assert.strictEqual(page.document.getElementById('pattern-count').textContent, '0');
    assert.strictEqual(
      page.document.getElementById('curator-address').textContent.toLowerCase(),
      curator.toLowerCase()
    );
    assert.strictEqual(page.document.getElementById('empty-state').hidden, false);
    assert.strictEqual(page.document.getElementById('retry-btn').hidden, true);
    const options = page.document.querySelectorAll('#pattern-select option');
    assert.strictEqual(options.length, 1);
    assert.ok((options[0].textContent || '').indexOf('No patterns available') !== -1);
  } finally {
    page.close();
  }
});

test('renders one pattern, multi-byte title, and selected pattern cards', async () => {
  const curator = '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
  const title = 'Merhaba 🌍 — İstanbul dokuma kartları 001';
  const codeAscii = 'WEAVE001';
  const codeHex = bytes8HexFromAscii(codeAscii);
  const codeWord = bytes8WordFromAscii(codeAscii);
  const mask = 4042322160; // 0xF0F0F0F0 pattern value built as decimal runtime constant

  const rpc = (method, params) => {
    if (method === 'eth_getLogs') {
      return [
        {
          topics: [
            '0x' + word(0),
            '0x' + codeWord
          ]
        }
      ];
    }
    if (method === 'eth_call') {
      const data = params && params[0] ? params[0].data : '';
      const sel = selectorFor(data);
      if (sel === '0x29cd3347') return '0x' + encodeAddress(curator);
      if (sel === '0x75810496') return '0x' + encodeUint256(1);
      if (sel === '0x366c0dac') {
        const arg0 = argWord(data, 0).toLowerCase();
        if (arg0 === codeWord.toLowerCase()) {
          return encodeGetPatternResult(codeAscii, title, 400, false, 1);
        }
        return '0x' + word(0);
      }
      if (sel === '0x2ccd1b7c') return '0x' + encodeUint256(1);
      if (sel === '0x5d7e6ebd') {
        const pos = Number(BigInt('0x' + argWord(data, 1)));
        if (pos === 1) return '0x' + encodeUint256(mask);
        return '0x' + encodeUint256(0);
      }
      if (sel === '0x924fd074') return '0x' + encodeUint256(16);
      return '0x' + word(0);
    }
    return '0x' + word(0);
  };

  const page = await loadPage({ root: __dirname, rpc });
  try {
    await waitForText(page, '#status', 'Showing 1 card');

    assert.strictEqual(page.document.getElementById('pattern-count').textContent, '1');
    assert.strictEqual(
      page.document.getElementById('curator-address').textContent.toLowerCase(),
      curator.toLowerCase()
    );

    const select = page.document.getElementById('pattern-select');
    const options = select.querySelectorAll('option');
    assert.strictEqual(options.length, 1);
    assert.strictEqual(options[0].value.toLowerCase(), ('0x' + codeHex).toLowerCase());
    assert.ok((options[0].textContent || '').includes(title));

    // Selection populated before selecting: explicitly select the loaded option.
    await page.select('#pattern-select', '0x' + codeHex);
    await waitForText(page, '#pattern-title', title);

    assert.strictEqual(page.document.getElementById('pattern-title').textContent, title);
    const meta = page.document.getElementById('pattern-meta').textContent || '';
    assert.ok(meta.includes('Hooks: 400'));
    assert.ok(meta.includes('Cards: 1'));
    assert.ok(meta.includes('Sealed: No'));
    assert.ok(meta.includes('0x' + codeHex));

    const rows = page.document.querySelectorAll('#cards-grid .card-row');
    assert.ok(rows.length >= 2);
    const dataRows = page.document.querySelectorAll('#cards-grid .card-row[data-position]');
    assert.strictEqual(dataRows.length, 1);
    assert.strictEqual(dataRows[0].getAttribute('data-position'), '1');

    const holes = dataRows[0].querySelectorAll('.hole');
    assert.strictEqual(holes.length, 32);
    const lifted = dataRows[0].querySelectorAll('.hole.lifted');
    assert.strictEqual(lifted.length, 16);

    const info = dataRows[0].querySelector('.card-info');
    assert.ok(info);
    const infoText = info.textContent || '';
    assert.ok(infoText.includes('16 lifted'));
    assert.ok(infoText.toUpperCase().includes('F0F0F0F0'));

    assert.strictEqual(page.document.getElementById('empty-state').hidden, true);
    assert.strictEqual(page.document.getElementById('retry-btn').hidden, true);
  } finally {
    page.close();
  }
});

test('shows RPC error and visible retry control', async () => {
  const rpc = (method) => {
    if (method === 'eth_call' || method === 'eth_getLogs') {
      throw new Error('RPC unavailable');
    }
    return '0x' + word(0);
  };

  const page = await loadPage({ root: __dirname, rpc });
  try {
    const statusText = await waitForText(page, '#status', 'Unable to load archive data.');
    assert.strictEqual(statusText, 'Unable to load archive data.');

    const errorEl = page.document.getElementById('error');
    assert.strictEqual(errorEl.hidden, false);
    assert.ok((errorEl.textContent || '').includes('RPC unavailable'));

    const retryBtn = page.document.getElementById('retry-btn');
    assert.strictEqual(retryBtn.hidden, false);
    assert.ok((retryBtn.textContent || '').toLowerCase().includes('retry'));

    const countText = page.document.getElementById('pattern-count').textContent || '';
    assert.strictEqual(countText, '—');
  } finally {
    page.close();
  }
});
