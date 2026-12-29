const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const CONTRACT = '0x03D9Fb60425be642af2F6234e74D044543415aC8';
const CHIEF = '0x9628bf1d2995d2beffc856412d671042ea48704e';
const SEL = {
  chiefSurveyor: '0x90edd4ac',
  reportCount: '0x185c6f84',
  reportAt: '0x299c0d0d',
  latestReport: '0x9fa02136'
};
const longUtf8 = 'Merhaba 🌍 — İstanbul denetim kaydı mesajı';

function word(v) {
  return BigInt(v).toString(16).padStart(64, '0');
}

function addrWord(addr) {
  const clean = String(addr).toLowerCase().replace(/^0x/, '');
  return clean.padStart(64, '0');
}

function bytes8Word(s) {
  let hex = '';
  for (let i = 0; i < 8; i += 1) {
    const code = i < s.length ? s.charCodeAt(i) & 255 : 0;
    hex += code.toString(16).padStart(2, '0');
  }
  return hex.padEnd(64, '0');
}

function tupleReport(r) {
  return '0x' +
    word(32) +
    bytes8Word(r.code) +
    word(r.shaft) +
    word(r.depth) +
    word(r.flow) +
    word(r.grade) +
    addrWord(r.reporter) +
    word(r.ts);
}

function makeRpcFixture(config) {
  return async (method, params) => {
    if (method !== 'eth_call') return null;
    const call = params && params[0] ? params[0] : {};
    const data = String(call.data || '').toLowerCase();
    const to = String(call.to || '').toLowerCase();
    if (to !== CONTRACT.toLowerCase()) throw new Error('unexpected contract');

    if (data.startsWith(SEL.chiefSurveyor)) {
      return '0x' + addrWord(config.chief || CHIEF);
    }
    if (data.startsWith(SEL.reportCount)) {
      return '0x' + word(config.reports.length);
    }
    if (data.startsWith(SEL.reportAt)) {
      const arg = data.slice(SEL.reportAt.length);
      const index = Number(BigInt('0x' + arg.slice(0, 64)));
      const report = config.reports[index];
      if (!report) throw new Error('missing report');
      return tupleReport(report);
    }
    if (data.startsWith(SEL.latestReport)) {
      const arg = data.slice(SEL.latestReport.length);
      const codeWord = arg.slice(0, 64);
      const shaftWord = arg.slice(64, 128);
      const shaft = Number(BigInt('0x' + shaftWord));
      const report = config.reports.find((r) => bytes8Word(r.code) === codeWord && Number(r.shaft) === shaft);
      if (!report) throw new Error('NoReport: no report for code and shaft');
      return tupleReport(report);
    }
    throw new Error('unsupported selector');
  };
}

async function flushAll(page, n) {
  const count = typeof n === 'number' ? n : 6;
  for (let i = 0; i < count; i += 1) {
    await page.flush();
  }
}

test('renders empty archive state as ready with zero reports', async () => {
  const rpc = makeRpcFixture({ chief: CHIEF, reports: [] });
  const page = await loadPage({ root: __dirname, rpc });
  try {
    await flushAll(page, 8);
    const status = page.document.getElementById('status').textContent;
    const chief = page.document.getElementById('chief-surveyor').textContent;
    const count = page.document.getElementById('report-count').textContent;
    const contract = page.document.getElementById('contract-address').textContent;
    const emptyState = page.document.getElementById('empty-state');
    const errorBox = page.document.getElementById('error-box');
    const list = page.document.getElementById('report-list').textContent;

    assert.strictEqual(contract, CONTRACT);
    assert.strictEqual(chief.toLowerCase(), CHIEF.toLowerCase());
    assert.strictEqual(count.trim(), '0');
    assert.ok(status.includes('0 reports on record'));
    assert.ok(!status.toLowerCase().includes('loading'));
    assert.strictEqual(errorBox.hidden, true);
    assert.strictEqual(emptyState.hidden, false);
    assert.ok(list.includes('No reports on record'));
  } finally {
    page.close();
  }
});

test('renders one populated report, diagram, and lookup result', async () => {
  const report = {
    code: 'QNT1',
    shaft: 3,
    depth: 45,
    flow: 120,
    grade: 2,
    reporter: CHIEF,
    ts: 1719662400
  };
  const rpc = makeRpcFixture({ chief: CHIEF, reports: [report] });
  const page = await loadPage({ root: __dirname, rpc });
  try {
    await flushAll(page, 10);

    const status = page.document.getElementById('status').textContent;
    const chief = page.document.getElementById('chief-surveyor').textContent;
    const count = page.document.getElementById('report-count').textContent;
    const list = page.document.getElementById('report-list');
    const rows = list.querySelectorAll('tr');
    const rowText = list.textContent;
    const diagram = page.document.getElementById('diagram');
    const diagramRects = diagram.querySelectorAll('rect');
    const diagramText = diagram.textContent;
    const emptyState = page.document.getElementById('empty-state');
    const codeInput = page.document.getElementById('lookup-code');
    const shaftInput = page.document.getElementById('lookup-shaft');

    assert.strictEqual(chief.toLowerCase(), CHIEF.toLowerCase());
    assert.strictEqual(count.trim(), '1');
    assert.ok(status.includes('1 report on record'));
    assert.ok(!status.toLowerCase().includes('loading'));
    assert.strictEqual(emptyState.hidden, true);
    assert.ok(rows.length >= 1);
    assert.ok(rowText.includes('QNT1'));
    assert.ok(rowText.includes('3'));
    assert.ok(rowText.includes('45'));
    assert.ok(rowText.includes('120'));
    assert.ok(rowText.includes('2'));
    assert.ok(rowText.includes('Fair'));
    assert.ok(rowText.toLowerCase().includes(CHIEF.toLowerCase()));
    assert.ok(rowText.includes('2024'));
    assert.ok(diagramRects.length > 1);
    assert.ok(diagramText.includes('QNT1'));

    assert.strictEqual(codeInput.value, 'QNT1');
    assert.strictEqual(String(shaftInput.value), '3');

    await page.click('#lookup-btn');
    await flushAll(page, 8);

    const result = page.document.getElementById('lookup-result');
    const resultText = result.textContent;
    assert.ok(resultText.includes('Latest report for QNT1 shaft 3'));
    assert.ok(resultText.includes('QNT1'));
    assert.ok(resultText.includes('45'));
    assert.ok(resultText.includes('120'));
    assert.ok(resultText.includes('2'));
    assert.ok(resultText.toLowerCase().includes(CHIEF.toLowerCase()));
    assert.ok(resultText.includes('2024'));
  } finally {
    page.close();
  }
});

test('shows RPC error and visible retry control with rendered message', async () => {
  const page = await loadPage({
    root: __dirname,
    rpc: async () => {
      throw new Error(longUtf8);
    }
  });
  try {
    await flushAll(page, 8);
    const status = page.document.getElementById('status').textContent;
    const errorBox = page.document.getElementById('error-box');
    const errorMessage = page.document.getElementById('error-message').textContent;
    const retryBtn = page.document.getElementById('retry-btn');
    const list = page.document.getElementById('report-list').textContent;

    assert.strictEqual(errorBox.hidden, false);
    assert.strictEqual(retryBtn.hidden, false);
    assert.ok(status.toLowerCase().includes('fail') || status.toLowerCase().includes('retry'));
    assert.ok(errorMessage.includes(longUtf8));
    assert.ok(!status.includes('0 reports on record'));
    assert.ok(list.length >= 0);
  } finally {
    page.close();
  }
});
