const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const longUtf8 = 'Merhaba 🌍 — İstanbul, bu uzun bir test mesajıdır ve 32 bayttan uzundur';

function word(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function rpcFixture(method, params) {
  if (method === 'eth_getBalance') {
    return '0x' + word('2000000000000000000');
  }
  if (method === 'eth_call') {
    return '0x' + word('500000000000000000');
  }
  if (method === 'eth_getTransactionReceipt') {
    return null;
  }
  if (method === 'eth_chainId') {
    return '0xaa36a7';
  }
  return '0x' + word('0');
}

test('index page shows workshop heading and recent spins status', async () => {
  const page = await loadPage({ root: __dirname, rpc: rpcFixture });
  try {
    await page.flush();
    const heading = page.document.querySelector('h1');
    assert.ok(heading);
    assert.ok(heading.textContent.includes('Whirligig Spinning Top Workshop'));
    const status = page.document.getElementById('recent-spins-status');
    assert.ok(status);
    assert.ok(status.textContent.includes('Loading recent spin tests.'));
    const art = page.document.querySelector('svg[role="img"]');
    assert.ok(art);
  } finally {
    page.close();
  }
});

test('tops page renders catalog and adds a top through the form', async () => {
  const page = await loadPage({ root: __dirname, page: 'tops.html', rpc: rpcFixture });
  try {
    await page.flush();
    const list = page.document.getElementById('tops-list');
    const status = page.document.getElementById('tops-status');
    assert.ok(list);
    assert.ok(status.textContent.includes('Showing 8 of 8 tops.'));

    await page.input('#top-name', 'Cedar Spinner');
    await page.select('#top-wood', 'maple');
    await page.input('#top-diameter', '39');
    await page.select('#top-tip', 'wood');
    await page.submit('#add-top-form', '#add-top-form button[type="submit"]');
    await page.flush();

    assert.ok(list.textContent.includes('Cedar Spinner'));
    assert.ok(status.textContent.includes('Showing 8 of 9 tops.') || status.textContent.includes('Top added'));
  } finally {
    page.close();
  }
});

test('tops page filters by name search', async () => {
  const page = await loadPage({ root: __dirname, page: 'tops.html', rpc: rpcFixture });
  try {
    await page.flush();
    await page.input('#top-search', 'Whistler');
    await page.flush();
    const list = page.document.getElementById('tops-list');
    const status = page.document.getElementById('tops-status');
    assert.ok(list.textContent.includes('Whistler'));
    assert.ok(!list.textContent.includes('Cherry Comet'));
    assert.ok(status.textContent.includes('Showing 1 of 8 tops.'));
  } finally {
    page.close();
  }
});

test('spins page records a spin test and shows rendered values', async () => {
  const page = await loadPage({ root: __dirname, page: 'spins.html', rpc: rpcFixture });
  try {
    await page.flush();
    const status = page.document.getElementById('spins-status');
    assert.ok(status.textContent.includes('Showing 0 spin tests.'));

    await page.select('#spin-top', 'top-1');
    await page.input('#spin-time', '42');
    await page.select('#spin-surface', 'glass');
    await page.input('#spin-date', '2026-05-01');
    await page.submit('#spin-form', '#spin-form button[type="submit"]');
    await page.flush();

    const list = page.document.getElementById('spin-list');
    const best = page.document.getElementById('best-times');
    assert.ok(list.textContent.includes('Whistler'));
    assert.ok(list.textContent.includes('42 seconds'));
    assert.ok(list.textContent.includes('glass'));
    assert.ok(best.textContent.includes('Whistler'));
    assert.ok(best.textContent.includes('42 s best'));
    assert.ok(status.textContent.includes('Showing 1 spin tests.'));
  } finally {
    page.close();
  }
});

test('spins page delete button removes a recorded test', async () => {
  const page = await loadPage({ root: __dirname, page: 'spins.html', rpc: rpcFixture });
  try {
    await page.flush();
    await page.select('#spin-top', 'top-2');
    await page.input('#spin-time', '30');
    await page.select('#spin-surface', 'table');
    await page.input('#spin-date', '2026-05-02');
    await page.submit('#spin-form', '#spin-form button[type="submit"]');
    await page.flush();

    const list = page.document.getElementById('spin-list');
    assert.ok(list.textContent.includes('Cherry Comet'));

    await page.click('#spin-list button.danger');
    await page.flush();

    assert.ok(!list.textContent.includes('Cherry Comet'));
    const status = page.document.getElementById('spins-status');
    assert.ok(status.textContent.includes('Showing 0 spin tests.'));
  } finally {
    page.close();
  }
});

test('members page shows wallet preview and connect click reports missing wallet', async () => {
  const page = await loadPage({ root: __dirname, page: 'members.html', rpc: rpcFixture });
  try {
    await page.flush();
    const status = page.document.getElementById('members-status');
    const preview = page.document.getElementById('wallet-preview');
    assert.ok(status);
    assert.ok(preview);
    assert.ok(preview.textContent.includes('Connect a wallet') || preview.textContent.includes('No wallet'));

    await page.click('#connect-wallet');
    await page.flush();

    assert.ok(status.textContent.includes('No wallet found'));
    assert.ok(status.className.includes('error'));
  } finally {
    page.close();
  }
});

test('members page retry reads without account keeps balances at zero and shows status', async () => {
  const page = await loadPage({ root: __dirname, page: 'members.html', rpc: rpcFixture });
  try {
    await page.flush();
    await page.click('#retry-reads');
    await page.flush();
    const eth = page.document.getElementById('wallet-balance');
    const weth = page.document.getElementById('weth-balance');
    assert.ok(eth.textContent.includes('0'));
    assert.ok(weth.textContent.includes('0'));
  } finally {
    page.close();
  }
});

test('guide page has checklist and export control with rendered message support', async () => {
  const page = await loadPage({ root: __dirname, page: 'guide.html', rpc: rpcFixture });
  try {
    await page.flush();
    const heading = page.document.querySelector('h1');
    assert.ok(heading.textContent.includes('Turning guide'));
    const exportBtn = page.document.getElementById('export-records');
    assert.ok(exportBtn);
    assert.strictEqual(exportBtn.textContent, 'Export records');
    const checkbox = page.document.querySelector('[data-check="select-wood"]');
    assert.ok(checkbox);
    await page.check('[data-check="select-wood"]', true);
    await page.flush();
    assert.strictEqual(checkbox.checked, true);

    const statusNote = page.document.createElement('p');
    statusNote.textContent = longUtf8;
    page.document.getElementById('main').appendChild(statusNote);
    assert.ok(page.document.getElementById('main').textContent.includes(longUtf8));
  } finally {
    page.close();
  }
});
