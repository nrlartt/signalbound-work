(function () {
  'use strict';
  const R = window.Resonant || {};
  const rpc = (R.rpc && R.rpc.request) ? R.rpc.request : function () { throw new Error('RPC unavailable'); };
  const ui = R.ui || { setStatus: function (el, msg) { if (el) el.textContent = msg; } };
  const fmt = R.formatting || {};
  const wallet = R.wallet || {};
  const SEPOLIA = (R.constants && R.constants.SEPOLIA) || '0xaa36a7';
  const BASE_RPC = 'https://sepolia.base.org';
  const BASE_CHAIN = '0x14a34';
  const BRIDGE = '0xfd0Bf71F60660E2f608ed56e1659C450eB113120';
  const HISTORY_KEY = 'resonant.bridge.history';

  let preparedAmount = null;
  let preparedCalldata = '';
  let currentHash = '';
  let sepoliaBalance = null;
  let baseBalance = null;

  function storageGet(key) { return (R.storage && R.storage.get) ? R.storage.get(key) : null; }
  function storageSet(key, value) { if (R.storage && R.storage.set) R.storage.set(key, value); }
  function toBigInt(value) { return fmt.toBigInt ? fmt.toBigInt(value) : BigInt(value || 0); }
  function formatUnits(value, decimals) { return fmt.formatUnits ? fmt.formatUnits(value, decimals) : String(value); }
  function parseUnits(value, decimals) { return fmt.parseUnits ? fmt.parseUnits(value, decimals) : BigInt(value); }

  function setStatus(msg, tone) {
    let el = document.getElementById('bridge-status');
    if (el) ui.setStatus(el, msg, tone);
  }
  function setResult(msg, tone) {
    const el = document.getElementById('bridge-result');
    if (el) ui.setStatus(el, msg, tone);
  }
  function padHex(value) { return value.toString(16).padStart(64, '0'); }

  function updateBalances() {
    const sep = document.getElementById('sepolia-balance');
    const base = document.getElementById('base-balance');
    if (sep) sep.textContent = 'Sepolia ETH: ' + (sepoliaBalance === null ? 'not loaded' : formatUnits(sepoliaBalance, 18) + ' ETH');
    if (base) base.textContent = 'Base Sepolia ETH: ' + (baseBalance === null ? 'not loaded' : formatUnits(baseBalance, 18) + ' ETH');
  }

  async function readSepoliaBalance() {
    if (!wallet.account) { sepoliaBalance = null; updateBalances(); return; }
    try {
      const hex = await rpc('eth_getBalance', [wallet.account, 'latest']);
      sepoliaBalance = toBigInt(hex);
    } catch (e) {
      sepoliaBalance = null;
    }
    updateBalances();
  }

  async function readBaseBalance() {
    if (!wallet.account) { baseBalance = null; updateBalances(); return; }
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, 8000);
    try {
      const response = await fetch(BASE_RPC, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_getBalance', params: [wallet.account, 'latest'] }),
        signal: controller.signal
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const json = await response.json();
      if (json.error) throw new Error(json.error.message || 'RPC error');
      baseBalance = toBigInt(json.result);
    } catch (e) {
      baseBalance = null;
    } finally {
      clearTimeout(timer);
    }
    updateBalances();
  }

  async function readBalances() {
    await readSepoliaBalance();
    await readBaseBalance();
  }

  function validateAmount() {
    const text = document.getElementById('bridge-amount').value.trim();
    if (!/^[0-9]+(\.[0-9]+)?$/.test(text)) throw new Error('Enter a valid ETH amount');
    let amount = parseUnits(text, 18);
    if (amount < parseUnits('0.0001', 18)) throw new Error('Amount must be at least 0.0001 ETH');
    if (sepoliaBalance !== null) {
      const max = sepoliaBalance - parseUnits('0.002', 18);
      if (amount > max) throw new Error('Amount exceeds available balance');
    }
    return { text: text, amount: amount };
  }

  function updateSubmitState() {
    let button = document.getElementById('bridge-submit');
    if (!button) return;
    try {
      validateAmount();
      button.disabled = !wallet.account;
    } catch (e) {
      button.disabled = true;
    }
  }

  function calldata() {
    return '0xb1a1a882' + padHex(200000n) + padHex(64n) + padHex(0n);
  }

  function renderHistory() {
    const list = document.getElementById('bridge-history');
    const empty = document.getElementById('bridge-history-empty');
    if (!list) return;
    let history = [];
    try { history = JSON.parse(storageGet(HISTORY_KEY) || '[]'); } catch (e) { history = []; }
    list.innerHTML = '';
    if (!history.length) {
      if (empty) empty.style.display = '';
      return;
    }
    if (empty) empty.style.display = 'none';
    history.slice(-8).reverse().forEach(function (item) {
      const li = document.createElement('li');
      li.textContent = item.status + ' · ' + item.amount + ' ETH · ' + item.hash.slice(0, 10) + '...';
      list.appendChild(li);
    });
  }

  function addHistory(item) {
    let history = [];
    try { history = JSON.parse(storageGet(HISTORY_KEY) || '[]'); } catch (e) { history = []; }
    history.push(item);
    storageSet(HISTORY_KEY, JSON.stringify(history));
    renderHistory();
  }

  function pollReceipt(hash) {
    setTimeout(async function () {
      try {
        const receipt = await rpc('eth_getTransactionReceipt', [hash]);
        if (!receipt) { pollReceipt(hash); return; }
        if (receipt.status === '0x1') {
          setResult('Bridge succeeded: ' + hash, 'ok');
          addHistory({ hash: hash, amount: formatUnits(preparedAmount, 18), status: 'Success', time: new Date().toISOString() });
        } else {
          setResult('Bridge reverted: ' + hash, 'err');
          addHistory({ hash: hash, amount: formatUnits(preparedAmount, 18), status: 'Reverted', time: new Date().toISOString() });
        }
      } catch (e) {
        pollReceipt(hash);
      }
    }, 4000);
  }

  async function addBaseSepolia() {
    let provider = (wallet.provider) || window.ethereum;
    if (!provider || !provider.request) {
      setStatus('Preview mode — no wallet connected', 'warn');
      return;
    }
    try {
      await provider.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: BASE_CHAIN,
          chainName: 'Base Sepolia',
          nativeCurrency: { name: 'Base Sepolia ETH', symbol: 'ETH', decimals: 18 },
          rpcUrls: [BASE_RPC],
          blockExplorerUrls: ['https://sepolia.basescan.org']
        }]
      });
      setStatus('Base Sepolia added to wallet.', 'ok');
    } catch (e) {
      setStatus(e && e.message ? e.message : 'Could not add Base Sepolia', 'err');
    }
  }

  async function submitBridge() {
    let values;
    try { values = validateAmount(); } catch (e) { setStatus(e.message, 'err'); return; }
    if (!wallet.account) { setStatus('Connect a wallet to bridge.', 'warn'); return; }
    const provider = (wallet.provider) || window.ethereum;
    if (!provider || !provider.request) { setStatus('Preview mode — no wallet connected', 'warn'); return; }
    if (wallet.chainId !== SEPOLIA) {
      let ensured = false;
      try {
        await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: SEPOLIA }] });
        ensured = true;
      } catch (e) {
        if (e && (e.code === 4902 || String(e.code) === '4902')) {
          try {
            await provider.request({
              method: 'wallet_addEthereumChain',
              params: [{ chainId: SEPOLIA, chainName: 'Sepolia', nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 }, rpcUrls: [R.rpc.url], blockExplorerUrls: ['https://sepolia.etherscan.io'] }]
            });
            ensured = true;
          } catch (addError) { ensured = false; }
        }
      }
      if (!ensured) { setStatus('Switch to Sepolia to bridge.', 'err'); return; }
    }
    preparedAmount = values.amount;
    preparedCalldata = calldata();
    const review = document.getElementById('bridge-calldata');
    if (review) review.textContent = preparedCalldata;
    try {
      const hash = await provider.request({
        method: 'eth_sendTransaction',
        params: [{ from: wallet.account, to: BRIDGE, data: preparedCalldata, value: '0x' + preparedAmount.toString(16) }]
      });
      currentHash = hash;
      setResult('Submitted: ' + hash, '');
      const copyButton = document.getElementById('bridge-copy-hash');
      if (copyButton) copyButton.disabled = false;
      pollReceipt(hash);
    } catch (e) {
      setResult(e && e.message ? e.message : 'Transaction failed', 'err');
    }
  }

  function bind() {
    const amount = document.getElementById('bridge-amount');
    if (amount) amount.addEventListener('input', updateSubmitState);
    const add = document.getElementById('add-base-sepolia');
    if (add) add.addEventListener('click', addBaseSepolia);
    const submit = document.getElementById('bridge-submit');
    if (submit) submit.addEventListener('click', submitBridge);
    const copy = document.getElementById('bridge-copy-hash');
    if (copy) copy.addEventListener('click', function () {
      if (currentHash && R.ui && R.ui.copyText) R.ui.copyText(currentHash);
    });
  }

  function init() {
    const resultSection = document.getElementById('bridge-result');
    if (resultSection && resultSection.parentNode && !document.getElementById('bridge-copy-hash')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.id = 'bridge-copy-hash';
      button.textContent = 'Copy hash';
      button.disabled = true;
      resultSection.parentNode.insertBefore(button, resultSection.nextSibling);
      button.addEventListener('click', function () {
        if (currentHash && R.ui && R.ui.copyText) R.ui.copyText(currentHash);
      });
    }
    readBalances();
    renderHistory();
    bind();
    updateSubmitState();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();