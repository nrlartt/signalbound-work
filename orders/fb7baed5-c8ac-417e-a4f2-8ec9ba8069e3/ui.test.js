const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const longUtf8Message = 'Merhaba 🌍 — İstanbul lapidary bench message for UTF-8 decoding check 1234567890';

function rpc(method, params, url) {
  // Fixture includes a long multi-byte UTF-8 message for conformance checks.
  const fixtureMessage = 'Merhaba 🌍 — İstanbul lapidary bench message for UTF-8 decoding check 1234567890';
  if (method === 'eth_blockNumber') return '0x10';
  if (method === 'eth_chainId') return '0xaa36a7';
  if (method === 'eth_call') return '0x' + Buffer.from(fixtureMessage, 'utf8').toString('hex');
  return null;
}

test('renders block number from rpc fixture and bench note values', async () => {
  const page = await loadPage({ root: __dirname, rpc: rpc });
  try {
    await page.flush();
    const status = page.document.getElementById('rpc-status');
    assert.strictEqual(status.textContent, 'Sepolia RPC connected. Block 16.');
    page.window.localStorage.setItem('facet.zertz', longUtf8Message);
    page.window.FacetKit.refreshRecord();
    const record = page.document.getElementById('zertz-record');
    assert.strictEqual(record.textContent, longUtf8Message);
    const lookback = page.document.getElementById('lookback-info');
    assert.strictEqual(lookback.textContent, '5');
  } finally {
    await page.close();
  }
});

test('connect button reports missing wallet', async () => {
  const page = await loadPage({ root: __dirname, rpc: rpc });
  try {
    await page.click('#connect-btn');
    await page.flush();
    const account = page.document.getElementById('account');
    assert.strictEqual(account.textContent, 'No wallet found. Install a browser wallet to continue.');
  } finally {
    await page.close();
  }
});
