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
  const STORAGE_PREFIX = 'carousel.';

  function safeStorage() {
    try { return window.localStorage; } catch (e) { return null; }
  }

  function storageGet(key) {
    let s = safeStorage();
    if (!s) return null;
    try { return s.getItem(key); } catch (e) { return null; }
  }

  function storageSet(key, value) {
    let s = safeStorage();
    if (!s) return false;
    try { s.setItem(key, value); return true; } catch (e) { return false; }
  }

  function shortAddress(address) {
    if (!address) return '';
    return address.slice(0, 6) + '...' + address.slice(-4);
  }

  function formatWei(value) {
    let v = BigInt(value || 0);
    let whole = v / 1000000000000000000n;
    let frac = v % 1000000000000000000n;
    return whole.toString() + '.' + frac.toString().padStart(18, '0').replace(/0+$/, '') || '0';
  }

  function formatUsdc(value, decimals) {
    const d = decimals || 6;
    const unit = 10n ** BigInt(d);
    const v = BigInt(value || 0);
    const whole = v / unit;
    const frac = v % unit;
    return whole.toString() + '.' + frac.toString().padStart(d, '0').replace(/0+$/, '') || '0';
  }

  function pad32(hex) {
    const clean = String(hex || '').replace(/^0x/i, '');
    return '0x' + clean.padStart(64, '0');
  }

  function rpcPost(url, method, params, timeoutMs) {
    const timeout = timeoutMs || 8000;
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, timeout);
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
  }

  function discoverWallets() {
    const providers = [];
    const seen = new Set();
    function add(provider, info) {
      if (!provider || seen.has(provider)) return;
      seen.add(provider);
      providers.push({ provider: provider, info: info || {} });
    }
    window.addEventListener('eip6963:announceProvider', function (event) {
      if (event && event.detail) add(event.detail.provider, event.detail.info);
    });
    try { window.dispatchEvent(new Event('eip6963:requestProvider')); } catch (e) {}
    if (window.ethereum) add(window.ethereum, { name: 'Injected wallet' });
    return providers;
  }

  function pollReceipt(txHash, rpcUrl, onReceipt, intervalMs) {
    const interval = intervalMs || 4000;
    function check() {
      rpcPost(rpcUrl, 'eth_getTransactionReceipt', [txHash], 8000)
        .then(function (receipt) {
          if (receipt) onReceipt(receipt);
          else setTimeout(check, interval);
        })
        .catch(function () { setTimeout(check, interval); });
    }
    setTimeout(check, interval);
  }

  function networkName(chainId) {
    if (chainId === SEPOLIA_CHAIN_ID) return 'Sepolia';
    return 'Chain ' + chainId;
  }

  function renderWalletChip(root) {
    root = root || document;
    const chip = root.querySelector('[data-testid="wallet-chip"]') || root.querySelector('.wallet-chip');
    const status = root.querySelector('[role="status"], [aria-live="polite"]');
    const connectBtn = root.querySelector('[data-action="connect"]');
    if (!chip || !connectBtn) return;

    let provider = null;
    let account = null;
    let chainId = null;

    function setStatus(text) {
      if (status) status.textContent = text;
    }

    function update() {
      if (!account) {
        chip.textContent = '';
        connectBtn.hidden = false;
        connectBtn.textContent = 'Connect wallet';
        return;
      }
      const accountEl = document.createElement('span');
      accountEl.setAttribute('data-testid', 'account');
      accountEl.textContent = shortAddress(account);
      chip.textContent = '';
      chip.appendChild(accountEl);
      const net = document.createElement('span');
      net.textContent = ' ' + networkName(chainId);
      chip.appendChild(net);
      connectBtn.hidden = true;

      if (chainId !== SEPOLIA_CHAIN_ID) {
        const switchBtn = document.createElement('button');
        switchBtn.type = 'button';
        switchBtn.textContent = 'Switch to Sepolia';
        switchBtn.addEventListener('click', function () {
          provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: SEPOLIA_CHAIN_ID }] })
            .catch(function (err) {
              if (err && err.code === 4902) {
                return provider.request({
                  method: 'wallet_addEthereumChain',
                  params: [{ chainId: SEPOLIA_CHAIN_ID, chainName: 'Sepolia', rpcUrls: [SEPOLIA_RPC], nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 } }]
                });
              }
              throw err;
            })
            .then(refresh)
            .catch(function (e) { setStatus(e && e.message ? e.message : 'Could not switch network.'); });
        });
        chip.appendChild(switchBtn);
      } else {
        rpcPost(SEPOLIA_RPC, 'eth_getBalance', [account, 'latest'], 8000)
          .then(function (balance) { setStatus('Sepolia ETH: ' + formatWei(balance)); })
          .catch(function () { setStatus('Could not reach the Sepolia RPC.'); });
      }

      const disconnectBtn = document.createElement('button');
      disconnectBtn.type = 'button';
      disconnectBtn.textContent = 'Disconnect';
      disconnectBtn.addEventListener('click', function () {
        account = null;
        chainId = null;
        update();
      });
      chip.appendChild(disconnectBtn);
    }

    function refresh() {
      if (!provider) return;
      provider.request({ method: 'eth_accounts' }).then(function (accounts) {
        account = accounts && accounts[0] ? accounts[0] : null;
        return provider.request({ method: 'eth_chainId' });
      }).then(function (id) {
        chainId = id;
        update();
      }).catch(function (e) { setStatus(e && e.message ? e.message : 'Wallet read failed.'); });
    }

    connectBtn.addEventListener('click', function () {
      const wallets = discoverWallets();
      if (!wallets.length) {
        setStatus('No wallet found. Install a browser wallet to continue.');
        return;
      }
      provider = wallets[0].provider;
      provider.request({ method: 'eth_requestAccounts' })
        .then(function (accounts) {
          account = accounts && accounts[0] ? accounts[0] : null;
          return provider.request({ method: 'eth_chainId' });
        })
        .then(function (id) {
          chainId = id;
          update();
          if (provider.on) {
            provider.on('accountsChanged', refresh);
            provider.on('chainChanged', refresh);
          }
        })
        .catch(function (e) { setStatus(e && e.message ? e.message : 'Connection failed.'); });
    });

    update();
  }

  function initHome() {
    const recordEl = document.getElementById('gyges-record');
    if (recordEl) {
      const raw = storageGet('carousel.gyges');
      if (raw) {
        try {
          const rec = JSON.parse(raw);
          recordEl.textContent = 'P1 wins: ' + (rec.p1 || 0) + ', P2 wins: ' + (rec.p2 || 0) + ', AI wins: ' + (rec.ai || 0) + ', Draws: ' + (rec.draws || 0) + '.';
        } catch (e) {}
      }
    }
    const floorEl = document.getElementById('gas-floor');
    if (floorEl) {
      const floor = storageGet('carousel.gasfloor');
      if (floor) floorEl.textContent = 'Saved minimum USDC per 100000 gas units: ' + floor + '.';
    }
  }

  function init() {
    try {
      renderWalletChip(document);
      initHome();
    } catch (e) {
      const s = document.querySelector('[role="status"], [aria-live="polite"]');
      if (s) s.textContent = 'Page could not start: ' + (e && e.message ? e.message : e);
    }
  }

  window.CarouselKit = {
    SEPOLIA_CHAIN_ID: SEPOLIA_CHAIN_ID,
    SEPOLIA_RPC: SEPOLIA_RPC,
    discoverWallets: discoverWallets,
    rpcPost: rpcPost,
    formatWei: formatWei,
    formatUsdc: formatUsdc,
    pad32: pad32,
    pollReceipt: pollReceipt,
    storageGet: storageGet,
    storageSet: storageSet,
    renderWalletChip: renderWalletChip,
    shortAddress: shortAddress,
    networkName: networkName
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
