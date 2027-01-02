const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

let gasResult = '0x3b9aca00';
let gasShouldFail = false;

function readFixture(method, params, url) {
  if (method !== 'eth_gasPrice') throw new Error('Unexpected RPC method: ' + method);
  if (gasShouldFail) throw new Error('RPC unavailable');
  return { jsonrpc: '2.0', id: 1, result: gasResult };
}

test('SigHash Workbench interactions', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  try {
    await page.flush();

    page.input('#convert-value', '1');
    await page.select('#convert-from', 'eth');
    await page.select('#convert-to', 'wei');
    await page.click('#convert-button');
    assert.strictEqual(page.document.getElementById('convert-result').textContent, '1000000000000000000');

    page.input('#encode-input', 'hi');
    await page.click('#encode-button');
    assert.strictEqual(page.document.getElementById('encode-result').textContent, '0x6869');
    assert.strictEqual(page.document.getElementById('encode-bytes').textContent, '2');

    page.input('#decode-input', '0x6869');
    await page.click('#decode-button');
    assert.strictEqual(page.document.getElementById('decode-result').textContent, 'hi');

    page.input('#split-input', '0xa9059cbb0000000000000000000000001111111111111111111111111111111111111111');
    await page.click('#split-button');
    const chunks = page.document.querySelectorAll('#split-result li');
    assert.strictEqual(chunks.length, 2);
    assert.strictEqual(chunks[0].textContent, '0xa9059cbb');

    assert.strictEqual(page.document.getElementById('gas-value').textContent, '0x3b9aca00 wei');

    gasShouldFail = true;
    await page.click('#gas-retry');
    await page.flush();
    assert.strictEqual(page.document.getElementById('gas-value').textContent, '0x3b9aca00 wei');
    assert.match(page.document.getElementById('gas-status').textContent, /Offline/i);

    gasShouldFail = false;
    gasResult = '0x77359400';
    await page.click('#gas-retry');
    await page.flush();
    assert.strictEqual(page.document.getElementById('gas-value').textContent, '0x77359400 wei');
    assert.match(page.document.getElementById('gas-status').textContent, /Live/i);
  } finally {
    await page.close();
  }
});
