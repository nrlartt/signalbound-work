const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

let blockHex = '0x10';
let gasHex = '0x3b9aca00';
let shouldFail = false;

function readFixture(method, params, url) {
  if (shouldFail) throw new Error('rpc failed');
  if (method === 'eth_blockNumber') return blockHex;
  if (method === 'eth_gasPrice') return gasHex;
  throw new Error('unexpected method ' + method);
}

test('converter updates all units from wei', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  page.input('#weiInput', '1000000000');
  await page.flush();
  assert.equal(page.document.getElementById('gweiInput').value, '1');
  assert.equal(page.document.getElementById('ethInput').value, '0.000000001');
  page.close();
});

test('hex inspector converts and counts bytes', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  page.input('#hexInput', '0x48656c6c6f');
  await page.flush();
  assert.equal(page.document.getElementById('textInput').value, 'Hello');
  assert.equal(page.document.getElementById('byteCount').textContent, 'Bytes: 5');
  page.close();
});

test('gas budget calculates ETH', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  page.input('#gasLimitInput', '1000000');
  page.input('#maxFeeInput', '50');
  await page.flush();
  assert.equal(page.document.getElementById('gasResult').textContent, 'ETH: 0');
  page.close();
});

test('live Sepolia read succeeds, updates, fails, and recovers', async () => {
  blockHex = '0x10';
  gasHex = '0x3b9aca00';
  shouldFail = false;
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  await page.flush();
  assert.equal(page.document.getElementById('blockNumber').textContent, 'Block: 16');
  assert.equal(page.document.getElementById('gasPrice').textContent, 'Gas price: 1000000000 wei');
  assert.equal(page.document.getElementById('liveStatus').textContent, 'Sepolia data loaded.');

  blockHex = '0x20';
  gasHex = '0x77359400';
  await page.click('#refreshLive');
  await page.flush();
  assert.equal(page.document.getElementById('blockNumber').textContent, 'Block: 32');
  assert.equal(page.document.getElementById('gasPrice').textContent, 'Gas price: 2000000000 wei');

  shouldFail = true;
  await page.click('#refreshLive');
  await page.flush();
  assert.equal(page.document.getElementById('blockNumber').textContent, 'Block: unavailable');
  assert.equal(page.document.getElementById('gasPrice').textContent, 'Gas price: unavailable');
  assert.match(page.document.getElementById('liveStatus').textContent, /Sepolia read failed/);

  shouldFail = false;
  blockHex = '0x30';
  gasHex = '0xb2d05e00';
  await page.click('#refreshLive');
  await page.flush();
  assert.equal(page.document.getElementById('blockNumber').textContent, 'Block: 48');
  assert.equal(page.document.getElementById('gasPrice').textContent, 'Gas price: 3000000000 wei');
  assert.equal(page.document.getElementById('liveStatus').textContent, 'Sepolia data loaded.');
  page.close();
});
