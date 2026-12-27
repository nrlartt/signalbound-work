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
  const SEPOLIA_CHAIN_ID = '0xaa36a7';
  const KIT = {};

  function safeStorage() {
    try {
      const key = '__cuecloth_test__';
      localStorage.setItem(key, '1');
      localStorage.removeItem(key);
      return localStorage;
    } catch (e) {
      return null;
    }
  }

  const storage = safeStorage();

  KIT.storage = {
    get: function (key) {
      try { return storage ? storage.getItem(key) : null; } catch (e) { return null; }
    },
    set: function (key, value) {
      try { if (storage) storage.setItem(key, String(value)); return !!storage; } catch (e) { return false; }
    },
    remove: function (key) {
      try { if (storage) storage.removeItem(key); } catch (e) {}
    }
  };

  KIT.rpc = function (url, method, params, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, timeoutMs || 8000);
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

  KIT.formatWei = function (value) {
    let n = BigInt(value);
    let whole = n / 1000000000000000000n;
    let frac = n % 1000000000000000000n;
    return whole.toString() + '.' + frac.toString().padStart(18, '0').replace(/0+$/, '') || '0';
  };

  KIT.formatUsdc = function (value) {
    const n = BigInt(value);
    const whole = n / 1000000n;
    const frac = n % 1000000n;
    return whole.toString() + '.' + frac.toString().padStart(6, '0').replace(/0+$/, '') || '0';
  };

  KIT.pad32 = function (value) {
    const hex = String(value).replace(/^0x/, '');
    return '0x' + hex.padStart(64, '0');
  };

  KIT.pollReceipt = function (txHash, onResult, onError, intervalMs) {
    let stopped = false;
    function check() {
      if (stopped) return;
      KIT.rpc(RPC_URL, 'eth_getTransactionReceipt', [txHash])
        .then(function (receipt) {
          if (receipt) onResult(receipt);
          else setTimeout(check, intervalMs || 4000);
        })
        .catch(function (err) {
          if (onError) onError(err);
          else setTimeout(check, intervalMs || 4000);
        });
    }
    setTimeout(check, intervalMs || 4000);
    return function stop() { stopped = true; };
  };

  KIT.discoverWallets = function () {
    const found = [];
    function add(provider, info) {
      if (!provider || found.some(function (x) { return x.provider === provider; })) return;
      found.push({ provider: provider, info: info || { name: 'Injected wallet', rdns: 'injected' } });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('eip6963:announceProvider', function (event) {
        if (event && event.detail) add(event.detail.provider, event.detail.info);
      });
      try { window.dispatchEvent(new Event('eip6963:requestProvider')); } catch (e) {}
      if (window.ethereum) add(window.ethereum, { name: 'Injected wallet', rdns: 'window.ethereum' });
    }
    return found;
  };

  KIT.shortAddress = function (address) {
    if (!address) return '';
    return address.slice(0, 6) + '...' + address.slice(-4);
  };

  KIT.chainName = function (chainId) {
    if (chainId === SEPOLIA_CHAIN_ID) return 'Sepolia';
    return 'Chain ' + chainId;
  };

  KIT.connectWallet = function () {
    const wallets = KIT.discoverWallets();
    if (!wallets.length) return Promise.reject(new Error('No wallet found. Install a browser wallet to continue.'));
    const provider = wallets[0].provider;
    return provider.request({ method: 'eth_requestAccounts' }).then(function (accounts) {
      return { provider: provider, account: accounts && accounts[0] ? accounts[0] : null };
    });
  };

  KIT.getBalance = function (provider, account) {
    return provider.request({ method: 'eth_getBalance', params: [account, 'latest'] });
  };

  KIT.switchToSepolia = function (provider) {
    return provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: SEPOLIA_CHAIN_ID }] })
      .catch(function (err) {
        if (err && err.code === 4902) {
          return provider.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: SEPOLIA_CHAIN_ID,
              chainName: 'Sepolia',
              rpcUrls: [RPC_URL],
              nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 }
            }]
          });
        }
        throw err;
      });
  };

  KIT.notice = function (message) {
    const el = document.createElement('p');
    el.className = 'cuecloth-notice';
    el.setAttribute('role', 'status');
    el.textContent = message;
    return el;
  };

  function initWalletPanel() {
    const panel = document.querySelector('[data-testid="wallet-panel"]') || document.getElementById('wallet-panel');
    if (!panel) return;
    const hasEth = !!window.ethereum;
    const hasFetch = typeof fetch === 'function';
    const hasStorage = !!storage;
    if (!hasEth || !hasFetch || !hasStorage) {
      panel.appendChild(KIT.notice('Some browser features are unavailable; wallet and storage features may be limited.'));
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWalletPanel);
  } else {
    initWalletPanel();
  }

  window.CueclothKit = KIT;
})();
