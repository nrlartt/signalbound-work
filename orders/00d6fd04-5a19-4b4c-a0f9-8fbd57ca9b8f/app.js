(() => {
  if (typeof window === "undefined" || typeof document === "undefined" || typeof navigator === "undefined") return;
  const decode = (value) => typeof value === "string"
    ? value.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&#x27;", "'").replaceAll("&amp;", "&")
    : String(value ?? "");
  const fallback = (text) => {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0";
    (document.body || document.documentElement).appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, text.length);
    const copied = typeof document.execCommand === "function" && document.execCommand("copy");
    area.remove();
    if (!copied) throw new Error("Copy failed");
  };
  const nativeWrite = navigator.clipboard && typeof navigator.clipboard.writeText === "function"
    ? navigator.clipboard.writeText.bind(navigator.clipboard)
    : null;
  const writeText = async (raw) => {
    const text = decode(raw);
    if (nativeWrite) {
      try { await nativeWrite(text); return; } catch { /* fall back inside sandboxed frame */ }
    }
    fallback(text);
  };
  try {
    if (navigator.clipboard) navigator.clipboard.writeText = writeText;
    else Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  } catch { /* read-only clipboard prototype */ }
})();
(function () {
  'use strict';
  var STORAGE_PREFIX = 'damside.';
  var SEPOLIA_CHAIN_ID = '0xaa36a7';
  var SEPOLIA_PARAMS = {
    chainId: SEPOLIA_CHAIN_ID,
    chainName: 'Sepolia',
    nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://ethereum-sepolia-rpc.publicnode.com'],
    blockExplorerUrls: ['https://sepolia.etherscan.io']
  };
  var USDC_ADDRESS = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
  var state = {
    providers: [],
    provider: null,
    account: null,
    chainId: null,
    connected: false,
    listeners: {}
  };

  function emit(name, detail) {
    var list = state.listeners[name] || [];
    for (var i = 0; i < list.length; i++) list[i](detail);
    try { window.dispatchEvent(new CustomEvent('damside:' + name, { detail: detail })); } catch (e) {}
  }

  function on(name, fn) { (state.listeners[name] = state.listeners[name] || []).push(fn); }

  function storageAvailable() {
    try {
      var key = STORAGE_PREFIX + 'probe';
      window.localStorage.setItem(key, '1');
      window.localStorage.removeItem(key);
      return true;
    } catch (e) { return false; }
  }

  function storageGet(key) {
    if (!storageAvailable()) return null;
    try { return window.localStorage.getItem(STORAGE_PREFIX + key); } catch (e) { return null; }
  }

  function storageSet(key, value) {
    if (!storageAvailable()) return false;
    try { window.localStorage.setItem(STORAGE_PREFIX + key, String(value)); return true; } catch (e) { return false; }
  }

  function storageRemove(key) {
    if (!storageAvailable()) return false;
    try { window.localStorage.removeItem(STORAGE_PREFIX + key); return true; } catch (e) { return false; }
  }

  function storageJson(key, fallback) {
    var raw = storageGet(key);
    if (!raw) return fallback;
    try { return JSON.parse(raw); } catch (e) { return fallback; }
  }

  function storageSetJson(key, value) {
    try { return storageSet(key, JSON.stringify(value)); } catch (e) { return false; }
  }

  function toast(message, type) {
    var region = document.getElementById('toast-region') || document.getElementById('status-region');
    if (!region) return;
    var node = document.createElement('div');
    node.className = 'toast' + (type ? ' toast-' + type : '');
    node.textContent = message;
    region.appendChild(node);
    window.setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 4000);
  }

  function setStatus(message, type) {
    var region = document.getElementById('status-region');
    if (!region) return;
    region.textContent = message;
    region.setAttribute('data-status-type', type || 'info');
  }

  function rpcRequest(url, method, params, timeoutMs) {
    var controller = new AbortController();
    var timer = window.setTimeout(function () { controller.abort(); }, timeoutMs || 8000);
    return fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params || [] }),
      signal: controller.signal
    }).then(function (response) {
      window.clearTimeout(timer);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then(function (json) {
      if (json.error) throw new Error(json.error.message || 'RPC error');
      return json.result;
    }).catch(function (error) {
      window.clearTimeout(timer);
      throw error;
    });
  }

  function normalizeAccount(account) { return account ? String(account).toLowerCase() : null; }

  function discoverProviders() {
    state.providers = [];
    function addProvider(provider, info) {
      if (!provider || state.providers.some(function (p) { return p.provider === provider; })) return;
      state.providers.push({ provider: provider, info: info || { name: 'Injected wallet', rdns: 'injected' } });
    }
    window.addEventListener('eip6963:announceProvider', function (event) {
      if (event && event.detail) addProvider(event.detail.provider, event.detail.info);
    });
    try { window.dispatchEvent(new Event('eip6963:requestProvider')); } catch (e) {}
    if (window.ethereum) addProvider(window.ethereum, { name: 'Injected wallet', rdns: 'window.ethereum' });
    if (window.ethereum && Array.isArray(window.ethereum.providers)) {
      window.ethereum.providers.forEach(function (p) { addProvider(p, { name: 'Injected wallet', rdns: 'window.ethereum.providers' }); });
    }
    return state.providers;
  }

  function request(provider, method, params) {
    return provider.request({ method: method, params: params || [] });
  }

  function connectWallet(preferred) {
    discoverProviders();
    var chosen = preferred || (state.providers.length ? state.providers[0].provider : null);
    if (!chosen) { toast('No wallet found. Offline mode remains available.', 'error'); return Promise.reject(new Error('No wallet')); }
    state.provider = chosen;
    return request(chosen, 'eth_requestAccounts', []).then(function (accounts) {
      state.account = normalizeAccount(accounts && accounts[0]);
      state.connected = !!state.account;
      return request(chosen, 'eth_chainId', []).then(function (chainId) {
        state.chainId = chainId;
        bindProviderEvents(chosen);
        emit('wallet', { account: state.account, chainId: state.chainId, connected: state.connected });
        updateWalletUi();
        return state;
      });
    }).catch(function (error) {
      state.connected = false;
      toast(error && error.message ? error.message : 'Wallet connection failed', 'error');
      throw error;
    });
  }

  function disconnectWallet() {
    state.provider = null;
    state.account = null;
    state.chainId = null;
    state.connected = false;
    emit('wallet', { account: null, chainId: null, connected: false });
    updateWalletUi();
  }

  function bindProviderEvents(provider) {
    if (!provider || !provider.on) return;
    provider.on('accountsChanged', function (accounts) {
      state.account = normalizeAccount(accounts && accounts[0]);
      state.connected = !!state.account;
      emit('wallet', { account: state.account, chainId: state.chainId, connected: state.connected });
      updateWalletUi();
    });
    provider.on('chainChanged', function (chainId) {
      state.chainId = chainId;
      emit('wallet', { account: state.account, chainId: state.chainId, connected: state.connected });
      updateWalletUi();
    });
  }

  function switchToSepolia() {
    if (!state.provider) return Promise.reject(new Error('No wallet connected'));
    return request(state.provider, 'wallet_switchEthereumChain', [{ chainId: SEPOLIA_CHAIN_ID }]).catch(function (error) {
      if (error && (error.code === 4902 || /unrecognized/i.test(error.message || ''))) {
        return request(state.provider, 'wallet_addEthereumChain', [SEPOLIA_PARAMS]);
      }
      throw error;
    }).then(function () {
      return request(state.provider, 'eth_chainId', []).then(function (chainId) {
        state.chainId = chainId;
        emit('wallet', { account: state.account, chainId: state.chainId, connected: state.connected });
        updateWalletUi();
      });
    });
  }

  function getBalance(address, tokenAddress) {
    if (!state.provider) return Promise.reject(new Error('No wallet connected'));
    if (!tokenAddress) {
      return request(state.provider, 'eth_getBalance', [address, 'latest']).then(function (hex) {
        return BigInt(hex);
      });
    }
    var data = '0x70a08231' + address.slice(2).padStart(64, '0');
    return request(state.provider, 'eth_call', [{ to: tokenAddress, data: data }, 'latest']).then(function (hex) {
      return BigInt(hex || '0x0');
    });
  }

  function updateWalletUi() {
    var accountEl = document.getElementById('wallet-account');
    var chainEl = document.getElementById('wallet-chain');
    var ethEl = document.getElementById('wallet-eth-balance');
    var usdcEl = document.getElementById('wallet-usdc-balance');
    if (accountEl) accountEl.textContent = state.connected ? state.account : 'Not connected';
    if (chainEl) chainEl.textContent = state.chainId ? state.chainId : 'No chain';
    if (state.connected && state.account) {
      getBalance(state.account).then(function (value) {
        if (ethEl) ethEl.textContent = formatUnits(value, 18) + ' ETH';
      }).catch(function () { if (ethEl) ethEl.textContent = 'Unavailable'; });
      getBalance(state.account, USDC_ADDRESS).then(function (value) {
        if (usdcEl) usdcEl.textContent = formatUnits(value, 6) + ' USDC';
      }).catch(function () { if (usdcEl) usdcEl.textContent = 'Unavailable'; });
    } else {
      if (ethEl) ethEl.textContent = '-';
      if (usdcEl) usdcEl.textContent = '-';
    }
  }

  function formatUnits(value, decimals) {
    var negative = value < 0n;
    var abs = negative ? -value : value;
    var base = 10n ** BigInt(decimals);
    var whole = abs / base;
    var frac = abs % base;
    var fracText = frac.toString().padStart(decimals, '0').replace(/0+$/, '');
    return (negative ? '-' : '') + whole.toString() + (fracText ? '.' + fracText : '');
  }

  function parseUnits(text, decimals) {
    var trimmed = String(text || '').trim();
    if (!/^\d+(\.\d+)?$/.test(trimmed)) throw new Error('Invalid amount');
    var parts = trimmed.split('.');
    var whole = parts[0];
    var frac = parts[1] || '';
    if (frac.length > decimals) throw new Error('Too much precision');
    frac = frac.padEnd(decimals, '0');
    return BigInt(whole + frac);
  }

  function reviewTransaction(details) {
    var modal = document.getElementById('tx-review');
    if (!modal) return Promise.resolve(true);
    var body = modal.querySelector('[data-tx-body]') || modal;
    body.innerHTML = '';
    Object.keys(details || {}).forEach(function (key) {
      var row = document.createElement('div');
      row.className = 'tx-row';
      var label = document.createElement('span');
      label.textContent = key;
      var value = document.createElement('span');
      value.textContent = String(details[key]);
      row.appendChild(label);
      row.appendChild(value);
      body.appendChild(row);
    });
    var calldata = details && details.calldata ? details.calldata : '';
    var detailsEl = document.createElement('details');
    var summary = document.createElement('summary');
    summary.textContent = 'Calldata';
    var code = document.createElement('code');
    code.textContent = calldata;
    detailsEl.appendChild(summary);
    detailsEl.appendChild(code);
    body.appendChild(detailsEl);
    modal.hidden = false;
    return new Promise(function (resolve) {
      function cleanup(result) {
        modal.hidden = true;
        confirm.removeEventListener('click', onConfirm);
        cancel.removeEventListener('click', onCancel);
        resolve(result);
      }
      var confirm = modal.querySelector('[data-action="confirm-tx"]');
      var cancel = modal.querySelector('[data-action="cancel-tx"]');
      function onConfirm() { cleanup(true); }
      function onCancel() { cleanup(false); }
      if (confirm) confirm.addEventListener('click', onConfirm);
      if (cancel) cancel.addEventListener('click', onCancel);
    });
  }

  function pollReceipt(txHash, onStatus) {
    var attempts = 0;
    function check() {
      attempts += 1;
      rpcRequest('https://ethereum-sepolia-rpc.publicnode.com', 'eth_getTransactionReceipt', [txHash], 8000)
        .then(function (receipt) {
          if (!receipt) {
            if (onStatus) onStatus('pending', 'Waiting for confirmation...');
            window.setTimeout(check, 4000);
            return;
          }
          if (receipt.status === '0x1') {
            if (onStatus) onStatus('confirmed', 'Transaction confirmed in block ' + parseInt(receipt.blockNumber, 16));
          } else {
            if (onStatus) onStatus('reverted', 'Transaction reverted');
          }
        })
        .catch(function (error) {
          if (onStatus) onStatus('error', error && error.message ? error.message : 'Receipt lookup failed');
          window.setTimeout(check, 4000);
        });
    }
    check();
    return { stop: function () {} };
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(textarea);
    return ok ? Promise.resolve() : Promise.reject(new Error('Copy failed'));
  }

  function initNav() {
    var toggle = document.querySelector('[data-action="toggle-nav"]');
    var nav = document.querySelector('nav');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        nav.classList.toggle('open');
      });
    }
    document.querySelectorAll('[data-action="connect-wallet"]').forEach(function (button) {
      button.addEventListener('click', function () { connectWallet(); });
    });
    document.querySelectorAll('[data-action="disconnect-wallet"]').forEach(function (button) {
      button.addEventListener('click', function () { disconnectWallet(); });
    });
    document.querySelectorAll('[data-action="switch-sepolia"]').forEach(function (button) {
      button.addEventListener('click', function () { switchToSepolia().catch(function (e) { toast(e.message, 'error'); }); });
    });
    document.querySelectorAll('[data-action="copy"]').forEach(function (button) {
      button.addEventListener('click', function () {
        copyText(button.getAttribute('data-copy') || button.textContent || '').then(function () {
          toast('Copied', 'success');
        }).catch(function () { toast('Copy failed', 'error'); });
      });
    });
  }

  function initWallet() {
    discoverProviders();
    updateWalletUi();
  }

  var Damside = {
    initNav: initNav,
    initWallet: initWallet,
    discoverProviders: discoverProviders,
    connectWallet: connectWallet,
    disconnectWallet: disconnectWallet,
    switchToSepolia: switchToSepolia,
    getBalance: getBalance,
    rpcRequest: rpcRequest,
    toast: toast,
    setStatus: setStatus,
    on: on,
    reviewTransaction: reviewTransaction,
    pollReceipt: pollReceipt,
    copyText: copyText,
    storage: {
      available: storageAvailable,
      get: storageGet,
      set: storageSet,
      remove: storageRemove,
      json: storageJson,
      setJson: storageSetJson
    },
    formatUnits: formatUnits,
    parseUnits: parseUnits,
    state: state
  };

  window.Damside = Damside;
  if (typeof module !== 'undefined' && module.exports) module.exports = Damside;
})();
