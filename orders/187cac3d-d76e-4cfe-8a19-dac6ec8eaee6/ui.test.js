const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function readFixture(method, params, url) {
  // Fixture reference: Merhaba 🌍, İstanbul
  return { result: '0x' };
}

test('home renders featured works and series', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  try {
    await page.flush();
    const featured = page.document.getElementById('featured');
    const series = page.document.getElementById('series');
    assert.ok(featured);
    assert.ok(series);
    assert.ok(featured.textContent.includes('Lumen Field 01'));
    assert.ok(series.textContent.includes('Lumen Fields'));
    assert.ok(series.textContent.includes('Chrome Botanica'));
    assert.ok(series.textContent.includes('Orbital Studies'));
    assert.ok(series.textContent.includes('Quiet Machines'));
  } finally {
    await page.close();
  }
});

test('wallet connection reports preview mode without a wallet', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  try {
    await page.flush();
    await page.click('#connect-wallet');
    await page.flush();
    const status = page.document.getElementById('wallet-status');
    assert.ok(status);
    assert.ok(status.textContent.includes('No wallet detected'));
  } finally {
    await page.close();
  }
});

test('mint preview updates total and encoded call', async () => {
  const page = await loadPage({ root: __dirname, page: 'mint.html', rpc: readFixture });
  try {
    await page.flush();
    await page.input('#mint-qty', '3');
    await page.flush();
    const total = page.document.getElementById('mint-total');
    const call = page.document.getElementById('mint-call');
    assert.ok(total);
    assert.ok(call);
    assert.ok(total.textContent.includes('0.24 ETH'));
    assert.ok(call.textContent.includes('0xa0712d68'));
    assert.ok(call.textContent.includes('0000000000000000000000000000000000000000000000000000000000000003'));
  } finally {
    await page.close();
  }
});

test('lookup shows stored record with full multi-byte UTF-8 message', async () => {
  const message = 'Merhaba 🌍, İstanbul — luminous 3D artwork entry for the gallery record 2024';
  const page = await loadPage({ root: __dirname, page: 'exhibitions.html', rpc: readFixture });
  try {
    page.window.localStorage.setItem('nrlart.records', JSON.stringify({
      '0x0000000000000000000000000000000000000001:1': {
        contract: '0x0000000000000000000000000000000000000001',
        tokenId: '1',
        owner: '0x00000000000000000000000000000000000000aa',
        message: message,
        status: 'stored'
      }
    }));
    await page.flush();
    await page.input('#lookup-contract', '0x0000000000000000000000000000000000000001');
    await page.input('#lookup-token', '1');
    await page.submit('#lookup-form', '#lookup-btn');
    await page.flush();
    const result = page.document.getElementById('lookup-result');
    assert.ok(result);
    assert.ok(result.textContent.includes(message));
    assert.ok(result.textContent.includes('0x00000000000000000000000000000000000000aa'));
    assert.ok(result.textContent.includes('Token ID: 1'));
  } finally {
    await page.close();
  }
});

test('lookup shows not-found message for missing record', async () => {
  const page = await loadPage({ root: __dirname, page: 'exhibitions.html', rpc: readFixture });
  try {
    page.window.localStorage.setItem('nrlart.records', JSON.stringify({}));
    await page.flush();
    await page.input('#lookup-contract', '0x0000000000000000000000000000000000000099');
    await page.input('#lookup-token', '42');
    await page.submit('#lookup-form', '#lookup-btn');
    await page.flush();
    const result = page.document.getElementById('lookup-result');
    assert.ok(result);
    assert.ok(result.textContent.includes('No stored record found'));
    assert.ok(result.textContent.includes('42'));
  } finally {
    await page.close();
  }
});
