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
(function(){
  'use strict';
  var SEPOLIA_CHAIN_ID = '0xaa36a7';
  var RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  var WETH = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  var providers = [];
  var selectedProvider = null;
  var account = null;
  var chainId = null;

  function safeStorageGet(key){ try { return localStorage.getItem(key); } catch (e) { return null; } }
  function safeStorageSet(key, value){ try { localStorage.setItem(key, value); return true; } catch (e) { return false; } }
  function shortAddress(address){ return address ? address.slice(0,6) + '...' + address.slice(-4) : ''; }
  function padWord(value){
    var hex = '';
    if (typeof value === 'bigint') hex = value.toString(16);
    else if (typeof value === 'number') hex = Math.trunc(value).toString(16);
    else hex = String(value || '').replace(/^0x/i, '');
    if (!/^[0-9a-fA-F]*$/.test(hex)) hex = '';
    return '0x' + hex.padStart(64, '0').slice(-64);
  }
  function formatUnits(value, decimals){
    var amount = typeof value === 'bigint' ? value : BigInt(String(value || '0'));
    var negative = amount < 0n;
    if (negative) amount = -amount;
    var text = amount.toString().padStart(decimals + 1, '0');
    var whole = text.slice(0, text.length - decimals) || '0';
    var fraction = text.slice(text.length - decimals).replace(/0+$/, '');
    return (negative ? '-' : '') + whole + (fraction ? '.' + fraction : '');
  }
  function formatWei(value){ return formatUnits(value, 18) + ' ETH'; }
  function formatWeth(value){ return formatUnits(value, 18) + ' WETH'; }

  function discoverProviders(){
    providers = [];
    function onAnnounce(event){
      if (event && event.detail && event.detail.provider) {
        if (!providers.some(function(item){ return item.provider === event.detail.provider; })) providers.push(event.detail);
      }
    }
    window.addEventListener('eip6963:announceProvider', onAnnounce);
    try { window.dispatchEvent(new Event('eip6963:requestProvider')); } catch (e) {}
    window.removeEventListener('eip6963:announceProvider', onAnnounce);
    if (window.ethereum && !providers.some(function(item){ return item.provider === window.ethereum; })) {
      providers.push({ info: { name: 'Injected wallet', rdns: 'injected' }, provider: window.ethereum });
    }
    return providers;
  }

  function rpcRequest(method, params){
    var controller = new AbortController();
    var timer = setTimeout(function(){ controller.abort(); }, 8000);
    return fetch(RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method: method, params: params || [] }),
      signal: controller.signal
    }).then(function(response){
      clearTimeout(timer);
      if (!response.ok) throw new Error('RPC HTTP ' + response.status);
      return response.json();
    }).then(function(json){
      if (json.error) throw new Error(json.error.message || 'RPC error');
      return json.result;
    }).catch(function(error){
      clearTimeout(timer);
      throw error;
    });
  }

  function providerRequest(provider, method, params){
    if (!provider || typeof provider.request !== 'function') return Promise.reject(new Error('No provider'));
    return provider.request({ method: method, params: params || [] });
  }

  function networkName(id){
    if (id === SEPOLIA_CHAIN_ID) return 'Sepolia';
    return id ? 'Chain ' + id : 'Unknown network';
  }

  function setStatus(text, kind){
    var el = document.querySelector('[data-testid="wallet-status"]') || document.querySelector('.wallet-bar__status');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('status--error', 'status--ready');
    if (kind === 'error') el.classList.add('status--error');
    if (kind === 'ready') el.classList.add('status--ready');
  }

  function renderBar(){
    var accountEl = document.querySelector('[data-testid="account"]');
    var connectBtn = document.querySelector('[data-testid="connect-btn"]');
    var switchBtn = document.querySelector('[data-testid="switch-btn"]');
    var disconnectBtn = document.querySelector('[data-testid="disconnect-btn"]');
    var balanceEl = document.querySelector('[data-testid="balance"]');
    if (accountEl) accountEl.textContent = account ? shortAddress(account) : '';
    if (connectBtn) connectBtn.hidden = !!account;
    if (disconnectBtn) disconnectBtn.hidden = !account;
    if (switchBtn) {
      switchBtn.hidden = !account || chainId === SEPOLIA_CHAIN_ID;
      switchBtn.textContent = 'Switch to Sepolia';
    }
    if (balanceEl && account) {
      (chainId === SEPOLIA_CHAIN_ID ? providerRequest(selectedProvider, 'eth_getBalance', [account, 'latest']) : rpcRequest('eth_getBalance', [account, 'latest']))
        .then(function(balance){ balanceEl.textContent = formatWei(balance); })
        .catch(function(){ balanceEl.textContent = 'Balance unavailable'; });
    } else if (balanceEl) balanceEl.textContent = '';
    if (account) setStatus(networkName(chainId) + (chainId === SEPOLIA_CHAIN_ID ? '' : ' - switch required'), chainId === SEPOLIA_CHAIN_ID ? 'ready' : 'error');
    else setStatus('Not connected', '');
  }

  function connect(){
    discoverProviders();
    if (!providers.length) {
      setStatus('No wallet found. Install a browser wallet to continue.', 'error');
      return Promise.resolve(null);
    }
    var provider = providers[0].provider;
    return providerRequest(provider, 'eth_requestAccounts', []).then(function(accounts){
      if (!accounts || !accounts.length) throw new Error('No account');
      selectedProvider = provider;
      account = accounts[0];
      return providerRequest(provider, 'eth_chainId', []).then(function(id){
        chainId = id;
        attachListeners(provider);
        renderBar();
        return account;
      });
    }).catch(function(error){
      setStatus(error && error.message ? error.message : 'Connection failed', 'error');
      return null;
    });
  }

  function attachListeners(provider){
    if (!provider || typeof provider.on !== 'function') return;
    provider.on('accountsChanged', function(accounts){
      account = accounts && accounts.length ? accounts[0] : null;
      if (!account) selectedProvider = null;
      renderBar();
    });
    provider.on('chainChanged', function(id){
      chainId = id;
      renderBar();
    });
  }

  function switchChain(){
    if (!selectedProvider) return Promise.resolve(false);
    return providerRequest(selectedProvider, 'wallet_switchEthereumChain', [{ chainId: SEPOLIA_CHAIN_ID }]).then(function(){
      chainId = SEPOLIA_CHAIN_ID;
      renderBar();
      return true;
    }).catch(function(error){
      if (error && (error.code === 4902 || String(error.message || '').indexOf('4902') !== -1)) {
        return providerRequest(selectedProvider, 'wallet_addEthereumChain', [{
          chainId: SEPOLIA_CHAIN_ID,
          chainName: 'Sepolia',
          nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 },
          rpcUrls: [RPC_URL],
          blockExplorerUrls: ['https://sepolia.etherscan.io']
        }]).then(function(){
          chainId = SEPOLIA_CHAIN_ID;
          renderBar();
          return true;
        }).catch(function(addError){
          setStatus(addError && addError.message ? addError.message : 'Could not add Sepolia', 'error');
          return false;
        });
      }
      setStatus(error && error.message ? error.message : 'Could not switch network', 'error');
      return false;
    });
  }

  function disconnect(){
    account = null;
    chainId = null;
    selectedProvider = null;
    renderBar();
  }

  function readSepoliaBalance(address){
    return rpcRequest('eth_getBalance', [address, 'latest']).then(function(balance){
      return formatWei(balance);
    });
  }

  function bindBar(){
    var connectBtn = document.querySelector('[data-testid="connect-btn"]');
    var switchBtn = document.querySelector('[data-testid="switch-btn"]');
    var disconnectBtn = document.querySelector('[data-testid="disconnect-btn"]');
    var retryBtn = document.querySelector('[data-testid="retry-btn"]');
    if (connectBtn) connectBtn.addEventListener('click', connect);
    if (switchBtn) switchBtn.addEventListener('click', switchChain);
    if (disconnectBtn) disconnectBtn.addEventListener('click', disconnect);
    if (retryBtn) retryBtn.addEventListener('click', function(){ renderBar(); });
    discoverProviders();
    if (!providers.length) {
      setStatus('No wallet found. Install a browser wallet to continue.', 'error');
      rpcRequest('eth_blockNumber', []).catch(function(){
        setStatus('Could not reach the Sepolia RPC.', 'error');
      });
    }
    renderBar();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindBar);
  else bindBar();

  window.HoopstitchKit = {
    SEPOLIA_CHAIN_ID: SEPOLIA_CHAIN_ID,
    RPC_URL: RPC_URL,
    WETH: WETH,
    providers: providers,
    discoverProviders: discoverProviders,
    request: providerRequest,
    rpc: rpcRequest,
    padWord: padWord,
    formatWei: formatWei,
    formatWeth: formatWeth,
    formatUnits: formatUnits,
    shortAddress: shortAddress,
    connect: connect,
    switchChain: switchChain,
    disconnect: disconnect,
    readSepoliaBalance: readSepoliaBalance,
    renderBar: renderBar
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = window.HoopstitchKit;
})();