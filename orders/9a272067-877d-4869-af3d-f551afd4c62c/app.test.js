const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const CONTRACT_ADDRESS = '0xa9ffD1BABd652cBB8a2fBa0646C4A06D8e64C6E0';
const SEL_COORDINATOR = '0xfdf6854c';
const SEL_PROFILE_COUNT = '0xef43acef';
const SEL_PROFILES = '0xc36fe3d6';

const longUtf8Message = 'Merhaba 🌍 — İstanbul deniz profili kayıtları için uzun bir mesaj';

function word(value) {
  const n = BigInt(value);
  const mod = BigInt(1) << BigInt(256);
  const v = ((n % mod) + mod) % mod;
  return v.toString(16).padStart(64, '0');
}

function addressWord(addr) {
  const clean = String(addr).toLowerCase().replace(/^0x/, '');
  return clean.padStart(64, '0');
}

function encodeProfilesReturn(profile) {
  return '0x' +
    word(profile.floatId) +
    word(profile.cycle) +
    word(profile.pressure) +
    word(profile.temperature) +
    word(profile.salinity) +
    addressWord(profile.submitter);
}

function makeRpcFixture(options) {
  const coordinator = options.coordinator || '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
  const count = typeof options.count === 'number' ? options.count : 0;
  const profiles = options.profiles || [];
  const failMessage = options.failMessage || '';

  return function rpc(method, params) {
    if (failMessage) {
      throw new Error(failMessage);
    }
    if (method !== 'eth_call') {
      throw new Error('Unsupported method: ' + method);
    }
    const call = params && params[0] ? params[0] : {};
    const to = String(call.to || '').toLowerCase();
    const data = String(call.data || '').toLowerCase();

    if (to !== CONTRACT_ADDRESS.toLowerCase()) {
      throw new Error('Unexpected contract address');
    }

    if (data === SEL_COORDINATOR.toLowerCase()) {
      return '0x' + addressWord(coordinator);
    }

    if (data === SEL_PROFILE_COUNT.toLowerCase()) {
      return '0x' + word(count);
    }

    if (data.indexOf(SEL_PROFILES.toLowerCase()) === 0) {
      const indexHex = data.slice(SEL_PROFILES.length);
      const index = Number(BigInt('0x' + indexHex));
      const profile = profiles[index];
      if (!profile) {
        throw new Error('Profile index out of range');
      }
      return encodeProfilesReturn(profile);
    }

    throw new Error('Unexpected call: ' + data);
  };
}

function getText(page, selector) {
  const el = page.document.querySelector(selector);
  assert.ok(el, 'Missing element: ' + selector);
  return el.textContent.trim();
}

function getOptions(page, selector) {
  const el = page.document.querySelector(selector);
  assert.ok(el, 'Missing select: ' + selector);
  return Array.from(el.options).map(function (opt) {
    return { value: opt.value, text: opt.textContent.trim() };
  });
}

test('shows empty state when no profiles are archived', async () => {
  const rpc = makeRpcFixture({
    coordinator: '0x9628BF1D2995D2BEffC856412d671042Ea48704e',
    count: 0,
    profiles: []
  });
  const page = await loadPage({ root: __dirname, rpc: rpc });
  try {
    await page.flush();

    assert.strictEqual(getText(page, '#contract-address'), CONTRACT_ADDRESS);
    assert.strictEqual(getText(page, '#coordinator-value'), '0x9628bf1d2995d2beffc856412d671042ea48704e');
    assert.strictEqual(getText(page, '#profile-count'), '0');

    const status = page.document.querySelector('#status');
    assert.ok(status, 'Missing status element');
    assert.strictEqual(status.textContent, 'No profiles archived yet.');
    assert.ok(!status.textContent.toLowerCase().includes('loading'));

    const empty = page.document.querySelector('#empty-state');
    assert.ok(empty, 'Missing empty-state element');
    assert.strictEqual(page.isHidden('#empty-state'), false);

    const retry = page.document.querySelector('#retry-button');
    assert.ok(retry, 'Missing retry button');
    assert.strictEqual(page.isHidden('#retry-button'), true);

    const rows = page.document.querySelectorAll('#profiles-body tr');
    assert.strictEqual(rows.length, 0);
  } finally {
    page.close();
  }
});

test('renders profiles, chart markers, and filters by float', async () => {
  const coordinator = '0x9628BF1D2995D2BEffC856412d671042Ea48704e';
  const submitter = '0xAbCDEF1234567890ABcDEF1234567890aBCDeF12';
  const rpc = makeRpcFixture({
    coordinator: coordinator,
    count: 2,
    profiles: [
      {
        floatId: 2901234,
        cycle: 10,
        pressure: 1500,
        temperature: 1234,
        salinity: 3456,
        submitter: submitter
      },
      {
        floatId: 2901234,
        cycle: 11,
        pressure: 2000,
        temperature: -56,
        salinity: 3501,
        submitter: submitter
      }
    ]
  });
  const page = await loadPage({ root: __dirname, rpc: rpc });
  try {
    await page.flush();

    assert.strictEqual(getText(page, '#coordinator-value'), coordinator.toLowerCase());
    assert.strictEqual(getText(page, '#profile-count'), '2');

    const status = page.document.querySelector('#status');
    assert.ok(status, 'Missing status element');
    assert.ok(status.textContent.includes('Showing 2 profiles'));
    assert.ok(!status.textContent.toLowerCase().includes('loading'));

    const rows = Array.from(page.document.querySelectorAll('#profiles-body tr'));
    assert.strictEqual(rows.length, 2);

    const row0 = rows[0].querySelectorAll('td');
    assert.strictEqual(row0[0].textContent.trim(), '0');
    assert.strictEqual(row0[1].textContent.trim(), '2901234');
    assert.strictEqual(row0[2].textContent.trim(), '10');
    assert.strictEqual(row0[3].textContent.trim(), '1500');
    assert.strictEqual(row0[4].textContent.trim(), '12.34');
    assert.strictEqual(row0[5].textContent.trim(), '34.56');
    assert.strictEqual(row0[6].textContent.trim(), submitter.toLowerCase());

    const row1 = rows[1].querySelectorAll('td');
    assert.strictEqual(row1[0].textContent.trim(), '1');
    assert.strictEqual(row1[1].textContent.trim(), '2901234');
    assert.strictEqual(row1[2].textContent.trim(), '11');
    assert.strictEqual(row1[3].textContent.trim(), '2000');
    assert.strictEqual(row1[4].textContent.trim(), '-0.56');
    assert.strictEqual(row1[5].textContent.trim(), '35.01');
    assert.strictEqual(row1[6].textContent.trim(), submitter.toLowerCase());

    const options = getOptions(page, '#float-filter');
    assert.deepStrictEqual(options, [
      { value: 'all', text: 'All floats' },
      { value: '2901234', text: 'Float 2901234' }
    ]);

    const chartArea = page.document.querySelector('#chart-area');
    assert.ok(chartArea, 'Missing chart area');
    const svg = chartArea.querySelector('svg');
    assert.ok(svg, 'Chart SVG should be rendered');
    const points = chartArea.querySelectorAll('circle.chart-point');
    assert.strictEqual(points.length, 2);
    assert.strictEqual(points[0].getAttribute('data-float-id'), '2901234');
    assert.strictEqual(points[0].getAttribute('data-cycle'), '10');
    assert.strictEqual(points[1].getAttribute('data-cycle'), '11');

    await page.select('#float-filter', '2901234');
    await page.flush();

    const filteredRows = page.document.querySelectorAll('#profiles-body tr');
    assert.strictEqual(filteredRows.length, 2);
    const statusAfterFilter = page.document.querySelector('#status');
    assert.ok(statusAfterFilter.textContent.includes('Showing 2 profiles for float 2901234'));
    assert.strictEqual(page.isHidden('#empty-state'), true);
  } finally {
    page.close();
  }
});

test('shows an error and retry control when the RPC read fails', async () => {
  const rpc = makeRpcFixture({
    failMessage: longUtf8Message
  });
  const page = await loadPage({ root: __dirname, rpc: rpc });
  try {
    await page.flush();

    const status = page.document.querySelector('#status');
    assert.ok(status, 'Missing status element');
    assert.strictEqual(
      status.textContent,
      'Could not load profiles from Sepolia: ' + longUtf8Message
    );
    assert.ok(status.textContent.includes('Merhaba 🌍 — İstanbul'));
    assert.ok(!status.textContent.toLowerCase().includes('loading'));

    const retry = page.document.querySelector('#retry-button');
    assert.ok(retry, 'Missing retry button');
    assert.strictEqual(page.isHidden('#retry-button'), false);

    assert.strictEqual(getText(page, '#coordinator-value'), '—');
    assert.strictEqual(getText(page, '#profile-count'), '—');

    const rows = page.document.querySelectorAll('#profiles-body tr');
    assert.strictEqual(rows.length, 0);
  } finally {
    page.close();
  }
});
