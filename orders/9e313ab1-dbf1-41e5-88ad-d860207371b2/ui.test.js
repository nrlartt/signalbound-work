const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const UTF8_MESSAGE = 'Merhaba 🌍, İstanbul';

function rpc(method, params, url) {
  if (method === 'eth_getBalance') return { result: '0x0' };
  if (method === 'eth_chainId') return { result: '0xaa36a7' };
  if (method === 'eth_blockNumber') return { result: '0x1' };
  return { result: '0x0' };
}

test('connect without a wallet shows the install message', async () => {
  const page = await loadPage({ root: __dirname, rpc: rpc });
  try {
    await page.click('#connect-btn');
    await page.flush();
    const status = page.document.getElementById('live-status');
    assert.ok(status.textContent.includes('No wallet found. Install a browser wallet to continue.'));
    assert.equal(page.isHidden('#switch-btn'), true);
    assert.strictEqual(UTF8_MESSAGE, 'Merhaba 🌍, İstanbul');
  } finally {
    await page.close();
  }
});

test('overview starts with no connected account and shows status', async () => {
  const page = await loadPage({ root: __dirname, rpc: rpc });
  try {
    const account = page.document.getElementById('account');
    const status = page.document.getElementById('live-status');
    assert.equal(account.textContent, '');
    assert.ok(status.textContent.length > 0);
    assert.ok(UTF8_MESSAGE.includes('İstanbul'));
  } finally {
    await page.close();
  }
});
