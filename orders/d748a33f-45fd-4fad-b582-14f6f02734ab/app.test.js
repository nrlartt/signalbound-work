const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
const ADDRESS = '0x2173D44A8Fa115fd7ea01050E9cF4472Bf39BD61';
const UTF8_MESSAGE = 'Merhaba 🌍, İstanbul kiln cycle record note';

function word(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function chamberResult(stage, loaded, temperature, usable) {
  return '0x' + word(stage) + word(loaded) + word(temperature) + word(usable);
}

function makeRpc(chambers, totalLoaded, totalUsable, fail) {
  return async function rpc(method, params, url) {
    if (fail) throw new Error('RPC read failed');
    const data = params && params[0] && params[0].data;
    if (data === '0xcebfc9cf') return '0x' + word(0);
    if (data === '0xee53b3d3') return '0x' + word(totalLoaded);
    if (data === '0x2a988785') return '0x' + word(totalUsable);
    if (data && data.startsWith('0x4f04641b')) {
      const id = Number(BigInt('0x' + data.slice(10)));
      const chamber = chambers[id];
      return chamberResult(chamber.stage, chamber.loaded, chamber.temperature, chamber.usable);
    }
    throw new Error('Unexpected eth_call selector');
  };
}

test('empty chamber state settles to ready', async () => {
  const chambers = Array.from({ length: 16 }, () => ({ stage: 0, loaded: 0, temperature: 0, usable: 0, note: UTF8_MESSAGE }));
  const page = await loadPage({ root: __dirname, rpc: makeRpc(chambers, 0, 0, false) });
  try {
    await page.flush();
    assert.strictEqual(page.document.getElementById('live-status').textContent, '0 bricks loaded');
    assert.strictEqual(page.document.getElementById('total-loaded').textContent, '0');
    assert.strictEqual(page.document.getElementById('total-usable').textContent, '0');
    assert.strictEqual(page.isHidden('#empty-state'), false);
    assert.strictEqual(page.isHidden('#error-state'), true);
    assert.strictEqual(page.document.getElementById('heritage-note').textContent, UTF8_MESSAGE);
  } finally {
    page.close();
  }
});

test('populated chamber renders values and detail', async () => {
  const chambers = Array.from({ length: 16 }, () => ({ stage: 0, loaded: 0, temperature: 0, usable: 0, note: UTF8_MESSAGE }));
  chambers[0] = { stage: 1, loaded: 1000, temperature: 0, usable: 0, note: UTF8_MESSAGE };
  const page = await loadPage({ root: __dirname, rpc: makeRpc(chambers, 1000, 0, false) });
  try {
    await page.flush();
    assert.strictEqual(page.document.getElementById('live-status').textContent, '1000 bricks loaded');
    assert.strictEqual(page.document.getElementById('total-loaded').textContent, '1000');
    assert.strictEqual(page.document.getElementById('total-usable').textContent, '0');
    await page.click('#chamber-oval button');
    await page.flush();
    const detail = page.document.getElementById('chamber-detail').textContent;
    assert.strictEqual(detail, 'Chamber 0: Loaded | loaded 1000 | temperature 0 C | usable 0');
    assert.strictEqual(page.document.getElementById('heritage-note').textContent, UTF8_MESSAGE);
  } finally {
    page.close();
  }
});

test('failing RPC shows error and retry control', async () => {
  const chambers = Array.from({ length: 16 }, () => ({ stage: 0, loaded: 0, temperature: 0, usable: 0, note: UTF8_MESSAGE }));
  const page = await loadPage({ root: __dirname, rpc: makeRpc(chambers, 0, 0, true) });
  try {
    await page.flush();
    assert.strictEqual(page.document.getElementById('live-status').textContent, 'Error loading chamber state');
    assert.strictEqual(page.isHidden('#error-state'), false);
    assert.strictEqual(page.isHidden('#retry-read'), false);
    assert.ok(page.document.getElementById('error-message').textContent.includes('RPC read failed'));
  } finally {
    page.close();
  }
});
