(function () {
  'use strict';
  var SEPOLIA_RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
  var MEGA_RPC = 'https://carrot.megaeth.com/rpc';
  var BRIDGE = '0x8033d50C753B3F19748F239ac8cF915b2888cD32';
  var HISTORY_KEY = 'stirrup-bridge-history';
  var state = { txHash: null, history: [], sepoliaBalance: null, megaBalance: null };
  var pollTimer = null;

  function S() { return window.Stirrup || {}; }
  function setStatus(message) { if (S().setStatus) S().setStatus(message, 'bridge-status'); }
  function account() { return S().getAccount ? S().getAccount() : null; }
  function provider() { return S().getProvider ? S().getProvider() : null; }
  function rpc(url, method, params) { return S().fetchRpc(url, method, params, 8000); }
  function padWord(value) { return BigInt(value).toString(16).padStart(64, '0'); }
  function toHex(value) { return '0x' + BigInt(value).toString(16); }
  function parseEth(text) {
    var parts = String(text || '').trim().split('.');
    if (parts.length > 2 || !/^\d+$/.test(parts[0] || '0') || (parts[1] && !/^\d+$/.test(parts[1]))) throw new Error('Invalid amount');
    var whole = parts[0] || '0';
    var frac = (parts[1] || '').padEnd(18, '0').slice(0, 18);
    if ((parts[1] || '').length > 18) throw new Error('Too many decimals');
    return BigInt(whole) * 1000000000000000000n + BigInt(frac || '0');
  }
  function formatEth(wei) {
    var s = wei.toString().padStart(19, '0');
    var whole = s.slice(0, s.length - 18) || '0';
    var frac = s.slice(s.length - 18).replace(/0+$/, '');
    return frac ? whole + '.' + frac : whole;
  }

  function calldata() {
    return '0x09fc8843' + padWord(200000) + padWord(64) + padWord(0);
  }

  function loadHistory() {
    try { var raw = window.localStorage.getItem(HISTORY_KEY); state.history = raw ? JSON.parse(raw) || [] : []; } catch (e) { state.history = []; }
    renderHistory();
  }
  function saveHistory() {
    try { window.localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history)); } catch (e) {}
  }
  function renderHistory() {
    var list = document.getElementById('bridge-history');
    if (!list) return;
    list.innerHTML = '';
    if (!state.history.length) { var li = document.createElement('li'); li.textContent = 'No saved bridges yet.'; list.appendChild(li); return; }
    state.history.forEach(function (item) {
      var li = document.createElement('li');
      li.textContent = item.hash + ' - ' + item.amount + ' ETH';
      list.appendChild(li);
    });
  }

  function updateReview() {
    var amountInput = document.getElementById('bridge-amount');
    var valueNode = document.getElementById('review-value');
    var dataNode = document.getElementById('review-data');
    var toNode = document.getElementById('review-to');
    if (toNode) toNode.textContent = BRIDGE;
    try {
      var wei = parseEth(amountInput ? amountInput.value : '');
      if (valueNode) valueNode.textContent = formatEth(wei) + ' ETH';
    } catch (e) {
      if (valueNode) valueNode.textContent = '0 ETH';
    }
    if (dataNode) dataNode.textContent = calldata();
  }

  function refreshBalances() {
    var acct = account();
    var sepoliaNode = document.getElementById('sepolia-balance');
    var megaNode = document.getElementById('megaeth-balance');
    var destStatus = document.getElementById('destination-status');
    if (!acct) {
      if (sepoliaNode) sepoliaNode.textContent = 'Connect wallet';
      if (megaNode) megaNode.textContent = 'Connect wallet';
      if (destStatus) destStatus.textContent = '';
      return;
    }
    rpc(SEPOLIA_RPC, 'eth_getBalance', [acct, 'latest']).then(function (result) {
      state.sepoliaBalance = BigInt(result);
      if (sepoliaNode) sepoliaNode.textContent = formatEth(state.sepoliaBalance) + ' ETH';
    }).catch(function () {
      if (sepoliaNode) sepoliaNode.textContent = 'Unavailable';
    });
    rpc(MEGA_RPC, 'eth_getBalance', [acct, 'latest']).then(function (result) {
      state.megaBalance = BigInt(result);
      if (megaNode) megaNode.textContent = formatEth(state.megaBalance) + ' ETH';
      if (destStatus) destStatus.textContent = '';
    }).catch(function () {
      if (megaNode && state.megaBalance !== null) megaNode.textContent = formatEth(state.megaBalance) + ' ETH';
      if (destStatus) destStatus.textContent = 'Destination RPC unavailable; Sepolia reading retained.';
    });
  }

  function addMegaETH() {
    var p = provider();
    if (!p) { setStatus('No wallet available.'); return; }
    p.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: '0x18c7',
        chainName: 'MegaETH Testnet',
        nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
        rpcUrls: [MEGA_RPC]
      }]
    }).then(function () { setStatus('MegaETH Testnet added to wallet.'); })
      .catch(function (error) { setStatus(error && error.message ? error.message : 'Could not add MegaETH Testnet.'); });
  }

  function waitForReceipt(hash) {
    rpc(SEPOLIA_RPC, 'eth_getTransactionReceipt', [hash]).then(function (receipt) {
      if (!receipt) { pollTimer = setTimeout(function () { waitForReceipt(hash); }, 4000); return; }
      if (receipt.status === '0x1') {
        state.history.unshift({ hash: hash, amount: formatEth(state.lastAmount || 0n) });
        state.history = state.history.slice(0, 20);
        saveHistory();
        renderHistory();
        setStatus('Bridge transaction confirmed.');
      } else {
        setStatus('Bridge transaction failed on chain.');
      }
    }).catch(function () {
      pollTimer = setTimeout(function () { waitForReceipt(hash); }, 4000);
    });
  }

  function sendBridge() {
    var acct = account();
    var p = provider();
    if (!acct || !p) { setStatus('Connect a wallet first.'); return; }
    var amountInput = document.getElementById('bridge-amount');
    var wei;
    try { wei = parseEth(amountInput ? amountInput.value : ''); } catch (e) { setStatus(e.message); return; }
    if (wei < 100000000000000n) { setStatus('Minimum amount is 0.0001 ETH.'); return; }
    rpc(SEPOLIA_RPC, 'eth_getBalance', [acct, 'latest']).then(function (result) {
      var balance = BigInt(result);
      var max = balance - 2000000000000000n;
      if (wei > max) { setStatus('Amount exceeds wallet balance minus 0.002 ETH.'); return; }
      state.lastAmount = wei;
      updateReview();
      return p.request({
        method: 'eth_sendTransaction',
        params: [{ from: acct, to: BRIDGE, value: toHex(wei), data: calldata() }]
      }).then(function (hash) {
        state.txHash = hash;
        var hashNode = document.getElementById('bridge-tx-hash');
        if (hashNode) hashNode.textContent = hash;
        var copy = document.getElementById('copy-tx');
        if (copy) copy.disabled = false;
        setStatus('Transaction submitted. Waiting for receipt...');
        if (pollTimer) clearTimeout(pollTimer);
        pollTimer = setTimeout(function () { waitForReceipt(hash); }, 4000);
      });
    }).catch(function (error) {
      setStatus(error && error.message ? error.message : 'Bridge failed.');
    });
  }

  function copyHash() {
    if (!state.txHash) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(state.txHash).catch(function () { fallbackCopy(state.txHash); });
    } else fallbackCopy(state.txHash);
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  function init() {
    loadHistory();
    updateReview();
    var amount = document.getElementById('bridge-amount');
    var send = document.getElementById('bridge-send');
    var add = document.getElementById('add-megaeth');
    var copy = document.getElementById('copy-tx');
    if (amount) amount.addEventListener('input', updateReview);
    if (send) send.addEventListener('click', sendBridge);
    if (add) add.addEventListener('click', addMegaETH);
    if (copy) copy.addEventListener('click', copyHash);
    refreshBalances();
    if (S().disableTransactionButtons) S().disableTransactionButtons(!account());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.Stirrup = window.Stirrup || {};
  window.Stirrup.bridge = {
    sendBridge: sendBridge,
    refreshBalances: refreshBalances,
    addMegaETH: addMegaETH,
    updateReview: updateReview,
    getState: function () { return state; }
  };
})();