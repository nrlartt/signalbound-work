(function () {
  'use strict';
  const BRIDGE = '0x341ab1DAFdfB73b3D6D075ef10b29e3cACB2A653';
  const SHAPE_RPC = 'https://sepolia.shape.network';
  const SHAPE_CHAIN_ID = '0x2b03';
  const MIN_ETH = 100000000000000n;
  const RESERVE = 2000000000000000n;
  const MIN_GAS = 200000;
  const BRIDGES_KEY = 'wingcase.bridges';
  const kit = window.WingcaseKit || {};
  const statusEl = document.getElementById('bridge-status');
  const amountEl = document.getElementById('eth-amount');
  const sepoliaBalanceEl = document.getElementById('sepolia-balance-display');
  const shapeBalanceEl = document.getElementById('shape-balance-display');
  const txHashEl = document.getElementById('tx-hash');
  const summaryEl = document.getElementById('write-summary');
  const listEl = document.getElementById('bridge-list');
  const bridgeBtn = document.getElementById('bridge');
  const addChainBtn = document.getElementById('add-shape-sepolia');
  const copyBtn = document.getElementById('copy-hash');

  function notice(message) { if (statusEl) statusEl.textContent = message; }
  function storageAvailable() { try { const key = '__wingcase_test__'; localStorage.setItem(key, '1'); localStorage.removeItem(key); return true; } catch (e) { return false; } }
  function padWord(value) { return kit.padWord ? kit.padWord(value) : BigInt(value).toString(16).padStart(64, '0'); }
  function formatWei(value) { return kit.formatWei ? kit.formatWei(value) : String(value); }
  function shortenAddress(value) { return kit.shortenAddress ? kit.shortenAddress(value) : value; }
  function parseEth(text) {
    const trimmed = String(text || '').trim();
    if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
    const parts = trimmed.split('.');
    const whole = parts[0];
    const frac = (parts[1] || '').padEnd(18, '0').slice(0, 18);
    try { return BigInt(whole) * 1000000000000000000n + BigInt(frac || '0'); } catch (e) { return null; }
  }
  function encodeBridgeCall() {
    return '0x09fc8843' + padWord(MIN_GAS) + padWord(64) + padWord(0);
  }
  async function readBalances() {
    const account = kit.state && kit.state.account;
    if (!account) return;
    try {
      const sepolia = await kit.getSepoliaBalance(account);
      if (sepoliaBalanceEl) sepoliaBalanceEl.textContent = formatWei(sepolia) + ' ETH';
    } catch (e) {
      if (sepoliaBalanceEl) sepoliaBalanceEl.textContent = 'Could not reach the Sepolia RPC.';
    }
    try {
      const shape = await kit.postRpc(SHAPE_RPC, 'eth_getBalance', [account, 'latest'], 8000);
      if (shapeBalanceEl) shapeBalanceEl.textContent = formatWei(shape) + ' ETH';
    } catch (e) {
      if (shapeBalanceEl) shapeBalanceEl.textContent = 'Could not reach Shape Sepolia.';
    }
  }
  async function bridge() {
    if (!kit.state || !kit.state.provider || !kit.state.account) { notice('Connect a wallet first.'); return; }
    const amountWei = parseEth(amountEl ? amountEl.value : '');
    if (amountWei === null || amountWei < MIN_ETH) { notice('Enter at least 0.0001 ETH.'); return; }
    let balance = 0n;
    try { balance = BigInt(await kit.getSepoliaBalance(kit.state.account)); } catch (e) { notice('Could not read Sepolia balance.'); return; }
    if (amountWei > balance - RESERVE) { notice('Amount exceeds available balance.'); return; }
    const calldata = encodeBridgeCall();
    if (summaryEl) {
      summaryEl.textContent = 'Bridge: ' + BRIDGE + '; selector: 0x09fc8843; min gas limit: ' + MIN_GAS + '; value: ' + amountWei + '; calldata: ' + calldata;
    }
    notice('Submitting bridge deposit...');
    try {
      const txHash = await kit.state.provider.request({
        method: 'eth_sendTransaction',
        params: [{ from: kit.state.account, to: BRIDGE, value: '0x' + amountWei.toString(16), data: calldata }]
      });
      if (txHashEl) txHashEl.textContent = txHash;
      notice('Waiting for receipt...');
      kit.waitForReceipt(txHash, 4000, function (error, receipt) {
        if (error || !receipt) { notice('Bridge failed.'); return; }
        let deposits = storageAvailable() ? JSON.parse(localStorage.getItem(BRIDGES_KEY) || '[]') : [];
        deposits.push({ hash: txHash, amount: amountWei.toString() });
        if (storageAvailable()) { try { localStorage.setItem(BRIDGES_KEY, JSON.stringify(deposits)); } catch (e) {} }
        renderDeposits();
        readBalances();
        notice('Bridge confirmed: ' + txHash);
      });
    } catch (error) {
      notice(error && error.message ? error.message : 'Bridge failed.');
    }
  }
  function renderDeposits() {
    if (!listEl || !storageAvailable()) return;
    try {
      const deposits = JSON.parse(localStorage.getItem(BRIDGES_KEY) || '[]');
      listEl.innerHTML = '';
      deposits.forEach(function (item) {
        const li = document.createElement('li');
        li.textContent = shortenAddress(item.hash) + ' - ' + formatWei(item.amount) + ' ETH';
        listEl.appendChild(li);
      });
    } catch (e) {}
  }
  function addShapeSepolia() {
    if (!kit.state || !kit.state.provider) { notice('Connect a wallet first.'); return; }
    kit.state.provider.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: SHAPE_CHAIN_ID,
        chainName: 'Shape Sepolia',
        rpcUrls: [SHAPE_RPC],
        nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }
      }]
    }).catch(function (error) { notice(error && error.message ? error.message : 'Could not add Shape Sepolia.'); });
  }
  function copyHash() {
    const text = txHashEl ? txHashEl.textContent : '';
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () { fallbackCopy(text); });
    } else {
      fallbackCopy(text);
    }
  }
  function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(textarea);
  }
  function bind() {
    if (bridgeBtn) bridgeBtn.addEventListener('click', bridge);
    if (addChainBtn) addChainBtn.addEventListener('click', addShapeSepolia);
    if (copyBtn) copyBtn.addEventListener('click', copyHash);
  }
  document.addEventListener('DOMContentLoaded', function () {
    if (!window.fetch) notice('Fetch is unavailable in this browser.');
    if (!storageAvailable()) notice('Storage is unavailable; deposits will not persist.');
    readBalances();
    renderDeposits();
    bind();
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = { encodeBridgeCall: encodeBridgeCall, parseEth: parseEth };
})();
