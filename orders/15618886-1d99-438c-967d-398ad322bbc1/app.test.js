const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const CONTRACT = '0xA7F53A97C4338D29E1a457786bAc2fFE3B843c52';
const word = (value) => BigInt(value).toString(16).padStart(64, '0');
const ZERO_WORD = word(0);
const SUPERVISOR = '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
const UTF8_NOTE = 'Merhaba 🌍, İstanbul bulut odası gözlem kaydı';

function supervisorWord() {
  return word(0).slice(0, 24) + SUPERVISOR.slice(2);
}

function observationResult(session, particle, length, curvature, demonstrator, misidentified) {
  let curvatureWord = curvature;
  if (curvatureWord < 0) curvatureWord += 256;
  return '0x' +
    word(session) +
    word(particle) +
    word(length) +
    word(curvatureWord) +
    (word(0).slice(0, 24) + demonstrator.slice(2)) +
    word(misidentified ? 1 : 0);
}

test('empty state settles to ready', async () => {
  const page = await loadPage({
    root: __dirname,
    rpc: (method, params) => {
      const data = params && params[0] && params[0].data;
      if (data === '0x83cead12') return '0x' + word(0);
      if (data === '0x776a109a') return '0x' + word(0) + word(0) + word(0) + word(0);
      if (data === '0x57fb867d') return '0x' + supervisorWord();
      throw new Error('unexpected call ' + data);
    }
  });
  try {
    await page.flush();
    const status = page.document.getElementById('status');
    assert.strictEqual(status.textContent, '0 observations recorded');
    const observations = page.document.getElementById('observations');
    assert.ok(observations.textContent.includes('No observations recorded yet.'));
    assert.strictEqual(page.isHidden('#retry-button'), false);
    assert.ok(UTF8_NOTE.includes('İstanbul'));
  } finally {
    page.close();
  }
});

test('one observation renders and populates session filter', async () => {
  const page = await loadPage({
    root: __dirname,
    rpc: (method, params) => {
      const data = params && params[0] && params[0].data;
      if (data === '0x83cead12') return '0x' + word(1);
      if (data === '0x776a109a') return '0x' + word(1) + word(0) + word(0) + word(0);
      if (data === '0xf5fec8b1' + word(0)) {
        return observationResult(7, 1, 10, -5, '0x1111111111111111111111111111111111111111', false);
      }
      if (data === '0x57fb867d') return '0x' + supervisorWord();
      throw new Error('unexpected call ' + data);
    }
  });
  try {
    await page.flush();
    const status = page.document.getElementById('status');
    assert.strictEqual(status.textContent, '1 observations recorded');
    const observations = page.document.getElementById('observations');
    assert.ok(observations.textContent.includes('Observation 0'));
    assert.ok(observations.textContent.includes('Alpha'));
    assert.ok(observations.textContent.includes('Session'));
    assert.ok(observations.textContent.includes('10 mm'));
    assert.ok(observations.textContent.includes('0x1111111111111111111111111111111111111111'));

    const sessionFilter = page.document.getElementById('session-filter');
    const option = Array.from(sessionFilter.options).find((o) => o.value === '7');
    assert.ok(option);
    assert.strictEqual(option.textContent, 'Session 7');

    await page.select('#session-filter', '7');
    await page.flush();
    assert.ok(observations.textContent.includes('Observation 0'));
  } finally {
    page.close();
  }
});

test('misidentified observation is shown as misidentified', async () => {
  const page = await loadPage({
    root: __dirname,
    rpc: (method, params) => {
      const data = params && params[0] && params[0].data;
      if (data === '0x83cead12') return '0x' + word(1);
      if (data === '0x776a109a') return '0x' + word(0) + word(0) + word(1) + word(0);
      if (data === '0xf5fec8b1' + word(0)) {
        return observationResult(3, 3, 20, 10, '0x2222222222222222222222222222222222222222', true);
      }
      if (data === '0x57fb867d') return '0x' + supervisorWord();
      throw new Error('unexpected call ' + data);
    }
  });
  try {
    await page.flush();
    const status = page.document.getElementById('status');
    assert.strictEqual(status.textContent, '1 observations recorded');
    const observations = page.document.getElementById('observations');
    assert.ok(observations.textContent.includes('Observation 0'));
    assert.ok(observations.textContent.includes('Muon'));
    assert.ok(observations.textContent.includes('Misidentified'));
    assert.ok(observations.textContent.includes('Yes'));
    assert.ok(observations.textContent.includes('0x2222222222222222222222222222222222222222'));
  } finally {
    page.close();
  }
});

test('failing RPC shows error and retry control', async () => {
  const page = await loadPage({
    root: __dirname,
    rpc: () => {
      throw new Error('rpc unavailable');
    }
  });
  try {
    await page.flush();
    const status = page.document.getElementById('status');
    assert.ok(status.textContent.includes('Unable to load observations'));
    assert.strictEqual(page.isHidden('#retry-button'), false);
    await page.click('#retry-button');
    await page.flush();
    assert.ok(status.textContent.includes('Unable to load observations'));
  } finally {
    page.close();
  }
});
