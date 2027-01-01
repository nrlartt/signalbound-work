const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

let blockResult = '0x10';
let shouldFail = false;

function readFixture(method, params, url) {
  if (method === 'eth_blockNumber') {
    if (shouldFail) throw new Error('rpc unavailable');
    return blockResult;
  }
  throw new Error('unexpected method: ' + method);
}

function word(value) {
  return '0x' + BigInt(value).toString(16).padStart(64, '0');
}

test('HexForge encodes and decodes UTF-8 text', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  page.input('#text-input', 'abc');
  await page.click('#encode-button');
  assert.equal(page.document.querySelector('#hex-input').value, '0x616263');
  assert.equal(page.document.querySelector('#byte-length').textContent, '3');
  assert.equal(page.document.querySelector('#convert-status').textContent, 'Encoded 3 bytes.');

  page.input('#hex-input', '0x616263');
  await page.click('#decode-button');
  assert.equal(page.document.querySelector('#text-input').value, 'abc');
  assert.equal(page.document.querySelector('#byte-length').textContent, '3');
  assert.equal(page.document.querySelector('#convert-status').textContent, 'Decoded 3 bytes.');
  page.close();
});

test('HexForge pads uint256 and address values', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  page.input('#uint-input', '123');
  await page.click('#pad-uint-button');
  assert.equal(page.document.querySelector('#uint-word').textContent, word(123));
  assert.equal(page.document.querySelector('#uint-error').textContent, '');

  page.input('#address-input', '0xAbC0000000000000000000000000000000000001');
  await page.click('#pad-address-button');
  assert.equal(
    page.document.querySelector('#address-word').textContent,
    '0x' + 'abc0000000000000000000000000000000000001'.padStart(64, '0')
  );
  assert.equal(page.document.querySelector('#address-error').textContent, '');
  page.close();
});

test('HexForge validates addresses and rejects invalid copy input', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  page.input('#validate-address-input', '0x1234');
  await page.click('#validate-address-button');
  assert.equal(page.document.querySelector('#address-validity').textContent, 'Invalid address: expected 0x plus 40 hex characters.');

  page.input('#validate-address-input', '0x' + 'a'.repeat(40));
  await page.click('#validate-address-button');
  assert.equal(page.document.querySelector('#address-validity').textContent, 'Valid Ethereum address.');

  page.input('#validate-address-input', 'not-an-address');
  await page.click('#copy-address-button');
  assert.equal(page.document.querySelector('#address-validity').textContent, 'Nothing valid to copy.');
  page.close();
});

test('HexForge reads, updates, fails, and recovers Sepolia block number', async () => {
  blockResult = '0x10';
  shouldFail = false;
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  await page.flush();
  assert.equal(page.document.querySelector('#block-number').textContent, '0x10');
  assert.equal(page.document.querySelector('#block-status').textContent, 'Live Sepolia block loaded.');

  blockResult = '0x20';
  await page.click('#retry-block-button');
  await page.flush();
  assert.equal(page.document.querySelector('#block-number').textContent, '0x20');

  shouldFail = true;
  await page.click('#retry-block-button');
  await page.flush();
  assert.equal(page.document.querySelector('#block-number').textContent, 'Unavailable');
  assert.match(page.document.querySelector('#block-status').textContent, /Offline fallback:/);

  shouldFail = false;
  blockResult = '0x30';
  await page.click('#retry-block-button');
  await page.flush();
  assert.equal(page.document.querySelector('#block-number').textContent, '0x30');
  assert.equal(page.document.querySelector('#block-status').textContent, 'Live Sepolia block loaded.');
  page.close();
});
