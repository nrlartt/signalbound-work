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
  var B = window.Brimwell = window.Brimwell || {};
  var memory = new Map();
  var storage = {
    get: function (key) {
      try { return localStorage.getItem(key); } catch (e) { return memory.has(key) ? memory.get(key) : null; }
    },
    set: function (key, value) {
      try { localStorage.setItem(key, value); } catch (e) { memory.set(key, value); }
    },
    remove: function (key) {
      try { localStorage.removeItem(key); } catch (e) { memory.delete(key); }
    }
  };
  B.storage = storage;

  B.rpc = function (url, method, params, timeoutMs) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, timeoutMs || 8000);
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params || [] }),
      signal: controller.signal
    }).then(function (res) {
      clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(function (json) {
      if (json.error) throw new Error(json.error.message || 'RPC error');
      return json.result;
    }).catch(function (err) {
      clearTimeout(timer);
      throw err;
    });
  };

  var state = {
    providers: [],
    provider: null,
    account: null,
    chainId: null,
    accountHandlers: [],
    chainHandlers: []
  };

  function normalizeAddress(value) { return value ? String(value).toLowerCase() : null; }
  function shortAddress(value) { return value ? value.slice(0, 6) + '...' + value.slice(-4) : ''; }

  function announceHandler(event) {
    if (!event || !event.detail || !event.detail.provider) return;
    var info = event.detail.info || {};
    if (state.providers.some(function (item) { return item.provider === event.detail.provider; })) return;
    state.providers.push({ info: info, provider: event.detail.provider });
  }

  function discover() {
    window.addEventListener('eip6963:announceProvider', announceHandler);
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    if (window.ethereum && !state.providers.some(function (item) { return item.provider === window.ethereum; })) {
      state.providers.push({ info: { uuid: 'injected', name: 'Injected Wallet', icon: '', rdns: 'injected' }, provider: window.ethereum });
    }
  }

  function bindProvider(provider) {
    state.provider = provider;
    if (!provider || !provider.on) return;
    provider.on('accountsChanged', function (accounts) {
      state.account = accounts && accounts.length ? normalizeAddress(accounts[0]) : null;
      state.accountHandlers.forEach(function (fn) { try { fn(state.account); } catch (e) {} });
    });
    provider.on('chainChanged', function (chainId) {
      state.chainId = chainId;
      state.chainHandlers.forEach(function (fn) { try { fn(chainId); } catch (e) {} });
    });
  }

  var wallet = {
    providers: function () { return state.providers.slice(); },
    connect: function (provider) {
      var chosen = provider || (state.providers[0] ? state.providers[0].provider : null);
      if (!chosen) return Promise.reject(new Error('No wallet found'));
      bindProvider(chosen);
      return chosen.request({ method: 'eth_requestAccounts' }).then(function (accounts) {
        state.account = accounts && accounts.length ? normalizeAddress(accounts[0]) : null;
        return chosen.request({ method: 'eth_chainId' });
      }).then(function (chainId) {
        state.chainId = chainId;
        return { account: state.account, chainId: state.chainId };
      });
    },
    disconnect: function () {
      state.provider = null;
      state.account = null;
      state.chainId = null;
    },
    account: function () { return state.account; },
    chainId: function () { return state.chainId; },
    balances: function () {
      if (!state.account) return Promise.resolve({ eth: '0', usdc: '0' });
      var rpcUrl = 'https://ethereum-sepolia-rpc.publicnode.com';
      var ethPromise = B.rpc(rpcUrl, 'eth_getBalance', [state.account, 'latest']);
      var data = '0x70a08231' + state.account.slice(2).padStart(64, '0');
      var usdcPromise = B.rpc(rpcUrl, 'eth_call', [{ to: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', data: data }, 'latest']);
      return Promise.all([ethPromise, usdcPromise]).then(function (results) {
        return { eth: results[0], usdc: results[1] };
      });
    },
    onAccountsChanged: function (fn) { if (typeof fn === 'function') state.accountHandlers.push(fn); },
    onChainChanged: function (fn) { if (typeof fn === 'function') state.chainHandlers.push(fn); },
    switchChain: function (chainId) {
      if (!state.provider) return Promise.reject(new Error('No wallet'));
      return state.provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: chainId }] }).catch(function (err) {
        if (err && err.code === 4902) {
          return state.provider.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: '0xaa36a7',
              chainName: 'Sepolia',
              rpcUrls: ['https://ethereum-sepolia-rpc.publicnode.com'],
              nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 },
              blockExplorerUrls: ['https://sepolia.etherscan.io']
            }]
          });
        }
        throw err;
      });
    },
    ensureSepolia: function () {
      return this.switchChain('0xaa36a7');
    }
  };
  B.wallet = wallet;

  B.formatAddress = function (address) { return address ? shortAddress(String(address)) : ''; };
  B.formatEth = function (value) {
    try {
      var wei = BigInt(value);
      var whole = wei / 1000000000000000000n;
      var frac = wei % 1000000000000000000n;
      return whole.toString() + '.' + frac.toString().padStart(18, '0').slice(0, 6);
    } catch (e) { return String(value); }
  };
  B.formatUsdc = function (value) {
    try {
      var units = BigInt(value);
      var whole = units / 1000000n;
      var frac = units % 1000000n;
      return whole.toString() + '.' + frac.toString().padStart(6, '0');
    } catch (e) { return String(value); }
  };

  B.nav = {
    render: function (route) {
      var nav = document.getElementById('site-nav') || document.querySelector('nav[data-nav]');
      if (!nav) return;
      var pages = [
        ['index.html', 'Home'],
        ['board.html', 'Shobu'],
        ['swap.html', 'Swap'],
        ['bridge.html', 'Bridge'],
        ['notes.html', 'Notes']
      ];
      nav.innerHTML = pages.map(function (item) {
        var active = route === item[0] || (route === '/' && item[0] === 'index.html') ? ' aria-current="page"' : '';
        return '<a href="' + item[0] + '"' + active + '>' + item[1] + '</a>';
      }).join('');
    }
  };

  function bindWalletButton() {
    var button = document.getElementById('wallet-connect');
    if (!button) return;
    button.addEventListener('click', function () {
      if (state.account) {
        wallet.disconnect();
        button.textContent = 'Connect Wallet';
      } else {
        wallet.connect().then(function (result) {
          button.textContent = B.formatAddress(result.account);
        }).catch(function (err) {
          button.textContent = 'Connect Wallet';
          var status = document.querySelector('[role="status"], [aria-live="polite"]');
          if (status) status.textContent = err && err.message ? err.message : 'Wallet connection failed';
        });
      }
    });
  }

  B.ready = function () {
    discover();
    bindWalletButton();
    var route = (location.pathname.split('/').pop() || 'index.html');
    B.nav.render(route);
    return B;
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { B.ready(); });
  } else {
    B.ready();
  }
})();
