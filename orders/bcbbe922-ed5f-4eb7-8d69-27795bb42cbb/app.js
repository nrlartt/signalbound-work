(function () {
  'use strict';

  const SEPOLIA_CHAIN_ID = '0xaa36a7';
  const RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  const WETH = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  const USDC = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
  const STORAGE_PREFIX = 'iridescence.';

  const state = {
    provider: null,
    account: null,
    chainId: null,
    wallets: [],
    listenersBound: false
  };

  function safeStorage() {
    try {
      const key = STORAGE_PREFIX + 'probe';
      window.localStorage.setItem(key, '1');
      window.localStorage.removeItem(key);
      return window.localStorage;
    } catch (error) {
      return null;
    }
  }

  const storage = safeStorage();

  function store(key, value) {
    if (!storage) return false;
    try {
      storage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function load(key, fallback) {
    if (!storage) return fallback;
    try {
      const raw = storage.getItem(STORAGE_PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function remove(key) {
    if (!storage) return false;
    try {
      storage.removeItem(STORAGE_PREFIX + key);
      return true;
    } catch (error) {
      return false;
    }
  }

  function shortAddress(address) {
    if (!address) return '';
    return address.slice(0, 6) + '...' + address.slice(-4);
  }

  function setStatus(message, isError) {
    const nodes = document.querySelectorAll('[role="status"], [aria-live="polite"]');
    nodes.forEach(function (node) {
      node.textContent = message;
      node.classList.toggle('error', Boolean(isError));
    });
  }

  function rpcCall(method, params, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, timeoutMs || 8000);
    return fetch(RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method: method, params: params || [] }),
      signal: controller.signal
    }).then(function (response) {
      clearTimeout(timer);
      if (!response.ok) throw new Error('RPC request failed with status ' + response.status);
      return response.json();
    }).then(function (json) {
      if (json.error) throw new Error(json.error.message || 'RPC error');
      return json.result;
    }).catch(function (error) {
      clearTimeout(timer);
      throw error;
    });
  }

  function toHexQuantity(value) {
    return '0x' + BigInt(value).toString(16);
  }

  function fromHexQuantity(value) {
    return BigInt(value || '0x0');
  }

  function formatUnits(value, decimals) {
    const amount = BigInt(value);
    const base = 10n ** BigInt(decimals);
    const whole = amount / base;
    const fraction = amount % base;
    const fractionText = fraction.toString().padStart(decimals, '0').replace(/0+$/, '');
    return fractionText ? whole + '.' + fractionText : whole.toString();
  }

  function getBalance(address, token) {
    if (token === 'ETH') {
      return rpcCall('eth_getBalance', [address, 'latest']).then(function (result) {
        return fromHexQuantity(result);
      });
    }
    const data = '0x70a08231' + address.slice(2).toLowerCase().padStart(64, '0');
    return rpcCall('eth_call', [{ to: token, data: data }, 'latest']).then(function (result) {
      return fromHexQuantity(result);
    });
  }

  function updateBalances() {
    if (!state.account) return Promise.resolve();
    return Promise.all([
      getBalance(state.account, null).catch(function () { return null; }),
      getBalance(state.account, WETH).catch(function () { return null; }),
      getBalance(state.account, USDC).catch(function () { return null; })
    ]).then(function (values) {
      const eth = values[0];
      const weth = values[1];
      const usdc = values[2];
      const node = document.getElementById('wallet-balances');
      if (node) {
        node.textContent = 'ETH ' + (eth === null ? 'unavailable' : formatUnits(eth, 18)) +
          ' | WETH ' + (weth === null ? 'unavailable' : formatUnits(weth, 18)) +
          ' | USDC ' + (usdc === null ? 'unavailable' : formatUnits(usdc, 6));
      }
      return values;
    });
  }

  function renderWallet() {
    const accountNode = document.getElementById('wallet-account');
    const networkNode = document.getElementById('wallet-network');
    let connectButton = document.getElementById('wallet-connect');
    let disconnectButton = document.getElementById('wallet-disconnect');
    if (accountNode) accountNode.textContent = state.account ? shortAddress(state.account) : 'Not connected';
    if (networkNode) networkNode.textContent = state.chainId ? 'Chain ' + state.chainId : 'No network';
    if (connectButton) connectButton.disabled = Boolean(state.account);
    if (disconnectButton) disconnectButton.disabled = !state.account;
    if (state.account) updateBalances();
  }

  function ensureSepolia() {
    if (!state.provider) return Promise.reject(new Error('No wallet provider'));
    if (state.chainId === SEPOLIA_CHAIN_ID) return Promise.resolve();
    return state.provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: SEPOLIA_CHAIN_ID }] })
      .catch(function (error) {
        if (error && (error.code === 4902 || error.code === -32603)) {
          return state.provider.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: SEPOLIA_CHAIN_ID,
              chainName: 'Sepolia',
              nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 },
              rpcUrls: [RPC_URL],
              blockExplorerUrls: ['https://sepolia.etherscan.io']
            }]
          });
        }
        throw error;
      })
      .then(function () {
        return state.provider.request({ method: 'eth_chainId' });
      })
      .then(function (chainId) {
        state.chainId = chainId;
        renderWallet();
      });
  }

  function connectWallet() {
    const provider = state.provider || window.ethereum;
    if (!provider) {
      setStatus('No EIP-1193 wallet detected. Visitors can still use preview features.', true);
      return Promise.resolve();
    }
    state.provider = provider;
    return provider.request({ method: 'eth_requestAccounts' })
      .then(function (accounts) {
        state.account = accounts && accounts[0] ? accounts[0].toLowerCase() : null;
        return provider.request({ method: 'eth_chainId' });
      })
      .then(function (chainId) {
        state.chainId = chainId;
        renderWallet();
        setStatus(state.account ? 'Wallet connected.' : 'No account selected.', false);
      })
      .catch(function (error) {
        setStatus(error && error.message ? error.message : 'Wallet connection failed.', true);
      });
  }

  function disconnectWallet() {
    state.account = null;
    state.chainId = null;
    remove('wallet.account');
    remove('wallet.chain');
    renderWallet();
    setStatus('Wallet disconnected locally.', false);
  }

  function bindProvider(provider) {
    if (!provider || state.listenersBound) return;
    state.listenersBound = true;
    if (provider.on) {
      provider.on('accountsChanged', function (accounts) {
        state.account = accounts && accounts[0] ? accounts[0].toLowerCase() : null;
        renderWallet();
      });
      provider.on('chainChanged', function (chainId) {
        state.chainId = chainId;
        renderWallet();
      });
    }
  }

  function detectWallets() {
    state.wallets = [];
    window.addEventListener('eip6963:announceProvider', function (event) {
      if (event.detail && event.detail.provider) {
        state.wallets.push(event.detail);
        if (!state.provider) {
          state.provider = event.detail.provider;
          bindProvider(state.provider);
        }
      }
    });
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    setTimeout(function () {
      if (!state.provider && window.ethereum) {
        state.provider = window.ethereum;
        bindProvider(state.provider);
      }
      renderWallet();
    }, 300);
  }

  function buildHeader() {
    if (document.querySelector('.site-header')) return;
    const header = document.createElement('header');
    header.className = 'site-header';
    header.innerHTML =
      '<div class="header-inner">' +
      '<a class="brand" href="index.html"><span class="brand-mark" aria-hidden="true"></span><span>Iridescence Tak Dragonfly Conservatory</span></a>' +
      '<nav aria-label="Primary">' +
      '<a href="index.html">Home</a>' +
      '<a href="board.html">Tak board</a>' +
      '<a href="swap.html">Swap</a>' +
      '<a href="bridge.html">Bridge</a>' +
      '<a href="notes.html">Notes</a>' +
      '</nav>' +
      '<div class="wallet-control">' +
      '<span id="wallet-account">Not connected</span>' +
      '<span id="wallet-network">No network</span>' +
      '<span id="wallet-balances">Balances unavailable</span>' +
      '<button id="wallet-connect" type="button">Connect wallet</button>' +
      '<button id="wallet-disconnect" type="button" class="secondary">Disconnect</button>' +
      '</div>' +
      '</div>';
    const skip = document.querySelector('.skip-link');
    if (skip && skip.parentNode) skip.parentNode.insertBefore(header, skip.nextSibling);
    else document.body.insertBefore(header, document.body.firstChild);

    const connectButton = document.getElementById('wallet-connect');
    const disconnectButton = document.getElementById('wallet-disconnect');
    if (connectButton) connectButton.addEventListener('click', connectWallet);
    if (disconnectButton) disconnectButton.addEventListener('click', disconnectWallet);
  }

  function markCurrentPage() {
    const path = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('nav a').forEach(function (link) {
      let href = (link.getAttribute('href') || '').toLowerCase();
      if (href === path) link.setAttribute('aria-current', 'page');
    });
  }

  function bindNavButtons() {
    document.querySelectorAll('[data-nav]').forEach(function (button) {
      button.addEventListener('click', function () {
        const href = button.getAttribute('data-nav');
        if (href) window.location.href = href;
      });
    });
  }

  function renderHomeRecord() {
    const recordNode = document.getElementById('current-record');
    if (!recordNode) return;
    const scoreboard = load('tak.scoreboard', { W: 0, B: 0, D: 0 });
    recordNode.textContent = 'White ' + (scoreboard.W || 0) + ', Black ' + (scoreboard.B || 0) + ', Draws ' + (scoreboard.D || 0);
  }

  function init() {
    buildHeader();
    markCurrentPage();
    bindNavButtons();
    detectWallets();
    renderHomeRecord();
    const savedAccount = load('wallet.account', null);
    if (savedAccount) {
      state.account = savedAccount;
      renderWallet();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.Iridescence = {
    SEPOLIA_CHAIN_ID: SEPOLIA_CHAIN_ID,
    RPC_URL: RPC_URL,
    WETH: WETH,
    USDC: USDC,
    storage: { store: store, load: load, remove: remove, available: Boolean(storage) },
    rpc: { call: rpcCall, getBalance: getBalance, formatUnits: formatUnits, toHexQuantity: toHexQuantity, fromHexQuantity: fromHexQuantity },
    wallet: {
      state: state,
      connect: connectWallet,
      disconnect: disconnectWallet,
      ensureSepolia: ensureSepolia,
      updateBalances: updateBalances,
      render: renderWallet
    },
    ui: { setStatus: setStatus, shortAddress: shortAddress },
    ensureSepolia: ensureSepolia
  };
})();
