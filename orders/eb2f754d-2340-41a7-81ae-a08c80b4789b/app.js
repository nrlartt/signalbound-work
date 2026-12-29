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
  var memory = {};
  var providers = [];
  var selectedProvider = null;
  var account = null;
  var chainId = null;
  var rpcUrl = 'https://ethereum-sepolia-rpc.publicnode.com';
  var sepoliaChainId = '0xaa36a7';
  var usdcAddress = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';

  function storageAvailable() {
    try {
      var key = '__stirrup_test__';
      window.localStorage.setItem(key, '1');
      window.localStorage.removeItem(key);
      return true;
    } catch (e) {
      return false;
    }
  }

  var hasStorage = storageAvailable();

  function storageGet(key) {
    if (hasStorage) {
      try { return window.localStorage.getItem(key); } catch (e) { return memory[key] == null ? null : memory[key]; }
    }
    return memory[key] == null ? null : memory[key];
  }

  function storageSet(key, value) {
    if (hasStorage) {
      try { window.localStorage.setItem(key, value); return true; } catch (e) { memory[key] = value; return false; }
    }
    memory[key] = value;
    return false;
  }

  function fetchRpc(url, method, params, timeoutMs) {
    timeoutMs = timeoutMs || 8000;
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, timeoutMs);
    return fetch(url || rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params || [] }),
      signal: controller.signal
    }).then(function (response) {
      clearTimeout(timer);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then(function (json) {
      if (json.error) throw new Error(json.error.message || 'RPC error');
      return json.result;
    }).catch(function (error) {
      clearTimeout(timer);
      throw error;
    });
  }

  function shortAccount(value) {
    return value ? value.slice(0, 6) + '...' + value.slice(-4) : '';
  }

  function setStatus(message, elementId) {
    var node = elementId ? document.getElementById(elementId) : document.querySelector('[role="status"], [aria-live="polite"]');
    if (node) node.textContent = message;
    return node;
  }

  function toast(message) {
    var node = document.createElement('div');
    node.className = 'toast';
    node.setAttribute('role', 'status');
    node.setAttribute('aria-live', 'polite');
    node.textContent = message;
    document.body.appendChild(node);
    setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 3200);
    return node;
  }

  function delegate(root, selector, eventName, handler) {
    root = root || document;
    root.addEventListener(eventName, function (event) {
      var target = event.target && event.target.closest ? event.target.closest(selector) : null;
      if (target) handler(event, target);
    });
  }

  function renderNav(activePath) {
    activePath = activePath || (location.pathname.split('/').pop() || 'index.html');
    document.querySelectorAll('nav a').forEach(function (link) {
      var href = link.getAttribute('href');
      if (href === activePath) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function updateWalletUi() {
    var connect = document.getElementById('wallet-connect');
    var disconnect = document.getElementById('wallet-disconnect');
    var accountNode = document.getElementById('wallet-account');
    var networkNode = document.getElementById('wallet-network');
    var balanceNode = document.getElementById('wallet-balance');
    var notice = document.getElementById('wallet-notice');
    if (connect) connect.hidden = !!account;
    if (disconnect) disconnect.hidden = !account;
    if (accountNode) accountNode.textContent = account ? shortAccount(account) : '';
    if (networkNode) networkNode.textContent = chainId ? 'Chain ' + chainId : '';
    if (notice) notice.textContent = selectedProvider ? '' : 'Read-only preview: no wallet detected. Game and public data remain available; transaction buttons are disabled.';
    if (!account || !balanceNode) return;
    fetchRpc(rpcUrl, 'eth_getBalance', [account, 'latest']).then(function (result) {
      var wei = BigInt(result);
      balanceNode.textContent = (Number(wei) / 1e18).toFixed(4) + ' Sepolia ETH';
    }).catch(function () {
      balanceNode.textContent = 'Balance unavailable';
    });
  }

  function getProvider() {
    if (selectedProvider) return selectedProvider;
    if (window.ethereum) return window.ethereum;
    return null;
  }

  function handleAccounts(accounts) {
    account = Array.isArray(accounts) && accounts.length ? accounts[0] : null;
    updateWalletUi();
  }

  function handleChain(id) {
    chainId = id;
    updateWalletUi();
  }

  function attachProvider(provider) {
    selectedProvider = provider;
    if (!provider) return;
    if (provider.on) {
      provider.on('accountsChanged', handleAccounts);
      provider.on('chainChanged', handleChain);
    }
    provider.request({ method: 'eth_accounts' }).then(handleAccounts).catch(function () {});
    provider.request({ method: 'eth_chainId' }).then(handleChain).catch(function () {});
  }

  window.addEventListener('eip6963:announceProvider', function (event) {
    if (event.detail && event.detail.provider) providers.push(event.detail.provider);
    if (!selectedProvider && providers.length) attachProvider(providers[0]);
  });
  if (window.ethereum) {
    setTimeout(function () {
      if (!selectedProvider) attachProvider(window.ethereum);
    }, 300);
  } else {
    setTimeout(function () { updateWalletUi(); }, 300);
  }
  window.dispatchEvent(new Event('eip6963:requestProvider'));

  function connectWallet() {
    var provider = getProvider();
    if (!provider) {
      toast('No wallet detected. Read-only preview mode is active.');
      updateWalletUi();
      return Promise.resolve(null);
    }
    return provider.request({ method: 'eth_requestAccounts' }).then(function (accounts) {
      attachProvider(provider);
      handleAccounts(accounts);
      return account;
    }).catch(function (error) {
      toast(error && error.message ? error.message : 'Wallet connection failed.');
      throw error;
    });
  }

  function disconnectWallet() {
    account = null;
    chainId = null;
    selectedProvider = null;
    updateWalletUi();
    toast('Wallet disconnected.');
  }

  function switchToSepolia() {
    var provider = getProvider();
    if (!provider) return Promise.reject(new Error('No wallet available'));
    return provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: sepoliaChainId }] }).catch(function (error) {
      if (error && error.code === 4902) {
        return provider.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: sepoliaChainId,
            chainName: 'Sepolia',
            nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 },
            rpcUrls: [rpcUrl],
            blockExplorerUrls: ['https://sepolia.etherscan.io']
          }]
        });
      }
      throw error;
    }).then(function () {
      return provider.request({ method: 'eth_chainId' }).then(handleChain);
    });
  }

  function getAccount() { return account; }
  function getChainId() { return chainId; }
  function getProviderForReads() { return selectedProvider || window.ethereum || null; }

  function disableTransactionButtons(disabled) {
    document.querySelectorAll('button[data-requires-wallet], .tx-button').forEach(function (button) {
      button.disabled = !!disabled || !account;
    });
  }

  function init() {
    renderNav();
    var connect = document.getElementById('wallet-connect');
    var disconnect = document.getElementById('wallet-disconnect');
    if (connect) connect.addEventListener('click', connectWallet);
    if (disconnect) disconnect.addEventListener('click', disconnectWallet);
    updateWalletUi();
    disableTransactionButtons(!account);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.Stirrup = {
    storage: { get: storageGet, set: storageSet, available: hasStorage },
    storageGet: storageGet,
    storageSet: storageSet,
    fetchRpc: fetchRpc,
    rpcUrl: rpcUrl,
    connectWallet: connectWallet,
    disconnectWallet: disconnectWallet,
    switchToSepolia: switchToSepolia,
    getAccount: getAccount,
    getChainId: getChainId,
    getProvider: getProviderForReads,
    updateWalletUi: updateWalletUi,
    disableTransactionButtons: disableTransactionButtons,
    renderNav: renderNav,
    setStatus: setStatus,
    toast: toast,
    delegate: delegate,
    shortAccount: shortAccount
  };
})();
