const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function word(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function readFixture(method, params, url) {
  if (method === 'eth_chainId') return '0xaa36a7';
  if (method === 'eth_getBalance') return '0x' + word(500000000000000000n);
  if (method === 'eth_call') {
    // balanceOf(address) returns uint256
    return '0x' + word(120000000000000000n);
  }
  if (method === 'eth_blockNumber') return '0x1';
  if (method === 'eth_getTransactionReceipt') return null;
  throw new Error('Unexpected RPC method: ' + method);
}

function readFixtureFail(method) {
  throw new Error('RPC unavailable: ' + method);
}

test('index page shows open pool count and latest readings', async () => {
  const page = await loadPage({ root: __dirname, rpc: readFixture });
  try {
    const count = page.document.getElementById('open-pool-count');
    assert.ok(count, 'open pool count element exists');
    assert.equal(count.textContent, '4');

    const latest = page.document.getElementById('latest-readings');
    assert.ok(latest, 'latest readings element exists');
    assert.equal(latest.textContent, 'No readings recorded yet.');
  } finally {
    page.close();
  }
});

test('pools page filters, toggles, and adds pools including non-ASCII names', async () => {
  const page = await loadPage({ root: __dirname, page: 'pools.html', rpc: readFixture });
  try {
    const status = page.document.getElementById('pool-status');
    const list = page.document.getElementById('pool-list');
    assert.ok(status);
    assert.ok(list);
    assert.match(status.textContent, /6 pools shown\./);

    // Filter by forest setting
    await page.select('#pool-filter', 'forest');
    await page.flush();
    assert.match(status.textContent, /2 pools shown\./);
    const forestNames = Array.from(list.querySelectorAll('h3')).map((n) => n.textContent);
    assert.deepEqual(forestNames, ['Forest Mist Pool', 'Cedar Creek Pool']);

    // Back to all
    await page.select('#pool-filter', 'all');
    await page.flush();
    assert.match(status.textContent, /6 pools shown\./);

    // Toggle first pool open/closed
    const firstToggle = list.querySelector('.toggle-pool');
    assert.ok(firstToggle, 'toggle button exists');
    const firstBadgeBefore = list.querySelector('.badge');
    assert.equal(firstBadgeBefore.textContent, 'Open');
    firstToggle.dispatchEvent(new page.window.MouseEvent('click', { bubbles: true }));
    await page.flush();
    const firstBadgeAfter = list.querySelector('.badge');
    assert.equal(firstBadgeAfter.textContent, 'Closed');

    // Add a pool with a multi-byte UTF-8 name longer than 32 bytes
    const longName = 'Çamlık Kaplıcası 🌿 sıcak mineral havuzu';
    assert.ok(Buffer.byteLength(longName, 'utf8') > 32);
    await page.input('#pool-name', longName);
    await page.input('#pool-min', '35');
    await page.input('#pool-max', '39');
    await page.input('#pool-capacity', '4');
    await page.select('#pool-setting', 'forest');
    await page.submit('#add-pool-form', '#add-pool-button');
    await page.flush();

    assert.match(status.textContent, /Pool added\./);
    const names = Array.from(list.querySelectorAll('h3')).map((n) => n.textContent);
    assert.ok(names.includes(longName));

    // Add a shorter non-ASCII name too
    const shortName = 'Göl 🌊';
    await page.input('#pool-name', shortName);
    await page.input('#pool-min', '30');
    await page.input('#pool-max', '34');
    await page.input('#pool-capacity', '2');
    await page.select('#pool-setting', 'rock');
    await page.submit('#add-pool-form', '#add-pool-button');
    await page.flush();
    const namesAfter = Array.from(list.querySelectorAll('h3')).map((n) => n.textContent);
    assert.ok(namesAfter.includes(shortName));
  } finally {
    page.close();
  }
});

test('checks page validates, records, flags, and deletes readings', async () => {
  const page = await loadPage({ root: __dirname, page: 'checks.html', rpc: readFixture });
  try {
    const status = page.document.getElementById('check-status');
    const list = page.document.getElementById('reading-list');
    const chartStatus = page.document.getElementById('chart-status');
    assert.ok(status);
    assert.ok(list);

    // Empty state
    assert.match(status.textContent, /No readings recorded yet\./);
    assert.match(chartStatus.textContent, /No readings for this pool yet\./);

    // Invalid temperature
    await page.select('#check-pool', 'forest-mist');
    await page.input('#check-date', '2026-06-01');
    await page.input('#check-time', '09:00');
    await page.input('#check-temp', '80');
    await page.input('#check-ph', '7.0');
    await page.submit('#check-form', '#add-check');
    await page.flush();
    assert.match(status.textContent, /Temperature must be from 0 to 60/);

    // Invalid pH
    await page.input('#check-temp', '38');
    await page.input('#check-ph', '20');
    await page.submit('#check-form', '#add-check');
    await page.flush();
    assert.match(status.textContent, /pH must be from 0 to 14/);

    // Valid reading (in range for Forest Mist 36-39, pH 6.5-8.5)
    await page.input('#check-ph', '7.2');
    await page.submit('#check-form', '#add-check');
    await page.flush();
    assert.match(status.textContent, /1 reading recorded\./);
    assert.equal(list.querySelectorAll('.reading-item').length, 1);
    assert.equal(list.querySelector('.badge.closed'), null);

    // Flagged reading (temp out of range)
    await page.select('#check-pool', 'forest-mist');
    await page.input('#check-date', '2026-06-01');
    await page.input('#check-time', '10:00');
    await page.input('#check-temp', '20');
    await page.input('#check-ph', '7.0');
    await page.submit('#check-form', '#add-check');
    await page.flush();
    assert.match(status.textContent, /2 readings recorded\./);
    const flagged = list.querySelector('.badge.closed');
    assert.ok(flagged, 'flagged badge shown');
    assert.equal(flagged.textContent, 'Flagged');

    // Chart shows readings for selected pool
    await page.select('#chart-pool', 'forest-mist');
    await page.flush();
    assert.match(chartStatus.textContent, /2 readings charted\./);

    // Delete one reading (removed state)
    const deleteBtn = list.querySelector('.delete-reading');
    assert.ok(deleteBtn);
    deleteBtn.dispatchEvent(new page.window.MouseEvent('click', { bubbles: true }));
    await page.flush();
    assert.match(status.textContent, /1 reading recorded\./);

    // Delete remaining
    const deleteBtn2 = list.querySelector('.delete-reading');
    deleteBtn2.dispatchEvent(new page.window.MouseEvent('click', { bubbles: true }));
    await page.flush();
    assert.match(status.textContent, /No readings recorded yet\./);
  } finally {
    page.close();
  }
});

test('guide page searches topics and saves checklist', async () => {
  const page = await loadPage({ root: __dirname, page: 'guide.html', rpc: readFixture });
  try {
    const search = page.document.getElementById('guide-search');
    assert.ok(search);

    const topics = () => Array.from(page.document.querySelectorAll('[data-guide-topic]'));
    assert.equal(topics().length, 5);
    assert.ok(topics().every((t) => !t.hidden));

    await page.input('#guide-search', 'glass');
    await page.flush();
    const visible = topics().filter((t) => !t.hidden);
    assert.equal(visible.length, 1);
    assert.match(visible[0].textContent, /No glass or food/);

    // Clear search
    await page.input('#guide-search', '');
    await page.flush();
    assert.ok(topics().every((t) => !t.hidden));

    // Checklist exists and is interactive
    const checklist = page.document.getElementById('packing-checklist');
    assert.ok(checklist);
    const checkboxes = checklist.querySelectorAll('input[type="checkbox"]');
    assert.equal(checkboxes.length, 5);
    assert.equal(checkboxes[0].checked, false);
    checkboxes[0].checked = true;
    checkboxes[0].dispatchEvent(new page.window.Event('change', { bubbles: true }));
    await page.flush();
    assert.equal(checkboxes[0].checked, true);
  } finally {
    page.close();
  }
});

test('membership page shows read-only mode without wallet and disables actions', async () => {
  const page = await loadPage({ root: __dirname, page: 'membership.html', rpc: readFixture });
  try {
    const walletStatus = page.document.getElementById('wallet-status');
    const readonlyStatus = page.document.getElementById('readonly-status');
    const account = page.document.getElementById('wallet-account');
    const network = page.document.getElementById('wallet-network');
    const ethBalance = page.document.getElementById('sepolia-balance');
    const wethBalance = page.document.getElementById('weth-balance');

    assert.ok(walletStatus);
    assert.match(walletStatus.textContent, /No wallet detected|Wallets detected/);
    assert.equal(readonlyStatus.textContent, 'Read-only mode');
    assert.equal(account.textContent, 'Not connected');
    assert.equal(network.textContent, 'Unknown');
    assert.equal(ethBalance.textContent, '0');
    assert.equal(wethBalance.textContent, '0');

    // Wallet action buttons disabled when no connected wallet
    const connectBtn = page.document.getElementById('connect-wallet');
    const disconnectBtn = page.document.getElementById('disconnect-wallet');
    const signBtn = page.document.getElementById('sign-pledge');
    const confirmBtn = page.document.getElementById('confirm-wrap');
    assert.ok(connectBtn);
    assert.equal(disconnectBtn.disabled, true);
    assert.equal(signBtn.disabled, true);
    assert.equal(confirmBtn.disabled, true);
  } finally {
    page.close();
  }
});

test('membership page handles failing RPC reads gracefully', async () => {
  const page = await loadPage({ root: __dirname, page: 'membership.html', rpc: readFixtureFail });
  try {
    const walletStatus = page.document.getElementById('wallet-status');
    const readonlyStatus = page.document.getElementById('readonly-status');
    assert.ok(walletStatus);
    // Without a wallet connected, RPC failure should not crash the page; read-only mode remains.
    assert.equal(readonlyStatus.textContent, 'Read-only mode');
    const account = page.document.getElementById('wallet-account');
    assert.equal(account.textContent, 'Not connected');
  } finally {
    page.close();
  }
});
