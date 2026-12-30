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
  const RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  const SEPOLIA = '0xaa36a7';
  const WETH = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  const USDC = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
  const memStore = {};
  let localStorageAvailable = false;
  try {
    const probe = '__resonant_probe__';
    localStorage.setItem(probe, probe);
    localStorage.removeItem(probe);
    localStorageAvailable = true;
  } catch (e) {
    localStorageAvailable = false;
  }

  function storageGet(key) {
    if (localStorageAvailable) {
      try { return localStorage.getItem(key); } catch (e) {}
    }
    return Object.prototype.hasOwnProperty.call(memStore, key) ? memStore[key] : null;
  }
  function storageSet(key, value) {
    if (localStorageAvailable) {
      try { localStorage.setItem(key, value); return; } catch (e) {}
    }
    memStore[key] = String(value);
  }
  function storageRemove(key) {
    if (localStorageAvailable) {
      try { localStorage.removeItem(key); } catch (e) {}
    }
    delete memStore[key];
  }

  function shortAddress(address) {
    if (!address) return '';
    return address.slice(0, 6) + '...' + address.slice(-4);
  }
  function toBigInt(value) {
    if (typeof value === 'bigint') return value;
    if (typeof value === 'number') return BigInt(Math.trunc(value));
    if (typeof value === 'string') {
      if (value.startsWith('0x') || value.startsWith('0X')) return BigInt(value);
      return BigInt(value || '0');
    }
    return 0n;
  }
  function formatUnits(value, decimals) {
    const amount = toBigInt(value);
    const scale = 10n ** BigInt(decimals);
    let whole = amount / scale;
    let fraction = amount % scale;
    let fractionText = fraction.toString().padStart(decimals, '0').replace(/0+$/, '');
    if (fractionText === '') fractionText = '0';
    return whole.toString() + (fractionText === '0' ? '' : '.' + fractionText);
  }
  function parseUnits(value, decimals) {
    const text = String(value || '').trim();
    if (!/^[0-9]+(\.[0-9]+)?$/.test(text)) throw new Error('Invalid amount');
    const parts = text.split('.');
    const whole = parts[0] || '0';
    let fraction = parts[1] || '';
    if (fraction.length > decimals) throw new Error('Too much precision');
    fraction = fraction.padEnd(decimals, '0');
    return BigInt(whole + fraction);
  }

  async function rpcRequest(method, params) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, 8000);
    try {
      const response = await fetch(RPC_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params || [] }),
        signal: controller.signal
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const json = await response.json();
      if (json.error) throw new Error(json.error.message || 'RPC error');
      return json.result;
    } catch (error) {
      const message = error && error.name === 'AbortError' ? 'RPC request timed out after 8 seconds' : (error && error.message ? error.message : 'RPC request failed');
      throw new Error(message);
    } finally {
      clearTimeout(timer);
    }
  }

  function setStatus(element, message, tone) {
    if (!element) return;
    element.textContent = message;
    element.classList.remove('ok', 'warn', 'err');
    if (tone) element.classList.add(tone);
  }

  const providers = [];
  let selectedProvider = null;
  const wallet = {
    provider: null,
    account: null,
    chainId: null,
    ethBalance: null,
    usdcBalance: null,
    status: 'disconnected',
    previewMode: false
  };

  function announceProvider(event) {
    if (!event || !event.detail || !event.detail.provider) return;
    if (providers.indexOf(event.detail.provider) === -1) providers.push(event.detail.provider);
    if (!selectedProvider) selectedProvider = event.detail.provider;
    wallet.provider = selectedProvider;
  }
  window.addEventListener('eip6963:announceProvider', announceProvider);
  try { window.dispatchEvent(new Event('eip6963:requestProvider')); } catch (e) {}
  if (!selectedProvider && window.ethereum) {
    selectedProvider = window.ethereum;
    providers.push(window.ethereum);
  }
  wallet.provider = selectedProvider;

  async function ensureSepolia() {
    if (!selectedProvider || !wallet.account) return false;
    if (wallet.chainId === SEPOLIA) return true;
    try {
      await selectedProvider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: SEPOLIA }] });
      return true;
    } catch (error) {
      if (error && (error.code === 4902 || String(error.code) === '4902')) {
        try {
          await selectedProvider.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: SEPOLIA,
              chainName: 'Sepolia',
              nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 },
              rpcUrls: [RPC_URL],
              blockExplorerUrls: ['https://sepolia.etherscan.io']
            }]
          });
          return true;
        } catch (addError) {
          return false;
        }
      }
      return false;
    }
  }

  async function readBalances() {
    if (!wallet.account || !selectedProvider) return;
    try {
      const ethHex = await rpcRequest('eth_getBalance', [wallet.account, 'latest']);
      wallet.ethBalance = toBigInt(ethHex);
    } catch (e) {
      wallet.ethBalance = null;
    }
    try {
      const data = '0x70a08231' + wallet.account.slice(2).toLowerCase().padStart(64, '0');
      const result = await rpcRequest('eth_call', [{ to: USDC, data: data }, 'latest']);
      wallet.usdcBalance = toBigInt(result);
    } catch (e) {
      wallet.usdcBalance = null;
    }
    renderWallet();
  }

  async function connectWallet() {
    if (!selectedProvider) {
      wallet.previewMode = true;
      wallet.status = 'preview';
      renderWallet();
      return;
    }
    try {
      wallet.provider = selectedProvider;
      const accounts = await selectedProvider.request({ method: 'eth_requestAccounts' });
      wallet.account = accounts && accounts[0] ? accounts[0] : null;
      wallet.chainId = await selectedProvider.request({ method: 'eth_chainId' });
      wallet.previewMode = false;
      wallet.status = wallet.account ? 'connected' : 'disconnected';
      await ensureSepolia();
      wallet.chainId = await selectedProvider.request({ method: 'eth_chainId' });
      await readBalances();
    } catch (error) {
      wallet.status = 'error';
      renderWallet();
    }
  }

  function disconnectWallet() {
    wallet.account = null;
    wallet.chainId = null;
    wallet.ethBalance = null;
    wallet.usdcBalance = null;
    wallet.status = 'disconnected';
    wallet.previewMode = false;
    renderWallet();
  }

  function bindProviderEvents() {
    if (!selectedProvider || !selectedProvider.on) return;
    selectedProvider.on('accountsChanged', function (accounts) {
      wallet.account = accounts && accounts[0] ? accounts[0] : null;
      wallet.status = wallet.account ? 'connected' : 'disconnected';
      if (wallet.account) readBalances(); else renderWallet();
    });
    selectedProvider.on('chainChanged', function (chainId) {
      wallet.chainId = chainId;
      if (wallet.account) readBalances(); else renderWallet();
    });
  }
  bindProviderEvents();

  function walletSummary() {
    if (wallet.previewMode || !selectedProvider) return 'Preview mode — no wallet connected';
    if (!wallet.account) return 'Wallet not connected';
    const chain = wallet.chainId === SEPOLIA ? 'Sepolia' : (wallet.chainId || 'Unknown chain');
    const eth = wallet.ethBalance === null ? '—' : formatUnits(wallet.ethBalance, 18) + ' ETH';
    const usdc = wallet.usdcBalance === null ? '—' : formatUnits(wallet.usdcBalance, 6) + ' USDC';
    return shortAddress(wallet.account) + ' · ' + chain + ' · ' + eth + ' · ' + usdc;
  }

  function renderNav() {
    let targets = document.querySelectorAll('[data-app-nav], #app-nav, #site-nav, nav[role="navigation"]');
    const links = [
      ['index.html', 'Workshop'],
      ['board.html', 'L-Game'],
      ['swap.html', 'Swap'],
      ['bridge.html', 'Bridge'],
      ['notes.html', 'Notes']
    ];
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'Primary');
    links.forEach(function (item) {
      const a = document.createElement('a');
      a.href = item[0];
      a.textContent = item[1];
      if (location.pathname.endsWith(item[0]) || (item[0] === 'index.html' && (location.pathname.endsWith('/') || location.pathname.endsWith('index.html')))) {
        a.setAttribute('aria-current', 'page');
      }
      nav.appendChild(a);
    });
    if (targets.length) {
      targets.forEach(function (target) { target.replaceChildren(nav.cloneNode(true)); });
    } else {
      const header = document.querySelector('header.site-header');
      if (header) header.appendChild(nav);
    }
  }

  function renderWallet() {
    const targets = document.querySelectorAll('[data-wallet], #wallet, #wallet-bar, .wallet-bar');
    const wrapper = document.createElement('div');
    wrapper.className = 'wallet-bar';
    const info = document.createElement('span');
    info.className = 'wallet-info';
    info.textContent = walletSummary();
    const status = document.createElement('span');
    status.className = 'status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.textContent = wallet.status === 'error' ? 'Wallet request failed. Retry.' : (wallet.previewMode ? 'Preview mode: sending is disabled.' : 'Wallet ready.');
    const actions = document.createElement('div');
    actions.className = 'controls';
    const connectButton = document.createElement('button');
    connectButton.type = 'button';
    connectButton.id = 'connect-wallet';
    connectButton.setAttribute('data-action', 'connect-wallet');
    connectButton.textContent = wallet.account ? 'Reconnect' : 'Connect wallet';
    const disconnectButton = document.createElement('button');
    disconnectButton.type = 'button';
    disconnectButton.id = 'disconnect-wallet';
    disconnectButton.setAttribute('data-action', 'disconnect-wallet');
    disconnectButton.textContent = 'Disconnect';
    disconnectButton.disabled = !wallet.account;
    const retryButton = document.createElement('button');
    retryButton.type = 'button';
    retryButton.id = 'retry-wallet';
    retryButton.setAttribute('data-action', 'retry-wallet');
    retryButton.textContent = 'Retry';
    actions.appendChild(connectButton);
    actions.appendChild(disconnectButton);
    actions.appendChild(retryButton);
    wrapper.appendChild(info);
    wrapper.appendChild(status);
    wrapper.appendChild(actions);
    if (targets.length) {
      targets.forEach(function (target) { target.replaceChildren(wrapper.cloneNode(true)); });
    } else {
      const main = document.querySelector('main');
      const node = wrapper.cloneNode(true);
      if (main && main.parentNode) main.parentNode.insertBefore(node, main);
      else document.body.appendChild(node);
    }
    bindWalletButtons();
  }

  function bindWalletButtons() {
    document.querySelectorAll('#connect-wallet, [data-action="connect-wallet"]').forEach(function (button) {
      button.onclick = function () { connectWallet(); };
    });
    document.querySelectorAll('#disconnect-wallet, [data-action="disconnect-wallet"]').forEach(function (button) {
      button.onclick = function () { disconnectWallet(); };
    });
    document.querySelectorAll('#retry-wallet, [data-action="retry-wallet"]').forEach(function (button) {
      button.onclick = function () { if (wallet.account) readBalances(); else connectWallet(); };
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(area);
    return ok;
  }

  const Resonant = {
    storage: { get: storageGet, set: storageSet, remove: storageRemove },
    rpc: { request: rpcRequest, url: RPC_URL, timeout: 8000 },
    formatting: { shortAddress: shortAddress, formatUnits: formatUnits, parseUnits: parseUnits, toBigInt: toBigInt },
    ui: { setStatus: setStatus, copyText: copyText },
    wallet: wallet,
    nav: { render: renderNav },
    constants: { SEPOLIA: SEPOLIA, WETH: WETH, USDC: USDC },
    ensureSepolia: ensureSepolia
  };
  wallet.ensureSepolia = ensureSepolia;
  window.Resonant = Resonant;

  function init() {
    renderNav();
    renderWallet();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
