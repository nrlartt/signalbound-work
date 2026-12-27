const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function readFixture(method, params, url) {
  return [];
}

test('NRL Art homepage renders and exposes its helpers', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  try {
    const NRLArt = page.window.NRLArt;
    assert.ok(NRLArt);
    assert.equal(NRLArt.storageKeys.collections, 'nrlart.collections');
    assert.equal(NRLArt.catalog.length, 9);
    assert.ok(NRLArt.renderArtworkSvg('glass-orbit-01').includes('<svg'));
    assert.equal(
      NRLArt.encodeMintCall(1, '100000000000000000'),
      '0xa0712d68' + BigInt(1).toString(16).padStart(64, '0')
    );
    assert.equal(NRLArt.formatEth('100000000000000000'), '0.1000 ETH');

    assert.equal(page.document.querySelectorAll('#featured .card').length, 9);
    assert.equal(page.document.querySelectorAll('#collections .card').length, 3);
    assert.equal(page.document.getElementById('status').textContent, 'Studio content ready.');

    await page.click('#wallet-connect');
    assert.equal(
      page.document.getElementById('status').textContent,
      'No wallet detected. Read-only preview mode.'
    );
  } finally {
    await page.close();
  }
});
