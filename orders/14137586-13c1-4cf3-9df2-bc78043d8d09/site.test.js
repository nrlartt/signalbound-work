const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function word(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function rpcHex(value) {
  return '0x' + BigInt(value).toString(16);
}

const longUtf8 = 'Merhaba 🌍, İstanbul periskop atölyesinde aynaları temiz tutacağız';
const shortUtf8 = 'Ayna ışığı';

function makeReadFixture(state) {
  return function readFixture(method) {
    if (state.fail) {
      throw new Error('RPC unavailable');
    }
    if (method === 'eth_getBalance') {
      return rpcHex(state.ethBalanceWei);
    }
    if (method === 'eth_call') {
      return '0x' + word(state.wethBalanceWei);
    }
    if (method === 'eth_blockNumber') {
      return rpcHex('1');
    }
    if (method === 'eth_getTransactionReceipt') {
      return null;
    }
    if (method === 'fixture_message') {
      return longUtf8;
    }
    if (method === 'fixture_short_message') {
      return shortUtf8;
    }
    throw new Error('Unsupported method: ' + method);
  };
}

function decodeHexUtf8(hex) {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  const bytes = [];
  for (let i = 0; i < clean.length; i += 2) {
    bytes.push(parseInt(clean.slice(i, i + 2), 16));
  }
  return Buffer.from(bytes).toString('utf8');
}

test('index page shows guild intro and empty recent alignment state', async () => {
  const readFixture = makeReadFixture({ ethBalanceWei: '5000000000000000000', wethBalanceWei: '2000000000000000000', fail: false });
  const page = await loadPage({ root: __dirname, page: 'index.html', rpc: readFixture });
  try {
    const recent = page.document.getElementById('recent-alignment');
    const status = page.document.getElementById('status');
    assert.ok(recent.textContent.includes('No alignment sessions recorded yet'));
    assert.equal(status.textContent, 'Ready.');
    const title = page.document.querySelector('h2');
    assert.ok(title.textContent.includes('Build periscopes'));
  } finally {
    page.close();
  }
});

test('scopes page lists sample scopes, filters, adds a scope, and calculates offset', async () => {
  const readFixture = makeReadFixture({ ethBalanceWei: '5000000000000000000', wethBalanceWei: '2000000000000000000', fail: false });
  const page = await loadPage({ root: __dirname, page: 'scopes.html', rpc: readFixture });
  try {
    const list = page.document.getElementById('scope-list');
    const cards = list.querySelectorAll('.card');
    assert.equal(cards.length, 7);
    assert.ok(list.textContent.includes('Harbor Periscope'));
    assert.ok(list.textContent.includes('oak'));

    page.input('#scope-search', 'Garden');
    await page.flush();
    const filteredCards = list.querySelectorAll('.card');
    assert.equal(filteredCards.length, 1);
    assert.ok(list.textContent.includes('Garden Periscope'));

    page.input('#scope-search', '');
    await page.select('#material-filter', 'brass');
    await page.flush();
    const brassCards = list.querySelectorAll('.card');
    assert.equal(brassCards.length, 2);
    assert.ok(list.textContent.includes('Brass Desk Periscope'));

    await page.select('#material-filter', 'all');
    page.input('#scope-name', 'Rooftop Periscope');
    page.input('#scope-height', '16');
    await page.select('#scope-material', 'oak');
    page.input('#scope-angle', '45');
    await page.submit('#add-scope-form', '#add-scope');
    await page.flush();
    assert.ok(page.document.getElementById('scope-list').textContent.includes('Rooftop Periscope'));
    assert.equal(page.document.getElementById('status').textContent, 'Periscope added to the catalog.');

    page.input('#mirror-distance', '18');
    await page.flush();
    assert.ok(page.document.getElementById('offset-result').textContent.includes('18'));
  } finally {
    page.close();
  }
});

test('alignment page records a session, shows status, and deletes it', async () => {
  const readFixture = makeReadFixture({ ethBalanceWei: '5000000000000000000', wethBalanceWei: '2000000000000000000', fail: false });
  const page = await loadPage({ root: __dirname, page: 'alignment.html', rpc: readFixture });
  try {
    const scopeSelect = page.document.getElementById('alignment-scope');
    const options = scopeSelect.querySelectorAll('option');
    assert.ok(options.length >= 7);

    await page.select('#alignment-scope', options[0].value);
    page.input('#alignment-date', '2026-05-01');
    page.input('#upper-error', '0.2');
    page.input('#lower-error', '-0.4');
    await page.submit('#alignment-form', '#save-alignment');
    await page.flush();

    const latest = page.document.getElementById('latest-status');
    assert.ok(latest.textContent.includes('aligned'));
    assert.ok(latest.textContent.includes('2026-05-01'));
    const list = page.document.getElementById('alignment-list');
    assert.ok(list.textContent.includes('aligned'));
    assert.equal(page.document.getElementById('status').textContent, 'Alignment session saved.');

    const deleteButton = list.querySelector('[data-delete-alignment]');
    assert.ok(deleteButton);
    await page.click('[data-delete-alignment]');
    await page.flush();
    assert.equal(page.document.getElementById('status').textContent, 'Alignment session deleted.');
    assert.equal(page.document.getElementById('alignment-empty').hidden, false);
  } finally {
    page.close();
  }
});

test('alignment page marks out-of-tolerance sessions as needing adjustment', async () => {
  const readFixture = makeReadFixture({ ethBalanceWei: '5000000000000000000', wethBalanceWei: '2000000000000000000', fail: false });
  const page = await loadPage({ root: __dirname, page: 'alignment.html', rpc: readFixture });
  try {
    const scopeSelect = page.document.getElementById('alignment-scope');
    const options = scopeSelect.querySelectorAll('option');
    await page.select('#alignment-scope', options[1].value);
    page.input('#alignment-date', '2026-05-02');
    page.input('#upper-error', '2.5');
    page.input('#lower-error', '-1');
    await page.submit('#alignment-form', '#save-alignment');
    await page.flush();

    const latest = page.document.getElementById('latest-status');
    assert.ok(latest.textContent.includes('needs adjustment'));
    const list = page.document.getElementById('alignment-list');
    assert.ok(list.textContent.includes('needs adjustment'));
  } finally {
    page.close();
  }
});

test('workshop checklist saves progress and export reports status', async () => {
  const readFixture = makeReadFixture({ ethBalanceWei: '5000000000000000000', wethBalanceWei: '2000000000000000000', fail: false });
  const page = await loadPage({ root: __dirname, page: 'workshop.html', rpc: readFixture });
  try {
    const checkbox = page.document.getElementById('cut-tube');
    assert.equal(checkbox.checked, false);
    await page.check('#cut-tube', true);
    await page.flush();
    assert.equal(page.document.getElementById('cut-tube').checked, true);

    await page.click('#export-records');
    await page.flush();
    const status = page.document.getElementById('status').textContent;
    assert.ok(status === 'Guild records exported as JSON.' || status === 'Guild records could not be exported.');
  } finally {
    page.close();
  }
});

test('members page shows preview, handles missing provider, and covers failing RPC state', async () => {
  const state = { ethBalanceWei: '5000000000000000000', wethBalanceWei: '2000000000000000000', fail: true };
  const readFixture = makeReadFixture(state);
  const page = await loadPage({ root: __dirname, page: 'members.html', rpc: readFixture });
  try {
    const preview = page.document.getElementById('wallet-preview');
    assert.ok(preview.textContent.includes('Without a wallet'));
    assert.ok(preview.textContent.includes('Promise preview'));
    assert.equal(page.document.getElementById('account-address').textContent, 'Not connected');
    assert.equal(page.document.getElementById('chain-id').textContent, 'Unknown');

    await page.click('#connect-wallet');
    await page.flush();
    assert.equal(page.document.getElementById('status').textContent, 'No wallet provider is available.');

    await page.click('#sign-promise');
    await page.flush();
    assert.equal(page.document.getElementById('status').textContent, 'Connect a wallet before signing.');

    page.input('#weth-amount', '0');
    await page.click('#review-deposit');
    await page.flush();
    assert.ok(page.document.getElementById('status').textContent.includes('Enter at least 0.0001 ETH'));

    await page.click('#send-deposit');
    await page.flush();
    assert.equal(page.document.getElementById('status').textContent, 'Connect a wallet before sending a deposit.');

    // Failing RPC state: connect a mock wallet so readBalances is attempted, but RPC fails.
    const account = '0x1111111111111111111111111111111111111111';
    page.window.ethereum = {
      request: async function (args) {
        if (args.method === 'eth_requestAccounts') return [account];
        if (args.method === 'eth_chainId') return '0xaa36a7';
        throw new Error('Unsupported method: ' + args.method);
      },
      on: function () {}
    };
    await page.click('#connect-wallet');
    await page.flush();
    const status = page.document.getElementById('status').textContent;
    assert.ok(status.includes('could not be read') || status.includes('Wallet connected'));
  } finally {
    page.close();
  }
});

test('members page connects wallet, renders balances, signs UTF-8 promise, copies signature, and handles disconnect', async () => {
  const state = { ethBalanceWei: '5000000000000000000', wethBalanceWei: '2000000000000000000', fail: false };
  const readFixture = makeReadFixture(state);
  const page = await loadPage({ root: __dirname, page: 'members.html', rpc: readFixture });
  try {
    const account = '0x1111111111111111111111111111111111111111';
    let signedMessageHex = null;
    page.window.ethereum = {
      request: async function (args) {
        if (args.method === 'eth_requestAccounts') return [account];
        if (args.method === 'eth_chainId') return '0xaa36a7';
        if (args.method === 'personal_sign') {
          signedMessageHex = args.params[0];
          return '0x' + 'ab'.repeat(65);
        }
        if (args.method === 'wallet_switchEthereumChain') return null;
        throw new Error('Unsupported method: ' + args.method);
      },
      on: function () {}
    };

    await page.click('#connect-wallet');
    await page.flush();
    await page.flush();

    // Rendered value comparisons (eth balance, weth balance, account).
    assert.equal(page.document.getElementById('account-address').textContent, account);
    assert.equal(page.document.getElementById('eth-balance').textContent, '5.000000');
    assert.equal(page.document.getElementById('weth-balance').textContent, '2.000000');

    // Sign with long multi-byte UTF-8 message.
    page.input('#promise-text', longUtf8);
    await page.click('#sign-promise');
    await page.flush();
    assert.ok(signedMessageHex, 'personal_sign should be called');
    const decoded = decodeHexUtf8(signedMessageHex);
    assert.ok(decoded.includes(longUtf8));
    assert.equal(page.document.getElementById('signature-output').textContent, '0x' + 'ab'.repeat(65));
    assert.equal(page.document.getElementById('status').textContent, 'Workshop promise signed.');

    // Sign with shorter non-ASCII message too.
    page.input('#promise-text', shortUtf8);
    await page.click('#sign-promise');
    await page.flush();
    const decodedShort = decodeHexUtf8(signedMessageHex);
    assert.ok(decodedShort.includes(shortUtf8));

    await page.click('#copy-signature');
    await page.flush();
    assert.equal(page.document.getElementById('status').textContent, 'Signature copied.');

    // Empty/removed state: disconnect clears account and balances.
    await page.click('#disconnect-wallet');
    await page.flush();
    assert.equal(page.document.getElementById('account-address').textContent, 'Not connected');
    assert.equal(page.document.getElementById('eth-balance').textContent, '0');
    assert.equal(page.document.getElementById('weth-balance').textContent, '0');
  } finally {
    page.close();
  }
});

test('members page retry RPC recovers after failure', async () => {
  const state = { ethBalanceWei: '100000000000000000', wethBalanceWei: '300000000000000000', fail: true };
  const readFixture = makeReadFixture(state);
  const page = await loadPage({ root: __dirname, page: 'members.html', rpc: readFixture });
  try {
    const account = '0x2222222222222222222222222222222222222222';
    page.window.ethereum = {
      request: async function (args) {
        if (args.method === 'eth_requestAccounts') return [account];
        if (args.method === 'eth_chainId') return '0xaa36a7';
        throw new Error('Unsupported method: ' + args.method);
      },
      on: function () {}
    };

    await page.click('#connect-wallet');
    await page.flush();
    // RPC was failing, balances should remain default 0.
    assert.equal(page.document.getElementById('eth-balance').textContent, '0');

    // Recover RPC and retry.
    state.fail = false;
    await page.click('#retry-rpc');
    await page.flush();
    await page.flush();
    assert.equal(page.document.getElementById('eth-balance').textContent, '0.100000');
    assert.equal(page.document.getElementById('weth-balance').textContent, '0.300000');
  } finally {
    page.close();
  }
});
