const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

let liveResult = { number: '0x10', timestamp: '0x65a1b2c0' };
let liveShouldFail = false;

function readFixture(method, params, url) {
  if (method !== 'eth_getBlockByNumber') {
    throw new Error('unexpected method: ' + method);
  }
  if (liveShouldFail) {
    throw new Error('rpc unavailable');
  }
  return liveResult;
}

test('epoch converter validates and converts', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  await page.flush();

  page.input('#epochInput', '1700000000');
  await page.click('#epochToUtc');
  await page.flush();
  assert.match(page.document.querySelector('#epochResult').textContent, /2023-11-14T22:13:20.000Z/);
  assert.equal(page.document.querySelector('#epochError').textContent, '');

  page.input('#epochInput', 'not-a-number');
  await page.click('#epochToUtc');
  await page.flush();
  assert.equal(page.document.querySelector('#epochError').textContent, 'Invalid integer seconds');

  page.input('#utcInput', '2023-11-14T22:13:20.000Z');
  await page.click('#utcToEpoch');
  await page.flush();
  assert.equal(page.document.querySelector('#epochResult').textContent, 'Epoch: 1700000000');

  page.input('#utcInput', 'not-a-date');
  await page.click('#utcToEpoch');
  await page.flush();
  assert.equal(page.document.querySelector('#epochError').textContent, 'Invalid date');

  page.close();
});

test('beacon calculator computes slot and epoch', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  await page.flush();

  page.input('#beaconTs', '1606824023');
  await page.click('#calcBeacon');
  await page.flush();
  assert.equal(page.document.querySelector('#beaconResult').textContent, 'Slot 0 (epoch 0, slot 0/32)');

  page.input('#beaconTs', '1606824035');
  await page.click('#calcBeacon');
  await page.flush();
  assert.equal(page.document.querySelector('#beaconResult').textContent, 'Slot 1 (epoch 0, slot 1/32)');

  page.input('#beaconTs', '1606824022');
  await page.click('#calcBeacon');
  await page.flush();
  assert.equal(page.document.querySelector('#beaconResult').textContent, 'Before genesis');

  page.close();
});

test('Sepolia latest block reads, updates, fails, and recovers', async () => {
  liveShouldFail = false;
  liveResult = { number: '0x10', timestamp: '0x65a1b2c0' };

  const page = await loadPage({ root: __dirname, rpc: readFixture });
  await page.flush();

  assert.equal(page.document.querySelector('#liveStatus').textContent, 'Live');
  assert.equal(page.document.querySelector('#liveBlock').textContent, 'Block: 16');
  assert.equal(page.document.querySelector('#liveTs').textContent, 'Timestamp: 1705095872 (2024-01-12T21:44:32.000Z)');

  liveResult = { number: '0x11', timestamp: '0x65a1b2cc' };
  await page.click('#retryLive');
  await page.flush();
  assert.equal(page.document.querySelector('#liveBlock').textContent, 'Block: 17');
  assert.equal(page.document.querySelector('#liveTs').textContent, 'Timestamp: 1705095884 (2024-01-12T21:44:44.000Z)');

  liveShouldFail = true;
  await page.click('#retryLive');
  await page.flush();
  assert.equal(page.document.querySelector('#liveStatus').textContent, 'Unavailable (offline fallback)');
  assert.equal(page.document.querySelector('#liveBlock').textContent, '');
  assert.equal(page.document.querySelector('#liveTs').textContent, '');

  liveShouldFail = false;
  liveResult = { number: '0x12', timestamp: '0x65a1b2d8' };
  await page.click('#retryLive');
  await page.flush();
  assert.equal(page.document.querySelector('#liveStatus').textContent, 'Live');
  assert.equal(page.document.querySelector('#liveBlock').textContent, 'Block: 18');

  page.close();
});
