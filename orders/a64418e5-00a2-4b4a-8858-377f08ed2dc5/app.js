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

  var RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  var SEPOLIA_CHAIN_ID = '0xaa36a7';
  var MODE_TESTNET_CHAIN_ID = '0x397';
  var STORAGE_PREFIX = 'barwood.';

  function safeStorage() {
    try {
      var key = STORAGE_PREFIX + 'probe';
      window.localStorage.setItem(key, '1');
      window.localStorage.removeItem(key);
      return window.localStorage;
    } catch (error) {
      return null;
    }
  }

  var storage = safeStorage();

  function storageGet(key) {
    if (!storage) return null;
    try { return storage.getItem(key); } catch (error) { return null; }
  }

  function storageSet(key, value) {
    if (!storage) return false;
    try { storage.setItem(key, value); return true; } catch (error) { return false; }
  }

  function storageRemove(key) {
    if (!storage) return false;
    try { storage.removeItem(key); return true; } catch (error) { return false; }
  }

  function rpcCall(method, params, retries) {
    retries = typeof retries === 'number' ? retries : 2;
    function attempt(left) {
      var controller = new AbortController();
      var timer = window.setTimeout(function () { controller.abort(); }, 8000);
      return fetch(RPC_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params || [] }),
        signal: controller.signal
      }).then(function (response) {
        window.clearTimeout(timer);
        if (!response.ok) throw new Error('RPC HTTP ' + response.status);
        return response.json();
      }).then(function (json) {
        if (json.error) throw new Error(json.error.message || 'RPC error');
        return json.result;
      }).catch(function (error) {
        window.clearTimeout(timer);
        if (left > 0) return attempt(left - 1);
        throw new Error('Sepolia RPC unavailable: ' + (error && error.message ? error.message : 'request failed'));
      });
    }
    return attempt(retries);
  }

  function toHexQuantity(value) {
    return '0x' + BigInt(value).toString(16);
  }

  function formatEth(wei) {
    var value = BigInt(wei);
    var whole = value / 1000000000000000000n;
    var fraction = value % 1000000000000000000n;
    var padded = fraction.toString().padStart(18, '0').slice(0, 6);
    return whole.toString() + '.' + padded + ' ETH';
  }

  var providers = [];
  var selectedProvider = null;
  var wallet = {
    provider: null,
    account: null,
    chainId: null,
    connected: false,
    preview: true
  };

  function normalizeAccount(account) {
    return account ? String(account).toLowerCase() : null;
  }

  function chainName(chainId) {
    if (chainId === SEPOLIA_CHAIN_ID) return 'Sepolia';
    if (chainId === MODE_TESTNET_CHAIN_ID) return 'Mode Testnet';
    return chainId || 'Unknown';
  }

  function emitWalletChange() {
    window.dispatchEvent(new CustomEvent('barwood:wallet', { detail: wallet }));
    updateWalletUi();
  }

  function updateWalletUi() {
    var accountNode = document.getElementById('wallet-account');
    var chainNode = document.getElementById('wallet-chain');
    var ethNode = document.getElementById('wallet-eth');
    var button = document.getElementById('connect-btn');
    if (accountNode) accountNode.textContent = wallet.account ? wallet.account : 'Not connected';
    if (chainNode) chainNode.textContent = wallet.connected ? chainName(wallet.chainId) : 'Preview';
    if (button) button.textContent = wallet.connected ? 'Disconnect' : 'Connect wallet';
    if (ethNode && wallet.account) {
      rpcCall('eth_getBalance', [wallet.account, 'latest']).then(function (balance) {
        ethNode.textContent = formatEth(balance);
      }).catch(function (error) {
        ethNode.textContent = 'Balance unavailable';
      });
    } else if (ethNode) {
      ethNode.textContent = 'Preview only';
    }
  }

  function attachProviderListeners(provider) {
    if (!provider || !provider.on) return;
    provider.on('accountsChanged', function (accounts) {
      wallet.account = accounts && accounts.length ? normalizeAccount(accounts[0]) : null;
      wallet.connected = Boolean(wallet.account);
      wallet.preview = !wallet.connected;
      emitWalletChange();
    });
    provider.on('chainChanged', function (chainId) {
      wallet.chainId = chainId;
      emitWalletChange();
    });
  }

  function discoverProviders() {
    window.addEventListener('eip6963:announceProvider', function (event) {
      if (event.detail && event.detail.provider) providers.push(event.detail);
    });
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    window.setTimeout(function () {
      if (!providers.length && window.ethereum) {
        providers.push({ info: { name: 'Injected wallet' }, provider: window.ethereum });
      }
    }, 100);
  }

  function connectWallet() {
    if (wallet.connected) {
      wallet.provider = null;
      wallet.account = null;
      wallet.chainId = null;
      wallet.connected = false;
      wallet.preview = true;
      selectedProvider = null;
      emitWalletChange();
      return Promise.resolve(wallet);
    }
    var providerDetail = providers[0];
    if (!providerDetail) {
      wallet.preview = true;
      emitWalletChange();
      return Promise.reject(new Error('No wallet found; preview mode remains available.'));
    }
    selectedProvider = providerDetail.provider;
    wallet.provider = selectedProvider;
    attachProviderListeners(selectedProvider);
    return selectedProvider.request({ method: 'eth_requestAccounts' }).then(function (accounts) {
      wallet.account = accounts && accounts.length ? normalizeAccount(accounts[0]) : null;
      return selectedProvider.request({ method: 'eth_chainId' });
    }).then(function (chainId) {
      wallet.chainId = chainId;
      wallet.connected = Boolean(wallet.account);
      wallet.preview = !wallet.connected;
      emitWalletChange();
      return wallet;
    }).catch(function (error) {
      wallet.provider = null;
      selectedProvider = null;
      wallet.connected = false;
      wallet.preview = true;
      emitWalletChange();
      throw error;
    });
  }

  function switchToSepolia() {
    if (!wallet.provider) return Promise.reject(new Error('No wallet connected.'));
    return wallet.provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: SEPOLIA_CHAIN_ID }]
    }).catch(function (error) {
      if (error && error.code === 4902) {
        return wallet.provider.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: SEPOLIA_CHAIN_ID,
            chainName: 'Sepolia',
            rpcUrls: [RPC_URL],
            nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 }
          }]
        });
      }
      throw error;
    }).then(function () {
      return wallet.provider.request({ method: 'eth_chainId' });
    }).then(function (chainId) {
      wallet.chainId = chainId;
      emitWalletChange();
      return wallet;
    });
  }

  function addModeTestnet() {
    if (!wallet.provider) return Promise.reject(new Error('No wallet connected.'));
    return wallet.provider.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: MODE_TESTNET_CHAIN_ID,
        chainName: 'Mode Testnet',
        rpcUrls: ['https://sepolia.mode.network'],
        nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 }
      }]
    });
  }

  function delegate(root, selector, eventName, handler) {
    root = root || document;
    root.addEventListener(eventName || 'click', function (event) {
      var target = event.target && event.target.closest ? event.target.closest(selector) : null;
      if (target) handler(event, target);
    });
  }

  function setStatus(message) {
    var node = document.getElementById('status');
    if (node) node.textContent = message;
  }

  function bindConnectButton() {
    var button = document.getElementById('connect-btn');
    if (!button) return;
    button.addEventListener('click', function () {
      if (wallet.connected) {
        wallet.provider = null;
        wallet.account = null;
        wallet.chainId = null;
        wallet.connected = false;
        wallet.preview = true;
        selectedProvider = null;
        emitWalletChange();
        setStatus('Disconnected. Preview mode is active.');
      } else {
        connectWallet().then(function () {
          setStatus('Wallet connected on ' + chainName(wallet.chainId) + '.');
        }).catch(function (error) {
          setStatus(error.message);
        });
      }
    });
  }

  discoverProviders();
  bindConnectButton();
  window.setTimeout(updateWalletUi, 150);

  window.Barwood = {
    storage: storage,
    storageGet: storageGet,
    storageSet: storageSet,
    storageRemove: storageRemove,
    rpcCall: rpcCall,
    toHexQuantity: toHexQuantity,
    formatEth: formatEth,
    wallet: wallet,
    providers: providers,
    connectWallet: connectWallet,
    switchToSepolia: switchToSepolia,
    addModeTestnet: addModeTestnet,
    delegate: delegate,
    setStatus: setStatus,
    SEPOLIA_CHAIN_ID: SEPOLIA_CHAIN_ID,
    MODE_TESTNET_CHAIN_ID: MODE_TESTNET_CHAIN_ID,
    RPC_URL: RPC_URL
  };
})();
