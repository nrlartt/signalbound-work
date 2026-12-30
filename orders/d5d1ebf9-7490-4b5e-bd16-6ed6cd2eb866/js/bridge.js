(function () {
  'use strict';
  var B = window.Brimwell = window.Brimwell || {};
  var SEPOLIA_RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
  var RISE_RPC = 'https://testnet.riselabs.xyz';
  var BRIDGE = '0xe9a531a5d7253c9823c74af155d22fe14568b610';
  var RISE_CHAIN_ID = '0xaa39db';
  var MIN_GAS = 200000n;
  var state = {
    recipient: '',
    amountWei: 100000000000000n,
    balanceWei: null,
    riseBalanceWei: null,
    review: null,
    pending: false,
    history: [],
    lastHash: null,
    pollTimer: null
  };

  function storageKey(suffix) {
    var account = B.wallet.account();
    return 'brimwell-bridge-' + (account || 'preview') + '-' + suffix;
  }
  function loadHistory() {
    try {
      var raw = B.storage.get(storageKey('history'));
      state.history = raw ? JSON.parse(raw) : [];
    } catch (e) { state.history = []; }
  }
  function saveHistory() { B.storage.set(storageKey('history'), JSON.stringify(state.history)); }
  function setStatus(text, kind) {
    var el = document.getElementById('bridge-status');
    if (!el) return;
    el.textContent = text;
    el.className = 'status' + (kind ? ' ' + kind : '');
  }
  function validAddress(value) {
    var v = String(value || '').trim().toLowerCase();
    return /^0x[0-9a-f]{40}$/.test(v) && v !== '0x0000000000000000000000000000000000000000';
  }
  function normalizeAddress(value) { return String(value || '').trim().toLowerCase(); }
  function parseEthToWei(text) {
    var value = String(text || '').trim();
    if (!/^\d+(\.\d{0,18})?$/.test(value)) return null;
    var parts = value.split('.');
    var frac = (parts[1] || '').padEnd(18, '0');
    try { return BigInt(parts[0] + frac); } catch (e) { return null; }
  }
  function padWord(value) { return BigInt(value).toString(16).padStart(64, '0'); }
  function encodeCalldata(recipient) {
    return '0x9a2ac6d5' +
      padWord(BigInt(recipient)) +
      padWord(MIN_GAS) +
      padWord(96n) +
      padWord(0n);
  }

  function refreshPreview() {
    var notice = document.getElementById('bridge-preview');
    if (notice) notice.style.display = B.wallet.account() ? 'none' : '';
  }
  function refreshBalances() {
    var account = B.wallet.account();
    var sepoliaEl = document.getElementById('bridge-balance-sepolia');
    var riseEl = document.getElementById('bridge-balance-rise');
    if (!account) {
      if (sepoliaEl) sepoliaEl.textContent = 'Sepolia ETH: connect wallet';
      if (riseEl) riseEl.textContent = 'RISE ETH: connect wallet';
      return;
    }
    if (sepoliaEl) { sepoliaEl.textContent = 'Sepolia ETH: loading'; sepoliaEl.className = 'status loading'; }
    if (riseEl) { riseEl.textContent = 'RISE ETH: loading'; riseEl.className = 'status loading'; }
    B.rpc(SEPOLIA_RPC, 'eth_getBalance', [account, 'latest']).then(function (result) {
      state.balanceWei = BigInt(result);
      if (sepoliaEl) { sepoliaEl.textContent = 'Sepolia ETH: ' + B.formatEth(result); sepoliaEl.className = 'status'; }
    }).catch(function (err) {
      if (sepoliaEl) { sepoliaEl.textContent = 'Sepolia ETH: ' + (err && err.message ? err.message : 'read failed'); sepoliaEl.className = 'status error'; }
    });
    B.rpc(RISE_RPC, 'eth_getBalance', [account, 'latest']).then(function (result) {
      state.riseBalanceWei = BigInt(result);
      if (riseEl) { riseEl.textContent = 'RISE ETH: ' + B.formatEth(result); riseEl.className = 'status'; }
    }).catch(function (err) {
      if (riseEl) { riseEl.textContent = 'RISE ETH: ' + (err && err.message ? err.message : 'read failed'); riseEl.className = 'status error'; }
    });
  }

  function renderReview() {
    var el = document.getElementById('bridge-review');
    if (!el) return;
    if (!state.review) { el.textContent = 'No transaction under review.'; el.className = 'empty'; return; }
    el.className = '';
    el.innerHTML = '';
    var r = state.review;
    ['Account: ' + B.formatAddress(r.account),
     'Recipient: ' + B.formatAddress(r.recipient),
     'Amount: ' + B.formatEth('0x' + r.amountWei.toString(16)) + ' ETH',
     'Minimum gas: 200000',
     'Extra data: empty'].forEach(function (line) {
      var p = document.createElement('p'); p.textContent = line; el.appendChild(p);
    });
    var code = document.getElementById('bridge-calldata');
    if (code) code.textContent = r.calldata;
  }
  function renderHistory() {
    var el = document.getElementById('bridge-history');
    if (!el) return;
    if (!state.history.length) { el.textContent = 'No transactions yet.'; el.className = 'history empty'; return; }
    el.className = 'history';
    el.innerHTML = '';
    state.history.slice().reverse().forEach(function (item) {
      var row = document.createElement('div');
      row.style.padding = '.35rem 0';
      row.textContent = item.status + ' - ' + B.formatEth('0x' + BigInt(item.amount).toString(16)) + ' ETH to ' + B.formatAddress(item.recipient) + ' - ' + item.hash;
      var copy = document.createElement('button');
      copy.type = 'button'; copy.className = 'secondary'; copy.textContent = 'Copy Hash';
      copy.setAttribute('data-action', 'copy-hash'); copy.setAttribute('data-hash', item.hash);
      row.appendChild(copy);
      el.appendChild(row);
    });
  }

  function openReview() {
    if (!B.wallet.account()) { setStatus('Connect a wallet to review a bridge transaction.', 'error'); return; }
    var recipient = normalizeAddress(document.getElementById('bridge-recipient').value || B.wallet.account());
    if (!validAddress(recipient)) { setStatus('Enter a valid nonzero recipient address.', 'error'); return; }
    var amountWei = parseEthToWei(document.getElementById('bridge-amount').value);
    if (amountWei === null) { setStatus('Enter a valid ETH amount with up to 18 decimals.', 'error'); return; }
    var minWei = 100000000000000n;
    var maxWei = state.balanceWei ? state.balanceWei - 2000000000000000n : null;
    if (amountWei < minWei) { setStatus('Minimum amount is 0.0001 ETH.', 'error'); return; }
    if (maxWei !== null && amountWei > maxWei) { setStatus('Amount must leave at least 0.002 ETH for gas.', 'error'); return; }
    state.review = {
      account: B.wallet.account(),
      recipient: recipient,
      amountWei: amountWei,
      calldata: encodeCalldata(recipient)
    };
    renderReview();
    setStatus('Review opened. Verify details before sending.', '');
  }

  function sendBridge() {
    if (!B.wallet.account()) { setStatus('Connect a wallet to send.', 'error'); return; }
    if (!state.review) { setStatus('Open a review before sending.', 'error'); return; }
    if (B.wallet.chainId() !== '0xaa36a7') { setStatus('Switch to Sepolia before sending.', 'error'); return; }
    if (B.wallet.account() !== state.review.account) { setStatus('Connected account changed. Reopen review.', 'error'); invalidateReview(); return; }
    var currentRecipient = normalizeAddress(document.getElementById('bridge-recipient').value || B.wallet.account());
    if (currentRecipient !== state.review.recipient) { setStatus('Recipient changed. Reopen review.', 'error'); invalidateReview(); return; }
    state.pending = true;
    setStatus('Sending transaction...', 'loading');
    B.wallet.provider.request({
      method: 'eth_sendTransaction',
      params: [{
        from: B.wallet.account(),
        to: BRIDGE,
        value: '0x' + state.review.amountWei.toString(16),
        data: state.review.calldata
      }]
    }).then(function (hash) {
      state.lastHash = hash;
      state.history.unshift({ hash: hash, status: 'pending', amount: state.review.amountWei.toString(), recipient: state.review.recipient, time: Date.now() });
      saveHistory();
      renderHistory();
      pollReceipt(hash);
    }).catch(function (err) {
      state.pending = false;
      setStatus(err && err.message ? err.message : 'Transaction rejected or failed.', 'error');
    });
  }
  function invalidateReview() { state.review = null; renderReview(); }

  function pollReceipt(hash) {
    B.rpc(SEPOLIA_RPC, 'eth_getTransactionReceipt', [hash]).then(function (receipt) {
      if (!receipt) {
        state.pollTimer = setTimeout(function () { pollReceipt(hash); }, 4000);
        return;
      }
      var success = receipt.status === '0x1';
      var item = state.history.find(function (entry) { return entry.hash === hash; });
      if (item) item.status = success ? 'success' : 'failed';
      saveHistory();
      renderHistory();
      state.pending = false;
      if (success) setStatus('Bridge transaction confirmed.', '');
      else setStatus('Transaction failed or reverted.', 'error');
      state.review = null;
      renderReview();
    }).catch(function () {
      state.pollTimer = setTimeout(function () { pollReceipt(hash); }, 4000);
    });
  }

  function copyHash(hash) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(hash).catch(function () {});
    } else {
      var ta = document.createElement('textarea');
      ta.value = hash;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  function addNetwork() {
    if (!B.wallet.provider) { setStatus('Connect a wallet first.', 'error'); return; }
    B.wallet.provider.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: RISE_CHAIN_ID,
        chainName: 'RISE Testnet',
        rpcUrls: [RISE_RPC],
        nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 }
      }]
    }).then(function () {
      setStatus('RISE Testnet added to wallet.', '');
    }).catch(function (err) {
      setStatus(err && err.message ? err.message : 'Could not add RISE Testnet.', 'error');
    });
  }

  function bind() {
    var reviewBtn = document.getElementById('bridge-review-open');
    if (reviewBtn) reviewBtn.addEventListener('click', openReview);
    var cancelBtn = document.getElementById('bridge-cancel-review');
    if (cancelBtn) cancelBtn.addEventListener('click', function () { invalidateReview(); setStatus('Review cancelled.', ''); });
    var sendBtn = document.getElementById('bridge-send');
    if (sendBtn) sendBtn.addEventListener('click', sendBridge);
    var retryBtn = document.getElementById('bridge-retry');
    if (retryBtn) retryBtn.addEventListener('click', refreshBalances);
    var addBtn = document.getElementById('bridge-add-network');
    if (addBtn) addBtn.addEventListener('click', addNetwork);
    var history = document.getElementById('bridge-history');
    if (history) history.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.getAttribute && t.getAttribute('data-action') === 'copy-hash') copyHash(t.getAttribute('data-hash'));
    });
    var recipientInput = document.getElementById('bridge-recipient');
    if (recipientInput) recipientInput.addEventListener('input', invalidateReview);
    var amountInput = document.getElementById('bridge-amount');
    if (amountInput) amountInput.addEventListener('input', invalidateReview);
  }

  function init() {
    loadHistory();
    bind();
    refreshPreview();
    var recipientInput = document.getElementById('bridge-recipient');
    if (recipientInput && !recipientInput.value && B.wallet.account()) recipientInput.value = B.wallet.account();
    refreshBalances();
    renderReview();
    renderHistory();
    B.wallet.onAccountsChanged(function (account) {
      loadHistory();
      refreshPreview();
      var input = document.getElementById('bridge-recipient');
      if (input && (!input.value || input.value.toLowerCase() === (state.review ? state.review.account : ''))) input.value = account || '';
      refreshBalances();
      renderReview();
      renderHistory();
    });
    B.wallet.onChainChanged(function () { refreshPreview(); });
    setStatus('Connect a wallet to begin.', '');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  B.bridge = { init: init, state: state };
})();
