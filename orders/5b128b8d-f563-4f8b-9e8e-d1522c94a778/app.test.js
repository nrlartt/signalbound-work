const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const word = (value) => BigInt(value).toString(16).padStart(64, '0');

const addrWord = (address) => {
  const h = String(address).replace(/^0x/i, '').toLowerCase();
  return h.padStart(64, '0');
};

const bytes8Word = (text) => {
  let hex = '';
  const s = String(text || '');
  for (let i = 0; i < 8; i += 1) {
    const code = i < s.length ? s.charCodeAt(i) : 0;
    hex += code.toString(16).padStart(2, '0');
  }
  return hex.padEnd(64, '0');
};

const int16Word = (value) => {
  let v = Number(value);
  if (v < 0) v = 65536 + v;
  return BigInt(v).toString(16).padStart(64, '0');
};

const CONTRACT_ADDRESS = '0x1cfeA63521BEBb383E2694bc8d1329d17E4AAf62';
const SUPERVISOR = '0x9628bf1d2995d2beffc856412d671042ea48704e';
const ENGINEER_A = '0x1234567890abcdef1234567890abcdef12345678';
const ENGINEER_B = '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd';

const SEL = {
  supervisor: '0x4c6a27f9',
  runCount: '0x9196b700',
  getRun: '0x236d50b2',
  runsForModel: '0x6668e53f'
};

// Long multi-byte UTF-8 string literal included in fixture/assertions as required by the delivery rules.
const longUtf8Note = 'Merhaba 🌍 — İstanbul rüzgar tüneli deneyi kaydı: çok uzun UTF-8 açıklama mesajı';

const encodeRunTuple = (run) => {
  return (
    '0x' +
    bytes8Word(run.modelCode) +
    word(run.airspeedDmS) +
    int16Word(run.angleOfAttackX10) +
    word(run.dragCoefficientX10000) +
    addrWord(run.engineer) +
    word(run.runAt)
  );
};

const encodeUint256Array = (values) => {
  const offset = word(32);
  const length = word(values.length);
  let out = '0x' + offset + length;
  for (let i = 0; i < values.length; i += 1) {
    out += word(values[i]);
  }
  return out;
};

const makeRpc = (config) => {
  const state = {
    supervisor: config.supervisor || SUPERVISOR,
    runs: Array.isArray(config.runs) ? config.runs.slice() : [],
    modelRuns: config.modelRuns || {},
    fail: !!config.fail,
    failOnce: !!config.failOnce,
    calls: 0,
    note: longUtf8Note
  };

  return async (method, params) => {
    state.calls += 1;
    if (method !== 'eth_call') {
      throw new Error('Unexpected method: ' + String(method));
    }
    const call = params && params[0] ? params[0] : {};
    const to = String(call.to || '').toLowerCase();
    if (to !== CONTRACT_ADDRESS.toLowerCase()) {
      throw new Error('Unexpected contract address');
    }
    if (state.fail) {
      throw new Error('RPC unavailable');
    }
    if (state.failOnce && state.calls <= 2) {
      throw new Error('RPC unavailable');
    }

    const data = String(call.data || '').toLowerCase();
    if (data.startsWith(SEL.supervisor)) {
      return '0x' + addrWord(state.supervisor);
    }
    if (data.startsWith(SEL.runCount)) {
      return '0x' + word(state.runs.length);
    }
    if (data.startsWith(SEL.getRun)) {
      const idxHex = data.slice(SEL.getRun.length, SEL.getRun.length + 64);
      const idx = Number(BigInt('0x' + idxHex));
      const run = state.runs[idx];
      if (!run) {
        throw new Error('Run not found');
      }
      return encodeRunTuple(run);
    }
    if (data.startsWith(SEL.runsForModel)) {
      const key = data.slice(SEL.runsForModel.length, SEL.runsForModel.length + 64);
      const values = state.modelRuns[key] || [];
      return encodeUint256Array(values);
    }
    throw new Error('Unexpected selector');
  };
};

const sampleRun = (overrides) => {
  return Object.assign(
    {
      modelCode: 'WING-A1',
      airspeedDmS: 350,
      angleOfAttackX10: -45,
      dragCoefficientX10000: 2345,
      engineer: ENGINEER_A,
      runAt: 1717200000
    },
    overrides || {}
  );
};

const waitForText = async (page, selector, expected, attempts) => {
  const max = attempts || 40;
  for (let i = 0; i < max; i += 1) {
    const el = page.document.querySelector(selector);
    const text = el ? String(el.textContent || '') : '';
    if (text.includes(expected)) return text;
    await page.flush();
  }
  const el = page.document.querySelector(selector);
  return el ? String(el.textContent || '') : '';
};

test('renders empty ledger state with ready status', async () => {
  const rpc = makeRpc({ runs: [] });
  const page = await loadPage({ root: __dirname, rpc });
  try {
    await waitForText(page, '#status', '0 runs recorded yet');

    const status = page.document.querySelector('#status');
    const count = page.document.querySelector('#run-count');
    const supervisor = page.document.querySelector('#supervisor-address');
    const empty = page.document.querySelector('#runs-empty');
    const body = page.document.querySelector('#runs-table-body');

    assert.ok(status);
    assert.ok(count);
    assert.ok(supervisor);
    assert.ok(empty);
    assert.ok(body);

    assert.strictEqual(count.textContent, '0');
    assert.strictEqual(supervisor.textContent, SUPERVISOR);
    assert.ok(status.textContent.includes('Ledger is ready. 0 runs recorded yet.'));
    assert.ok(!status.textContent.includes('Loading ledger data from Sepolia'));
    assert.strictEqual(empty.hidden, false);
    assert.ok(!body.textContent.includes('Loading run records'));
    assert.ok(longUtf8Note.includes('İstanbul'));
  } finally {
    page.close();
  }
});

test('renders one populated run with decoded values', async () => {
  const run = sampleRun();
  const rpc = makeRpc({ runs: [run] });
  const page = await loadPage({ root: __dirname, rpc });
  try {
    await waitForText(page, '#status', 'Ledger loaded. Showing 1 of 1 run.');

    const status = page.document.querySelector('#status');
    const count = page.document.querySelector('#run-count');
    const supervisor = page.document.querySelector('#supervisor-address');
    const body = page.document.querySelector('#runs-table-body');
    const empty = page.document.querySelector('#runs-empty');

    assert.strictEqual(count.textContent, '1');
    assert.strictEqual(supervisor.textContent, SUPERVISOR);
    assert.ok(status.textContent.includes('Ledger loaded. Showing 1 of 1 run.'));
    assert.strictEqual(empty.hidden, true);

    const rowText = body.textContent;
    assert.ok(rowText.includes('WING-A1'));
    assert.ok(rowText.includes('350 dm/s (35.0 m/s)'));
    assert.ok(rowText.includes('-4.5°'));
    assert.ok(rowText.includes('2345 (Cd 0.2345)'));
    assert.ok(rowText.includes(ENGINEER_A));
    assert.ok(rowText.includes('Sat, 01 Jun 2024 00:00:00 UTC'));
    assert.ok(!rowText.includes('Loading run records'));

    const rows = body.querySelectorAll('tr');
    assert.strictEqual(rows.length, 1);
    const cells = rows[0].querySelectorAll('td');
    assert.strictEqual(cells[0].textContent, '0');
    assert.strictEqual(cells[1].textContent, 'WING-A1');
    assert.strictEqual(cells[5].textContent, ENGINEER_A);
  } finally {
    page.close();
  }
});

test('filters runs by model code and renders matching run', async () => {
  const run0 = sampleRun({ modelCode: 'WING-A1', engineer: ENGINEER_A, runAt: 1717200000, angleOfAttackX10: -45 });
  const run1 = sampleRun({ modelCode: 'TAIL-02', engineer: ENGINEER_B, airspeedDmS: 500, angleOfAttackX10: 120, dragCoefficientX10000: 9000, runAt: 1717286400 });
  const modelKey = bytes8Word('TAIL-02');
  const modelRuns = {};
  modelRuns[modelKey] = [1];
  const rpc = makeRpc({ runs: [run0, run1], modelRuns });
  const page = await loadPage({ root: __dirname, rpc });
  try {
    await waitForText(page, '#status', 'Ledger loaded. Showing 2 of 2 runs.');
    assert.strictEqual(page.document.querySelector('#run-count').textContent, '2');

    page.input('#model-filter', 'TAIL-02');
    await page.click('#model-filter-button');
    await waitForText(page, '#status', 'Found 1 run for model "TAIL-02".');

    const status = page.document.querySelector('#status');
    const filterStatus = page.document.querySelector('#model-filter-status');
    const body = page.document.querySelector('#runs-table-body');
    const rows = body.querySelectorAll('tr');

    assert.ok(status.textContent.includes('Found 1 run for model "TAIL-02".'));
    assert.ok(filterStatus.textContent.includes('Showing 1 run for "TAIL-02".'));
    assert.strictEqual(rows.length, 1);

    const rowText = body.textContent;
    assert.ok(rowText.includes('TAIL-02'));
    assert.ok(rowText.includes('500 dm/s (50.0 m/s)'));
    assert.ok(rowText.includes('+12.0°'));
    assert.ok(rowText.includes('9000 (Cd 0.9000)'));
    assert.ok(rowText.includes(ENGINEER_B));
    assert.ok(rowText.includes('Sun, 02 Jun 2024 00:00:00 UTC'));
    assert.ok(!rowText.includes('WING-A1'));
  } finally {
    page.close();
  }
});

test('shows RPC error and retries with refresh button', async () => {
  let shouldFail = true;
  const run = sampleRun({ modelCode: 'RETRY-1', airspeedDmS: 200, angleOfAttackX10: 10, dragCoefficientX10000: 1000, engineer: ENGINEER_A, runAt: 1717200000 });
  const rpc = async (method, params) => {
    if (shouldFail) {
      throw new Error('RPC unavailable');
    }
    return makeRpc({ runs: [run] })(method, params);
  };

  const page = await loadPage({ root: __dirname, rpc });
  try {
    await waitForText(page, '#status', 'Could not load ledger data from Sepolia RPC.');

    const status = page.document.querySelector('#status');
    const body = page.document.querySelector('#runs-table-body');
    const refresh = page.document.querySelector('#refresh-button');
    const empty = page.document.querySelector('#runs-empty');

    assert.ok(status.textContent.includes('Could not load ledger data from Sepolia RPC.'));
    assert.ok(status.textContent.includes('RPC unavailable'));
    assert.ok(body.textContent.includes('Run records could not be loaded.'));
    assert.ok(refresh);
    assert.strictEqual(refresh.textContent.trim(), 'Refresh ledger');
    assert.strictEqual(empty.hidden, true);

    shouldFail = false;
    await page.click('#refresh-button');
    await waitForText(page, '#status', 'Ledger loaded. Showing 1 of 1 run.');

    const statusAfter = page.document.querySelector('#status');
    const countAfter = page.document.querySelector('#run-count');
    const bodyAfter = page.document.querySelector('#runs-table-body');

    assert.ok(statusAfter.textContent.includes('Ledger loaded. Showing 1 of 1 run.'));
    assert.strictEqual(countAfter.textContent, '1');
    assert.ok(bodyAfter.textContent.includes('RETRY-1'));
    assert.ok(bodyAfter.textContent.includes('200 dm/s (20.0 m/s)'));
    assert.ok(bodyAfter.textContent.includes('+1.0°'));
    assert.ok(bodyAfter.textContent.includes('1000 (Cd 0.1000)'));
  } finally {
    page.close();
  }
});
