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
  var Burin = window.Burin || {};
  var memory = {};
  var listeners = [];
  var walletState = { provider: null, account: null, chainId: null, ethBalance: null, usdcBalance: null, connected: false, loading: false };
  var providers = [];
  var selectedProvider = null;
  var rpcEndpoints = {
    sepolia: 'https://ethereum-sepolia-rpc.publicnode.com',
    doma: 'https://rpc-testnet.doma.xyz'
  };

  function cloneState() { return JSON.parse(JSON.stringify(walletState)); }
  function notifyWallet() { var s = cloneState(); listeners.forEach(function (fn) { try { fn(s); } catch (e) {} }); }

  function storageAvailable() {
    try { var k = '__burin_test__'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch (e) { return false; }
  }
  var hasStorage = storageAvailable();

  Burin.store = {
    get: function (key, fallback) {
      try {
        if (hasStorage) {
          var raw = localStorage.getItem(key);
          if (raw === null) return fallback;
          try { return JSON.parse(raw); } catch (e) { return raw; }
        }
      } catch (e) {}
      return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : fallback;
    },
    set: function (key, value) {
      try {
        if (hasStorage) { localStorage.setItem(key, JSON.stringify(value)); return true; }
      } catch (e) {}
      memory[key] = value;
      return true;
    },
    remove: function (key) {
      try { if (hasStorage) localStorage.removeItem(key); } catch (e) {}
      delete memory[key];
    }
  };

  Burin.config = {
    sepolia: { chainId: '0xaa36a7', chainIdDecimal: 11155111, name: 'Sepolia', rpc: rpcEndpoints.sepolia },
    doma: { chainId: '0x17cc4', chainIdDecimal: 97476, name: 'Doma Testnet', rpc: rpcEndpoints.doma },
    weth: { address: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14', decimals: 18 },
    usdc: { address: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', decimals: 6 },
    quoterV2: '0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3',
    swapRouter02: '0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E',
    l1StandardBridge: '0x136d377D3F820F8D6e3d5Cb16f51e7E5037BD876'
  };

  Burin.nav = {
    render: function (page) {
      var nav = document.getElementById('site-nav');
      if (!nav) return;
      var links = [
        ['index.html', 'Home'],
        ['board.html', 'Board'],
        ['swap.html', 'Swap'],
        ['bridge.html', 'Bridge'],
        ['notes.html', 'Notes']
      ];
      nav.innerHTML = '';
      links.forEach(function (item) {
        var a = document.createElement('a');
        a.href = item[0];
        a.textContent = item[1];
        if (item[0].replace('.html', '') === page || (page === 'home' && item[0] === 'index.html')) a.setAttribute('aria-current', 'page');
        nav.appendChild(a);
      });
    }
  };

  Burin.ui = {
    status: function (element, message, kind, retry) {
      if (!element) return;
      element.textContent = '';
      element.className = 'status' + (kind ? ' ' + kind : '');
      var span = document.createElement('span');
      span.textContent = message || '';
      element.appendChild(span);
      if (typeof retry === 'function') {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'secondary';
        btn.textContent = 'Retry';
        btn.addEventListener('click', retry);
        element.appendChild(btn);
      }
      if (!element.getAttribute('role')) element.setAttribute('role', 'status');
      if (!element.getAttribute('aria-live')) element.setAttribute('aria-live', 'polite');
    },
    copy: function (text, element) {
      var done = function (ok) {
        if (element) Burin.ui.status(element, ok ? 'Copied.' : 'Copy failed.', ok ? 'success' : 'error');
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallbackCopy(text, done); });
      } else {
        fallbackCopy(text, done);
      }
    },
    shortAddress: function (address) {
      if (!address || address.length < 12) return address || '';
      return address.slice(0, 6) + '...' + address.slice(-4);
    }
  };

  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      done(!!ok);
    } catch (e) { done(false); }
  }

  function rpcError(message, retryable) {
    var e = new Error(message);
    e.retryable = !!retryable;
    return e;
  }

  Burin.rpc = {
    request: function (method, params, endpoint) {
      endpoint = endpoint || rpcEndpoints.sepolia;
      var controller = new AbortController();
      var timer = setTimeout(function () { controller.abort(); }, 8000);
      return fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params || [] }),
        signal: controller.signal
      }).then(function (res) {
        clearTimeout(timer);
        if (!res.ok) throw rpcError('HTTP ' + res.status, res.status >= 500);
        return res.json();
      }).then(function (json) {
        if (json.error) throw rpcError(json.error.message || 'RPC error', false);
        return json.result;
      }).catch(function (err) {
        clearTimeout(timer);
        if (err && err.name === 'AbortError') throw rpcError('Request timed out', true);
        if (err && err.retryable !== undefined) throw err;
        throw rpcError('Network or browser policy failure', true);
      });
    },
    balance: function (address, endpoint) {
      return Burin.rpc.request('eth_getBalance', [address, 'latest'], endpoint).then(function (r) { return BigInt(r); });
    },
    usdcBalance: function (address) {
      var data = '0x70a08231' + Burin.abi.address(address).slice(2);
      return Burin.rpc.request('eth_call', [{ to: Burin.config.usdc.address, data: data }, 'latest'], rpcEndpoints.sepolia).then(function (r) { return BigInt(r); });
    }
  };

  function isHexQuantity(s) { return /^0x[0-9a-fA-F]+$/.test(s); }
  function parseUnits(text, decimals) {
    text = String(text || '').trim();
    if (!/^[0-9]+(\.[0-9]+)?$/.test(text)) throw new Error('Invalid amount');
    var parts = text.split('.');
    var whole = parts[0] || '0';
    var frac = parts[1] || '';
    if (frac.length > decimals) throw new Error('Too many decimals');
    while (frac.length < decimals) frac += '0';
    var combined = whole + frac;
    combined = combined.replace(/^0+/, '') || '0';
    return BigInt(combined);
  }
  function formatUnits(value, decimals) {
    var v = BigInt(value);
    var neg = v < 0n;
    if (neg) v = -v;
    var s = v.toString();
    if (decimals === 0) return (neg ? '-' : '') + s;
    while (s.length <= decimals) s = '0' + s;
    var intPart = s.slice(0, -decimals);
    var fracPart = s.slice(-decimals).replace(/0+$/, '');
    var out = intPart + (fracPart ? '.' + fracPart : '');
    return (neg ? '-' : '') + out;
  }

  Burin.units = {
    parse: parseUnits,
    format: formatUnits,
    hex: function (value) { return '0x' + BigInt(value).toString(16); },
    validateAmount: function (text, balance) {
      try {
        var amt = parseUnits(text, 18);
        if (amt < parseUnits('0.0001', 18)) return { ok: false, message: 'Minimum 0.0001 ETH' };
        if (balance !== null && balance !== undefined) {
          var reserve = parseUnits('0.002', 18);
          if (amt > balance - reserve) return { ok: false, message: 'Insufficient balance after reserve' };
        }
        return { ok: true, value: amt };
      } catch (e) {
        return { ok: false, message: e.message || 'Invalid amount' };
      }
    }
  };

  Burin.abi = {
    word: function (value) {
      if (typeof value === 'string' && value.startsWith('0x')) {
        var hex = value.slice(2);
        if (hex.length > 64) throw new Error('Value too large');
        return hex.padStart(64, '0');
      }
      return BigInt(value).toString(16).padStart(64, '0');
    },
    address: function (address) {
      if (!/^0x[0-9a-fA-F]{40}$/.test(address)) throw new Error('Invalid address');
      return '0'.repeat(24) + address.slice(2).toLowerCase();
    },
    encode: function (selector, words) {
      if (!/^0x[0-9a-fA-F]{8}$/.test(selector)) throw new Error('Invalid selector');
      return selector + (words || []).map(function (w) { return Burin.abi.word(w); }).join('');
    }
  };

  function normalizeAccount(a) { return a ? a.toLowerCase() : null; }
  function providerKey() { return selectedProvider ? (selectedProvider.info && selectedProvider.info.uuid) || 'injected' : null; }

  function updateWallet(patch) {
    Object.keys(patch).forEach(function (k) { walletState[k] = patch[k]; });
    notifyWallet();
  }

  async function refreshBalances() {
    if (!walletState.connected || !walletState.account) return;
    updateWallet({ loading: true });
    try {
      var eth = await Burin.rpc.balance(walletState.account, Burin.config.sepolia.rpc);
      var usdc = await Burin.rpc.usdcBalance(walletState.account);
      updateWallet({ ethBalance: eth.toString(), usdcBalance: usdc.toString(), loading: false });
    } catch (e) {
      updateWallet({ loading: false });
    }
  }

  function handleAccounts(accounts) {
    if (!accounts || !accounts.length) {
      updateWallet({ account: null, connected: false, ethBalance: null, usdcBalance: null });
      return;
    }
    updateWallet({ account: normalizeAccount(accounts[0]), connected: true });
    refreshBalances();
  }

  function handleChain(chainId) {
    updateWallet({ chainId: chainId });
    if (walletState.connected) refreshBalances();
  }

  function attachProvider(provider) {
    if (!provider || !provider.request) return;
    if (provider.on) {
      provider.on('accountsChanged', handleAccounts);
      provider.on('chainChanged', handleChain);
    }
  }

  function discover() {
    return new Promise(function (resolve) {
      var found = [];
      function onAnnounce(e) {
        if (e && e.detail && e.detail.provider) {
          found.push({ info: e.detail.info, provider: e.detail.provider });
        }
      }
      window.addEventListener('eip6963:announceProvider', onAnnounce);
      window.dispatchEvent(new Event('eip6963:requestProvider'));
      setTimeout(function () {
        window.removeEventListener('eip6963:announceProvider', onAnnounce);
        if (!found.length && window.ethereum) found.push({ info: { name: 'Injected' }, provider: window.ethereum });
        providers = found;
        resolve(found);
      }, 100);
    });
  }

  Burin.wallet = {
    getState: function () { return cloneState(); },
    subscribe: function (listener) {
      listeners.push(listener);
      listener(cloneState());
      return function () { listeners = listeners.filter(function (x) { return x !== listener; }); };
    },
    connect: async function () {
      if (!providers.length) await discover();
      if (!providers.length) {
        updateWallet({ provider: null, connected: false });
        return cloneState();
      }
      selectedProvider = providers[0];
      var provider = selectedProvider.provider;
      attachProvider(provider);
      try {
        var accounts = await provider.request({ method: 'eth_requestAccounts' });
        updateWallet({ provider: provider });
        handleAccounts(accounts);
        var chainId = await provider.request({ method: 'eth_chainId' });
        handleChain(chainId);
      } catch (e) {
        updateWallet({ loading: false });
      }
      return cloneState();
    },
    disconnect: function () {
      selectedProvider = null;
      updateWallet({ provider: null, account: null, chainId: null, ethBalance: null, usdcBalance: null, connected: false, loading: false });
    },
    refresh: refreshBalances,
    ensureSepolia: async function () {
      if (!walletState.provider) return false;
      if (walletState.chainId === Burin.config.sepolia.chainId) return true;
      try {
        await walletState.provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: Burin.config.sepolia.chainId }] });
        var cid = await walletState.provider.request({ method: 'eth_chainId' });
        handleChain(cid);
        return cid === Burin.config.sepolia.chainId;
      } catch (e) {
        if (e && e.code === 4902) {
          try {
            await walletState.provider.request({ method: 'wallet_addEthereumChain', params: [{ chainId: Burin.config.sepolia.chainId, chainName: 'Sepolia', rpcUrls: [Burin.config.sepolia.rpc], nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 } }] });
            var cid2 = await walletState.provider.request({ method: 'eth_chainId' });
            handleChain(cid2);
            return cid2 === Burin.config.sepolia.chainId;
          } catch (e2) { return false; }
        }
        return false;
      }
    },
    addDoma: async function () {
      if (!walletState.provider) return false;
      try {
        await walletState.provider.request({ method: 'wallet_addEthereumChain', params: [{ chainId: Burin.config.doma.chainId, chainName: 'Doma Testnet', rpcUrls: [Burin.config.doma.rpc], nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 } }] });
        return true;
      } catch (e) { return false; }
    },
    send: async function (transaction) {
      if (!walletState.connected || !walletState.account) throw new Error('Wallet not connected');
      var ok = await Burin.wallet.ensureSepolia();
      if (!ok) throw new Error('Wrong network');
      return walletState.provider.request({ method: 'eth_sendTransaction', params: [Object.assign({}, transaction, { from: walletState.account })] });
    }
  };

  discover();

  function activityKey() { return 'burin.activity'; }
  function loadActivity() { return Burin.store.get(activityKey(), []); }
  function saveActivity(list) { Burin.store.set(activityKey(), list); }

  Burin.tx = {
    review: function (container, transaction, fields, onConfirm, onCancel) {
      if (!container) return;
      container.innerHTML = '';
      var panel = document.createElement('div');
      panel.className = 'review-panel';
      var title = document.createElement('h3');
      title.textContent = 'Transaction review';
      panel.appendChild(title);
      var grid = document.createElement('div');
      grid.className = 'review-grid';
      (fields || []).forEach(function (f) {
        var row = document.createElement('div');
        var k = document.createElement('span'); k.textContent = f.label;
        var v = document.createElement('span'); v.textContent = f.value;
        row.appendChild(k); row.appendChild(v); grid.appendChild(row);
      });
      panel.appendChild(grid);
      var details = document.createElement('details');
      var summary = document.createElement('summary'); summary.textContent = 'Calldata';
      details.appendChild(summary);
      var code = document.createElement('div'); code.className = 'calldata'; code.textContent = transaction && transaction.data ? transaction.data : '';
      details.appendChild(code);
      panel.appendChild(details);
      var actions = document.createElement('div');
      actions.className = 'setup-controls';
      var confirm = document.createElement('button'); confirm.type = 'button'; confirm.textContent = 'Confirm';
      confirm.addEventListener('click', function () { if (onConfirm) onConfirm(); });
      var cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'secondary'; cancel.textContent = 'Cancel';
      cancel.addEventListener('click', function () { if (onCancel) onCancel(); });
      actions.appendChild(confirm); actions.appendChild(cancel);
      panel.appendChild(actions);
      container.appendChild(panel);
    },
    track: function (hash, operation, account, container) {
      var attempts = 0;
      var timer = null;
      function poll() {
        Burin.rpc.request('eth_getTransactionReceipt', [hash], Burin.config.sepolia.rpc).then(function (receipt) {
          if (!receipt) {
            attempts += 1;
            if (attempts > 60) {
              Burin.ui.status(container, 'Pending for too long. Retry.', 'loading', poll);
              return;
            }
            Burin.ui.status(container, 'Pending...', 'loading');
            timer = setTimeout(poll, 4000);
            return;
          }
          var status = receipt.status === '0x1' || receipt.status === 1 ? 'success' : 'reverted';
          var list = loadActivity();
          list.unshift({ hash: hash, operation: operation, account: account, status: status, time: Date.now() });
          list = list.slice(0, 20);
          saveActivity(list);
          Burin.ui.status(container, status === 'success' ? 'Transaction succeeded.' : 'Transaction reverted.', status === 'success' ? 'success' : 'error');
          var copyBtn = document.createElement('button');
          copyBtn.type = 'button'; copyBtn.className = 'secondary'; copyBtn.textContent = 'Copy hash';
          copyBtn.addEventListener('click', function () { Burin.ui.copy(hash, container); });
          container.appendChild(copyBtn);
        }).catch(function (e) {
          Burin.ui.status(container, e.message || 'Receipt check failed', 'error', poll);
        });
      }
      Burin.ui.status(container, 'Submitted. Waiting for receipt...', 'loading');
      poll();
      return function cancel() { if (timer) clearTimeout(timer); };
    },
    renderActivity: function (container, operation) {
      if (!container) return;
      var list = loadActivity().filter(function (x) { return !operation || x.operation === operation; });
      container.innerHTML = '';
      if (!list.length) {
        var empty = document.createElement('div'); empty.className = 'empty-state'; empty.textContent = 'No activity yet.';
        container.appendChild(empty);
        return;
      }
      var ul = document.createElement('ul'); ul.className = 'activity-list';
      list.forEach(function (item) {
        var li = document.createElement('li'); li.className = 'activity-item';
        var strong = document.createElement('strong'); strong.textContent = item.operation || 'Transaction';
        li.appendChild(strong);
        var span = document.createElement('span'); span.textContent = ' ' + Burin.ui.shortAddress(item.hash) + ' — ' + item.status;
        li.appendChild(span);
        var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'secondary'; btn.textContent = 'Copy';
        btn.addEventListener('click', function () { Burin.ui.copy(item.hash, container); });
        li.appendChild(btn);
        ul.appendChild(li);
      });
      container.appendChild(ul);
    }
  };

  window.Burin = Burin;
})();
