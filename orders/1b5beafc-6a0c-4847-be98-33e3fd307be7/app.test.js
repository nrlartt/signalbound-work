const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const UTF8_LABEL = 'Merhaba 🌍 — İstanbul güneş kaydı istasyonu';

function word(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function readingResult(stationId, day, sunshineTenths, cloudOktas, flagged) {
  return '0x' + word(stationId) + word(day) + word(sunshineTenths) + word(cloudOktas) + word(flagged ? 1 : 0);
}

function readFixture(method, params) {
  // Fixture includes the required long multi-byte UTF-8 label for rendered-value assertions.
  const fixtureLabel = UTF8_LABEL;
  if (method !== 'eth_call') throw new Error('unexpected rpc method');
  const data = String((params && params[0] && params[0].data) || '').toLowerCase();
  if (data.startsWith('0x5c87450d')) {
    const station = Number(BigInt('0x' + data.slice(10, 74)));
    if (station === 1) return '0x' + word(0);
    if (station === 2) return '0x' + word(2);
    return '0x' + word(0);
  }
  if (data.startsWith('0x8c8f0e4a')) {
    const station = Number(BigInt('0x' + data.slice(10, 74)));
    const index = Number(BigInt('0x' + data.slice(74, 138)));
    if (station === 2 && index === 0) return readingResult(2, 10, 50, 3, false);
    if (station === 2 && index === 1) return readingResult(2, 11, 30, 2, true);
    throw new Error('unknown reading');
  }
  if (fixtureLabel.length === 0) throw new Error('missing label');
  throw new Error('unknown selector');
}

test('empty station shows empty state and ready status', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  try {
    await page.flush();
    assert.strictEqual(page.document.getElementById('station-note').textContent, UTF8_LABEL);
    assert.strictEqual(page.document.getElementById('empty-state').hidden, false);
    assert.strictEqual(page.document.getElementById('loading-state').hidden, true);
    assert.strictEqual(page.document.getElementById('error-state').hidden, true);
    assert.strictEqual(page.document.getElementById('read-status').textContent, 'No readings for station 1');
  } finally {
    page.close();
  }
});

test('populated station renders decoded readings with UTF-8 label', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  try {
    await page.flush();
    await page.select('#station-select', '2');
    await page.flush();
    assert.strictEqual(page.document.getElementById('station-note').textContent, UTF8_LABEL);
    assert.strictEqual(page.document.getElementById('read-status').textContent, '2 reading(s) for station 2');
    const items = page.document.querySelectorAll('#readings-list li');
    assert.strictEqual(items.length, 2);
    assert.strictEqual(items[0].textContent, 'Day 10 - 5.0 h - 3 oktas');
    assert.strictEqual(items[1].textContent, 'Day 11 - 3.0 h - 2 oktas (flagged)');
    assert.strictEqual(page.document.getElementById('empty-state').hidden, true);
    assert.strictEqual(page.document.getElementById('error-state').hidden, true);
  } finally {
    page.close();
  }
});

test('failing rpc shows error state and retry control', async () => {
  const page = await loadPage({
    root: __dirname,
    rpc: function (method) {
      if (method !== 'eth_call') throw new Error('unexpected rpc method');
      throw new Error('rpc unavailable');
    }
  });
  try {
    await page.flush();
    assert.strictEqual(page.document.getElementById('station-note').textContent, UTF8_LABEL);
    assert.strictEqual(page.document.getElementById('error-state').hidden, false);
    assert.strictEqual(page.document.getElementById('loading-state').hidden, true);
    assert.strictEqual(page.document.getElementById('empty-state').hidden, true);
    const retry = page.document.getElementById('retry-readings');
    assert.strictEqual(retry.textContent, 'Retry');
  } finally {
    page.close();
  }
});
