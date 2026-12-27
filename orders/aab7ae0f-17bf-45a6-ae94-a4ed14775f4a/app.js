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
  const SEPOLIA_CHAIN_ID = '0xaa36a7';
  const SEPOLIA_RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
  const SHAPE_SEPOLIA_CHAIN_ID = '0x2b03';
  const providers = [];
  const state = { provider: null, account: null, chainId: null };

  function padWord(value) {
    const hex = BigInt(value).toString(16);
    return hex.padStart(64, '0');
  }

  function formatWei(value) {
    const wei = BigInt(value);
    let whole = wei / 1000000000000000000n;
    let frac = (wei % 1000000000000000000n).toString().padStart(18, '0').replace(/0+$/, '');
    return frac ? whole + '.' + frac : whole.toString();
  }

  function formatUsdc(value) {
    const units = BigInt(value);
    const whole = units / 1000000n;
    const frac = (units % 1000000n).toString().padStart(6, '0').replace(/0+$/, '');
    return frac ? whole + '.' + frac : whole.toString();
  }

  function shortenAddress(address) {
    if (!address) return '';
    return address.slice(0, 6) + '...' + address.slice(-4);
  }

  async function postRpc(url, method, params, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, timeoutMs || 8000);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params || [] }),
        signal: controller.signal
      });
      const json = await response.json();
      if (json.error) throw new Error(json.error.message || 'RPC error');
      return json.result;
    } finally {
      clearTimeout(timer);
    }
  }

  async function getSepoliaBalance(address) {
    return postRpc(SEPOLIA_RPC, 'eth_getBalance', [address, 'latest'], 8000);
  }

  function waitForReceipt(txHash, intervalMs, callback) {
    let stopped = false;
    function check() {
      if (stopped) return;
      postRpc(SEPOLIA_RPC, 'eth_getTransactionReceipt', [txHash], 8000)
        .then(function (receipt) {
          if (receipt) callback(null, receipt);
          else setTimeout(check, intervalMs || 4000);
        })
        .catch(function (error) {
          callback(error, null);
        });
    }
    check();
    return function stop() { stopped = true; };
  }

  async function requestAccounts(provider) {
    return provider.request({ method: 'eth_requestAccounts' });
  }

  async function readChain(provider) {
    return provider.request({ method: 'eth_chainId' });
  }

  function chainName(chainId) {
    if (chainId === SEPOLIA_CHAIN_ID) return 'Sepolia';
    if (chainId === SHAPE_SEPOLIA_CHAIN_ID) return 'Shape Sepolia';
    return 'Chain ' + chainId;
  }

  async function connectWallet() {
    let provider = providers.length ? providers[providers.length - 1] : null;
    if (!provider && window.ethereum) provider = window.ethereum;
    if (!provider) {
      const message = 'No wallet found. Install a browser wallet to continue.';
      updateWalletPanel({ error: message });
      return { ok: false, error: message };
    }
    try {
      const accounts = await requestAccounts(provider);
      state.provider = provider;
      state.account = accounts && accounts[0] ? accounts[0] : null;
      state.chainId = await readChain(provider);
      await refreshWalletPanel();
      return { ok: true, account: state.account, chainId: state.chainId };
    } catch (error) {
      updateWalletPanel({ error: error && error.message ? error.message : 'Wallet connection failed.' });
      return { ok: false, error: error && error.message ? error.message : 'Wallet connection failed.' };
    }
  }

  async function refreshWalletPanel() {
    let accountEl = document.querySelector('[data-testid="account"]') || document.getElementById('account');
    let chainEl = document.getElementById('chain-name');
    let balanceEl = document.getElementById('sepolia-balance');
    let switchBtn = document.getElementById('switch-sepolia');
    let status = document.querySelector('[role="status"]') || document.getElementById('wallet-status');
    if (accountEl) accountEl.textContent = state.account ? shortenAddress(state.account) : '';
    if (chainEl) chainEl.textContent = state.chainId ? chainName(state.chainId) : '';
    if (switchBtn) switchBtn.hidden = !state.account || state.chainId === SEPOLIA_CHAIN_ID;
    if (balanceEl && state.account) {
      try {
        const balance = await getSepoliaBalance(state.account);
        balanceEl.textContent = formatWei(balance) + ' ETH';
        if (status && !status.textContent) status.textContent = 'Wallet connected.';
      } catch (error) {
        balanceEl.textContent = 'Could not reach the Sepolia RPC.';
        if (status) status.textContent = 'Could not reach the Sepolia RPC.';
      }
    }
  }

  function updateWalletPanel(info) {
    let status = document.querySelector('[role="status"]') || document.getElementById('wallet-status');
    if (status && info && info.error) status.textContent = info.error;
  }

  async function switchToSepolia() {
    if (!state.provider) return;
    try {
      await state.provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: SEPOLIA_CHAIN_ID }] });
    } catch (error) {
      if (error && error.code === 4902) {
        await state.provider.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: SEPOLIA_CHAIN_ID,
            chainName: 'Sepolia',
            rpcUrls: [SEPOLIA_RPC],
            nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 }
          }]
        });
      } else {
        updateWalletPanel({ error: error && error.message ? error.message : 'Could not switch to Sepolia.' });
        return;
      }
    }
    try {
      state.chainId = await readChain(state.provider);
    } catch (e) {}
    await refreshWalletPanel();
  }

  function disconnectWallet() {
    state.provider = null;
    state.account = null;
    state.chainId = null;
    const accountEl = document.querySelector('[data-testid="account"]') || document.getElementById('account');
    const chainEl = document.getElementById('chain-name');
    const balanceEl = document.getElementById('sepolia-balance');
    let switchBtn = document.getElementById('switch-sepolia');
    let status = document.querySelector('[role="status"]') || document.getElementById('wallet-status');
    if (accountEl) accountEl.textContent = '';
    if (chainEl) chainEl.textContent = '';
    if (balanceEl) balanceEl.textContent = '';
    if (switchBtn) switchBtn.hidden = true;
    if (status) status.textContent = 'Wallet disconnected.';
  }

  function loadIndexData() {
    const resultEl = document.getElementById('entrapment-result');
    const budgetEl = document.getElementById('saved-quote-budget');
    if (resultEl) {
      try {
        const saved = JSON.parse(localStorage.getItem('wingcase.entrapment') || 'null');
        if (saved && (saved.winner === 0 || saved.winner === 1)) {
          resultEl.textContent = saved.winner === 0 ? 'Last winner: Orange' : 'Last winner: Green';
        } else {
          resultEl.textContent = 'No saved result yet.';
        }
      } catch (e) {
        resultEl.textContent = 'No saved result yet.';
      }
    }
    if (budgetEl) {
      try {
        const value = Number(localStorage.getItem('wingcase.quotebudget'));
        budgetEl.textContent = [2, 3, 5].indexOf(value) >= 0 ? String(value) : '3';
      } catch (e) {
        budgetEl.textContent = '3';
      }
    }
  }

  function bindWalletPanel() {
    const connectBtn = document.querySelector('[data-testid="connect-btn"]') || document.getElementById('connect-wallet');
    if (connectBtn) connectBtn.addEventListener('click', function () { connectWallet(); });
    const switchBtn = document.getElementById('switch-sepolia');
    if (switchBtn) switchBtn.addEventListener('click', function () { switchToSepolia(); });
    const disconnectBtn = document.getElementById('disconnect');
    if (disconnectBtn) disconnectBtn.addEventListener('click', function () { disconnectWallet(); });
    const retryBtn = document.getElementById('rpc-retry');
    if (retryBtn) retryBtn.addEventListener('click', function () {
      if (state.account) { refreshWalletPanel(); }
      else { readSepoliaWithoutWallet(); }
    });
  }

  function readSepoliaWithoutWallet() {
    if (window.ethereum || providers.length > 0) return;
    let status = document.querySelector('[role="status"]') || document.getElementById('wallet-status');
    postRpc(SEPOLIA_RPC, 'eth_chainId', [], 8000)
      .then(function () {
        if (status && !state.account) status.textContent = 'Sepolia RPC reachable. Connect a wallet to continue.';
      })
      .catch(function () {
        if (status) status.textContent = 'Could not reach the Sepolia RPC.';
      });
  }

  if (window.addEventListener) {
    window.addEventListener('eip6963:announceProvider', function (event) {
      if (event && event.detail && event.detail.provider) providers.push(event.detail.provider);
    });
    window.dispatchEvent(new Event('eip6963:requestProvider'));
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindWalletPanel();
    loadIndexData();
    if (!window.ethereum && providers.length === 0) {
      const status = document.querySelector('[role="status"]') || document.getElementById('wallet-status');
      if (status) status.textContent = 'No wallet found. Install a browser wallet to continue.';
    }
    readSepoliaWithoutWallet();
    if (window.ethereum) {
      window.ethereum.on && window.ethereum.on('accountsChanged', function (accounts) {
        state.account = accounts && accounts[0] ? accounts[0] : null;
        refreshWalletPanel();
      });
      window.ethereum.on && window.ethereum.on('chainChanged', function (chainId) {
        state.chainId = chainId;
        refreshWalletPanel();
      });
    }
  });

  window.WingcaseKit = {
    connectWallet: connectWallet,
    getSepoliaBalance: getSepoliaBalance,
    postRpc: postRpc,
    formatWei: formatWei,
    formatUsdc: formatUsdc,
    padWord: padWord,
    waitForReceipt: waitForReceipt,
    shortenAddress: shortenAddress,
    switchToSepolia: switchToSepolia,
    disconnectWallet: disconnectWallet,
    state: state
  };
})();
