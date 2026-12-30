(function () {
  'use strict';

  var RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  var SEPOLIA_CHAIN_ID = '0xaa36a7';
  var WETH_ADDRESS = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  var MIN_WRAP = 100000000000000n;
  var GAS_RESERVE = 1000000000000000n;

  var provider = null;
  var account = null;
  var chainId = null;
  var ethBalance = 0n;
  var wethBalance = 0n;
  var discovered = [];
  var pendingWrap = null;
  var signature = '';

  function byId(id) { return document.getElementById(id); }
  function status(id, text, kind) { window.Steamhollow.status(id, text, kind); }
  function shortAddress(value) { return value ? value.slice(0, 6) + '...' + value.slice(-4) : 'Not connected'; }
  function toHex(value) { return '0x' + value.toString(16); }
  function utf8ToHex(text) {
    var bytes = new TextEncoder().encode(text);
    var hex = '0x';
    for (var i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, '0');
    return hex;
  }
  function parseEth(value) {
    var parts = String(value).trim().split('.');
    if (parts.length > 2 || !/^\d*$/.test(parts[0]) || (parts[1] && !/^\d*$/.test(parts[1]))) return null;
    var whole = parts[0] || '0';
    var frac = (parts[1] || '').padEnd(18, '0').slice(0, 18);
    try { return BigInt(whole) * 1000000000000000000n + BigInt(frac || '0'); } catch (e) { return null; }
  }
  function formatEth(wei) { return (Number(wei) / 1e18).toFixed(6); }

  async function rpcCall(method, params) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 8000);
    try {
      var response = await fetch(RPC_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params }),
        signal: controller.signal
      });
      var json = await response.json();
      if (json.error) throw new Error(json.error.message || 'RPC error');
      return json.result;
    } finally {
      clearTimeout(timer);
    }
  }

  function setWalletButtons(enabled) {
    ['connect-wallet', 'disconnect-wallet', 'switch-sepolia', 'sign-pledge', 'copy-signature', 'confirm-wrap'].forEach(function (id) {
      var el = byId(id);
      if (el) el.disabled = !enabled;
    });
  }

  function renderWallets() {
    var list = byId('wallet-list');
    if (!list) return;
    list.innerHTML = '';
    if (discovered.length === 0) {
      var item = document.createElement('article');
      item.className = 'pool-item';
      item.textContent = 'No EIP-6963 wallet detected.';
      list.appendChild(item);
      return;
    }
    discovered.forEach(function (wallet) {
      var item = document.createElement('article');
      item.className = 'pool-item';
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Connect ' + (wallet.info && wallet.info.name ? wallet.info.name : 'wallet');
      button.addEventListener('click', function () { connect(wallet.provider); });
      item.appendChild(button);
      list.appendChild(item);
    });
  }

  function renderState() {
    var accountEl = byId('wallet-account');
    var networkEl = byId('wallet-network');
    var ethEl = byId('sepolia-balance');
    var wethEl = byId('weth-balance');
    var readonly = byId('readonly-preview');
    var readonlyStatus = byId('readonly-status');
    if (accountEl) accountEl.textContent = account ? account : 'Not connected';
    if (networkEl) networkEl.textContent = chainId ? chainId : 'Unknown';
    if (ethEl) ethEl.textContent = account ? formatEth(ethBalance) + ' ETH' : '0';
    if (wethEl) wethEl.textContent = account ? formatEth(wethBalance) + ' WETH' : '0';
    if (readonly) readonly.textContent = account ? 'Wallet connected. Sepolia actions are available.' : 'Wallet data is unavailable until a wallet is connected.';
    if (readonlyStatus) readonlyStatus.textContent = account ? 'Wallet connected' : 'Read-only mode';
    setWalletButtons(!!account);
    var switchButton = byId('switch-sepolia');
    if (switchButton) switchButton.disabled = !account || chainId === SEPOLIA_CHAIN_ID;
    var signButton = byId('sign-pledge');
    if (signButton) signButton.disabled = !account || chainId !== SEPOLIA_CHAIN_ID;
    var confirmButton = byId('confirm-wrap');
    if (confirmButton) confirmButton.disabled = !account || chainId !== SEPOLIA_CHAIN_ID || !pendingWrap;
  }

  async function refreshBalances() {
    if (!account || chainId !== SEPOLIA_CHAIN_ID) return;
    try {
      ethBalance = BigInt(await rpcCall('eth_getBalance', [account, 'latest']));
      var data = '0x70a08231' + account.slice(2).toLowerCase().padStart(64, '0');
      var result = await rpcCall('eth_call', [{ to: WETH_ADDRESS, data: data }, 'latest']);
      wethBalance = BigInt(result || '0x0');
      status('wallet-status', 'Connected to Sepolia.', '');
    } catch (error) {
      status('wallet-status', 'Could not read Sepolia balances: ' + (error && error.message ? error.message : 'network error'), 'error');
    }
    renderState();
  }

  function attachProviderEvents() {
    if (!provider || !provider.on) return;
    provider.on('accountsChanged', function (accounts) {
      account = Array.isArray(accounts) && accounts.length ? accounts[0] : null;
      if (!account) {
        chainId = null; ethBalance = 0n; wethBalance = 0n; pendingWrap = null;
      }
      renderState();
      refreshBalances();
    });
    provider.on('chainChanged', function (id) {
      chainId = id;
      ethBalance = 0n; wethBalance = 0n;
      renderState();
      refreshBalances();
    });
  }

  async function connect(selectedProvider) {
    provider = selectedProvider || (discovered.length ? discovered[0].provider : window.ethereum);
    if (!provider || !provider.request) {
      status('wallet-status', 'No wallet is available. Read-only previews are shown.', 'empty');
      renderState();
      return;
    }
    try {
      var accounts = await provider.request({ method: 'eth_requestAccounts' });
      account = Array.isArray(accounts) && accounts.length ? accounts[0] : null;
      chainId = await provider.request({ method: 'eth_chainId' });
      attachProviderEvents();
      status('wallet-status', account ? 'Wallet connected.' : 'No account returned.', account ? '' : 'error');
      renderState();
      await refreshBalances();
      if (chainId !== SEPOLIA_CHAIN_ID) status('wallet-status', 'Switch to Sepolia to use wallet actions.', 'empty');
    } catch (error) {
      status('wallet-status', 'Wallet connection failed: ' + (error && error.message ? error.message : 'unknown error'), 'error');
    }
  }

  async function switchToSepolia() {
    if (!provider) return;
    try {
      await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: SEPOLIA_CHAIN_ID }] });
      chainId = SEPOLIA_CHAIN_ID;
      status('wallet-status', 'Switched to Sepolia.', '');
      renderState();
      await refreshBalances();
    } catch (error) {
      if (error && error.code === 4902) {
        try {
          await provider.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: SEPOLIA_CHAIN_ID,
              chainName: 'Sepolia',
              nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 },
              rpcUrls: [RPC_URL],
              blockExplorerUrls: ['https://sepolia.etherscan.io']
            }]
          });
          chainId = SEPOLIA_CHAIN_ID;
          status('wallet-status', 'Sepolia added and selected.', '');
          renderState();
          await refreshBalances();
        } catch (addError) {
          status('wallet-status', 'Could not add Sepolia: ' + (addError && addError.message ? addError.message : 'unknown error'), 'error');
        }
      } else {
        status('wallet-status', 'Could not switch networks: ' + (error && error.message ? error.message : 'unknown error'), 'error');
      }
    }
  }

  function disconnect() {
    provider = null; account = null; chainId = null; ethBalance = 0n; wethBalance = 0n; pendingWrap = null; signature = '';
    var sig = byId('pledge-signature'); if (sig) sig.value = '';
    status('wallet-status', 'Disconnected.', '');
    renderState();
  }

  async function signPledge() {
    if (!provider || !account || chainId !== SEPOLIA_CHAIN_ID) return;
    var date = new Date().toISOString().slice(0, 10);
    var message = 'I will keep the springs clean and quiet — ' + account + ' — ' + date;
    try {
      signature = await provider.request({ method: 'personal_sign', params: [utf8ToHex(message), account] });
      var field = byId('pledge-signature'); if (field) field.value = signature;
      var copyButton = byId('copy-signature'); if (copyButton) copyButton.disabled = !signature;
      status('pledge-status', 'Pledge signed.', '');
    } catch (error) {
      status('pledge-status', 'Signing failed: ' + (error && error.message ? error.message : 'unknown error'), 'error');
    }
  }

  async function copySignature() {
    if (!signature) return;
    var ok = await window.Steamhollow.copy(signature);
    status('pledge-status', ok ? 'Signature copied.' : 'Could not copy signature.', ok ? '' : 'error');
  }

  function reviewWrap(event) {
    event.preventDefault();
    if (!account || chainId !== SEPOLIA_CHAIN_ID) {
      status('wrap-status', 'Connect to Sepolia first.', 'error');
      return;
    }
    var amount = parseEth(byId('wrap-amount').value);
    if (amount === null || amount < MIN_WRAP) {
      status('wrap-status', 'Enter at least 0.0001 ETH.', 'error');
      pendingWrap = null; renderState(); return;
    }
    if (amount > ethBalance - GAS_RESERVE) {
      status('wrap-status', 'Amount must leave at least 0.001 ETH for gas.', 'error');
      pendingWrap = null; renderState(); return;
    }
    pendingWrap = amount;
    var review = byId('wrap-review');
    if (review) { review.hidden = false; review.textContent = 'Review: wrap ' + formatEth(amount) + ' ETH into WETH at ' + WETH_ADDRESS + '.'; }
    status('wrap-status', 'Review the wrap, then confirm.', '');
    renderState();
  }

  async function confirmWrap() {
    if (!provider || !account || !pendingWrap) return;
    try {
      status('wrap-status', 'Sending transaction…', 'loading');
      var hash = await provider.request({
        method: 'eth_sendTransaction',
        params: [{ from: account, to: WETH_ADDRESS, data: '0xd0e30db0', value: toHex(pendingWrap) }]
      });
      var txField = byId('wrap-tx'); if (txField) txField.value = hash;
      status('wrap-status', 'Transaction sent. Waiting for receipt…', 'loading');
      pollReceipt(hash);
    } catch (error) {
      status('wrap-status', 'Wrap failed: ' + (error && error.message ? error.message : 'unknown error'), 'error');
    }
  }

  function pollReceipt(hash, attempts) {
    attempts = attempts || 0;
    setTimeout(async function () {
      try {
        var receipt = await provider.request({ method: 'eth_getTransactionReceipt', params: [hash] });
        if (receipt) {
          status('receipt-status', receipt.status === '0x1' ? 'Transaction confirmed.' : 'Transaction failed.', receipt.status === '0x1' ? '' : 'error');
          pendingWrap = null;
          await refreshBalances();
          renderState();
          return;
        }
      } catch (error) {
        status('receipt-status', 'Receipt check failed: ' + (error && error.message ? error.message : 'unknown error'), 'error');
        return;
      }
      if (attempts < 30) pollReceipt(hash, attempts + 1);
      else status('receipt-status', 'Receipt not yet available. Check again later.', 'empty');
    }, 2000);
  }

  function handleAnnouncement(event) {
    if (event && event.detail && event.detail.provider) {
      discovered.push(event.detail);
      renderWallets();
    }
  }

  function init() {
    window.addEventListener('eip6963:announceProvider', handleAnnouncement);
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    if (!discovered.length && window.ethereum) {
      discovered.push({ info: { name: 'Injected wallet' }, provider: window.ethereum });
      renderWallets();
    }
    var connectButton = byId('connect-wallet');
    if (connectButton) connectButton.addEventListener('click', function () { connect(); });
    var disconnectButton = byId('disconnect-wallet');
    if (disconnectButton) disconnectButton.addEventListener('click', disconnect);
    var switchButton = byId('switch-sepolia');
    if (switchButton) switchButton.addEventListener('click', switchToSepolia);
    var signButton = byId('sign-pledge');
    if (signButton) signButton.addEventListener('click', signPledge);
    var copyButton = byId('copy-signature');
    if (copyButton) copyButton.addEventListener('click', copySignature);
    var form = byId('wrap-form');
    if (form) form.addEventListener('submit', reviewWrap);
    var confirmButton = byId('confirm-wrap');
    if (confirmButton) confirmButton.addEventListener('click', confirmWrap);
    status('wallet-status', discovered.length ? 'Wallets detected. Connect to continue.' : 'No wallet detected. Read-only previews are shown.', discovered.length ? '' : 'empty');
    renderState();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parseEth: parseEth, utf8ToHex: utf8ToHex };
  }
})();
