(function () {
  'use strict';
  const R = window.Resonant || {};
  const rpc = (R.rpc && R.rpc.request) ? R.rpc.request : function () { throw new Error('RPC unavailable'); };
  const ui = R.ui || { setStatus: function (el, msg) { if (el) el.textContent = msg; } };
  const fmt = R.formatting || {};
  const wallet = R.wallet || {};
  const SEPOLIA = (R.constants && R.constants.SEPOLIA) || '0xaa36a7';
  const WETH = (R.constants && R.constants.WETH) || '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  const USDC = (R.constants && R.constants.USDC) || '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
  const QUOTER = '0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3';
  const ROUTER = '0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E';
  const CEILING_KEY = 'resonant.ceiling';
  const HISTORY_KEY = 'resonant.swap.history';

  let checked = false;
  let lastBaseFeeWei = null;
  let quotedAmountOut = null;
  let amountOutMinimum = null;
  let preparedCalldata = '';
  let preparedAmountIn = null;
  let currentHash = '';

  function storageGet(key) {
    if (R.storage && R.storage.get) return R.storage.get(key);
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function storageSet(key, value) {
    if (R.storage && R.storage.set) { R.storage.set(key, value); return; }
    try { localStorage.setItem(key, value); } catch (e) {}
  }
  function toBigInt(value) { return (fmt.toBigInt ? fmt.toBigInt(value) : BigInt(value || 0)); }
  function formatUnits(value, decimals) { return fmt.formatUnits ? fmt.formatUnits(value, decimals) : String(value); }
  function parseUnits(value, decimals) { return fmt.parseUnits ? fmt.parseUnits(value, decimals) : BigInt(value); }

  function setStatus(msg, tone) {
    let el = document.getElementById('swap-status');
    if (el) ui.setStatus(el, msg, tone);
  }
  function setResult(msg, tone) {
    const el = document.getElementById('swap-result');
    if (el) ui.setStatus(el, msg, tone);
  }
  function padHex(value) { return value.toString(16).padStart(64, '0'); }
  function encodeAddress(address) { return address.slice(2).toLowerCase().padStart(64, '0'); }

  function gweiText(wei) {
    const scaled = (wei * 1000n) / 1000000000n;
    const whole = scaled / 1000n;
    const frac = scaled % 1000n;
    return whole.toString() + '.' + frac.toString().padStart(3, '0');
  }

  function updateGauge(baseFeeWei, ceilingWei) {
    const fill = document.getElementById('gauge-fill');
    const marker = document.getElementById('gauge-ceiling');
    if (!fill || !marker) return;
    const baseGwei = Number(baseFeeWei) / 1e9;
    const ceilingGwei = Number(ceilingWei) / 1e9;
    const width = Math.max(0, Math.min(1, baseGwei / 100)) * 380;
    const x = 20 + Math.max(0, Math.min(1, ceilingGwei / 100)) * 380;
    fill.setAttribute('width', String(width));
    marker.setAttribute('x1', String(x));
    marker.setAttribute('x2', String(x));
  }

  function validateInputs() {
    const amountText = document.getElementById('swap-amount').value.trim();
    const slippageText = document.getElementById('slippage-bps').value.trim();
    const ceilingText = document.getElementById('base-fee-ceiling').value.trim();
    if (!/^[0-9]+(\.[0-9]+)?$/.test(amountText)) throw new Error('Enter a valid ETH amount');
    const amountIn = parseUnits(amountText, 18);
    if (amountIn < parseUnits('0.0001', 18)) throw new Error('Amount must be at least 0.0001 ETH');
    const balance = wallet.ethBalance;
    if (balance !== null && balance !== undefined) {
      const max = balance - parseUnits('0.002', 18);
      if (amountIn > max) throw new Error('Amount exceeds available balance');
    }
    if (!/^[0-9]+$/.test(slippageText)) throw new Error('Enter slippage in whole bps');
    const slippage = Number(slippageText);
    if (!Number.isFinite(slippage) || slippage < 0 || slippage > 500) throw new Error('Slippage must be 0 to 500 bps');
    if (!/^[0-9]+(\.[0-9]+)?$/.test(ceilingText)) throw new Error('Enter a valid base-fee ceiling');
    const ceilingWei = parseUnits(ceilingText, 9);
    if (ceilingWei < parseUnits('0.001', 9) || ceilingWei > parseUnits('100', 9)) throw new Error('Ceiling must be 0.001 to 100 gwei');
    return { amountText, amountIn, slippage, ceilingText, ceilingWei };
  }

  function clearCheck() {
    checked = false;
    lastBaseFeeWei = null;
    quotedAmountOut = null;
    amountOutMinimum = null;
    preparedCalldata = '';
    preparedAmountIn = null;
    let swapButton = document.getElementById('swap-submit');
    if (swapButton) swapButton.disabled = true;
    let calldata = document.getElementById('swap-calldata');
    if (calldata) calldata.textContent = 'No transaction prepared.';
  }

  async function checkBaseFee() {
    let values;
    try { values = validateInputs(); } catch (error) {
      setStatus(error.message, 'err');
      clearCheck();
      return;
    }
    setStatus('Checking base fee...', '');
    try {
      let block = await rpc('eth_getBlockByNumber', ['latest', false]);
      if (!block || !block.baseFeePerGas) throw new Error('Base fee unavailable');
      lastBaseFeeWei = toBigInt(block.baseFeePerGas);
      const display = document.getElementById('base-fee-display');
      if (display) display.textContent = 'Base fee: ' + gweiText(lastBaseFeeWei) + ' gwei';
      updateGauge(lastBaseFeeWei, values.ceilingWei);
      if (lastBaseFeeWei > values.ceilingWei) {
        checked = false;
        let swapButton = document.getElementById('swap-submit');
        if (swapButton) swapButton.disabled = true;
        setStatus('Base fee is above your ceiling.', 'warn');
        return;
      }
      const quoteData = '0xc6a5026a' + encodeAddress(WETH) + encodeAddress(USDC) + padHex(values.amountIn) + padHex(3000n) + padHex(0n);
      const quoteResult = await rpc('eth_call', [{ to: QUOTER, data: quoteData }, 'latest']);
      if (!quoteResult || quoteResult === '0x') throw new Error('Quote failed');
      quotedAmountOut = toBigInt('0x' + quoteResult.slice(2, 66));
      amountOutMinimum = (quotedAmountOut * BigInt(10000 - values.slippage)) / 10000n;
      preparedAmountIn = values.amountIn;
      storageSet(CEILING_KEY, values.ceilingText);
      const saved = document.getElementById('saved-ceiling');
      if (saved) saved.textContent = 'Saved ceiling: ' + values.ceilingText + ' gwei';
      const recipient = wallet.account;
      if (recipient) {
        preparedCalldata = '0x04e45aaf' + encodeAddress(WETH) + encodeAddress(USDC) + padHex(3000n) + encodeAddress(recipient) + padHex(values.amountIn) + padHex(amountOutMinimum) + padHex(0n);
        let calldataEl = document.getElementById('swap-calldata');
        if (calldataEl) calldataEl.textContent = preparedCalldata;
        checked = true;
        let swapButton = document.getElementById('swap-submit');
        if (swapButton) swapButton.disabled = false;
        setStatus('Quote ready: ' + formatUnits(quotedAmountOut, 6) + ' USDC minimum ' + formatUnits(amountOutMinimum, 6) + ' USDC.', 'ok');
      } else {
        preparedCalldata = '';
        let calldataEl = document.getElementById('swap-calldata');
        if (calldataEl) calldataEl.textContent = 'Connect a wallet to prepare calldata with your address.';
        checked = false;
        let swapButton = document.getElementById('swap-submit');
        if (swapButton) swapButton.disabled = true;
        setStatus('Quote ready: ' + formatUnits(quotedAmountOut, 6) + ' USDC minimum ' + formatUnits(amountOutMinimum, 6) + ' USDC. Connect a wallet to swap.', 'warn');
      }
    } catch (error) {
      checked = false;
      let swapButton = document.getElementById('swap-submit');
      if (swapButton) swapButton.disabled = true;
      setStatus(error && error.message ? error.message : 'Check failed', 'err');
    }
  }

  function renderHistory() {
    const list = document.getElementById('swap-history');
    const empty = document.getElementById('swap-history-empty');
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
          setResult('Swap succeeded: ' + hash, 'ok');
          addHistory({ hash: hash, amount: formatUnits(preparedAmountIn, 18), status: 'Success', time: new Date().toISOString() });
        } else {
          setResult('Swap reverted: ' + hash, 'err');
          addHistory({ hash: hash, amount: formatUnits(preparedAmountIn, 18), status: 'Reverted', time: new Date().toISOString() });
        }
      } catch (error) {
        pollReceipt(hash);
      }
    }, 4000);
  }

  async function submitSwap() {
    if (!checked || !preparedCalldata || !preparedAmountIn) {
      setStatus('Check the base fee before swapping.', 'warn');
      return;
    }
    if (!wallet.account) {
      setStatus('Connect a wallet to swap.', 'warn');
      return;
    }
    const provider = (wallet.provider) || window.ethereum;
    if (!provider || !provider.request) {
      setStatus('Preview mode — no wallet connected', 'warn');
      return;
    }
    let values;
    try { values = validateInputs(); } catch (error) { setStatus(error.message, 'err'); return; }
    if (wallet.chainId !== SEPOLIA) {
      const ensured = await (typeof wallet.ensureSepolia === 'function' ? wallet.ensureSepolia() : (async function () {
        try { await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: SEPOLIA }] }); return true; } catch (e) { return false; }
      })());
      if (!ensured) { setStatus('Switch to Sepolia to swap.', 'err'); return; }
    }
    setStatus('Rechecking base fee...', '');
    try {
      const block = await rpc('eth_getBlockByNumber', ['latest', false]);
      const baseFee = toBigInt(block.baseFeePerGas);
      if (baseFee > values.ceilingWei) {
        checked = false;
        let swapButton = document.getElementById('swap-submit');
        if (swapButton) swapButton.disabled = true;
        setStatus('Base fee is above your ceiling.', 'warn');
        return;
      }
    } catch (error) {
      setStatus('Could not recheck base fee. Try again.', 'err');
      return;
    }
    const calldata = document.getElementById('swap-calldata');
    if (calldata) calldata.textContent = preparedCalldata;
    try {
      const hash = await provider.request({
        method: 'eth_sendTransaction',
        params: [{ from: wallet.account, to: ROUTER, data: preparedCalldata, value: '0x' + preparedAmountIn.toString(16) }]
      });
      currentHash = hash;
      setResult('Submitted: ' + hash, '');
      let copyButton = document.getElementById('swap-copy-hash');
      if (copyButton) copyButton.disabled = false;
      pollReceipt(hash);
    } catch (error) {
      setResult(error && error.message ? error.message : 'Transaction failed', 'err');
    }
  }

  function bind() {
    const checkButton = document.getElementById('check-base-fee');
    if (checkButton) checkButton.addEventListener('click', checkBaseFee);
    const swapButton = document.getElementById('swap-submit');
    if (swapButton) swapButton.addEventListener('click', submitSwap);
    ['swap-amount', 'slippage-bps', 'base-fee-ceiling'].forEach(function (id) {
      const input = document.getElementById(id);
      if (input) input.addEventListener('input', clearCheck);
    });
    const copyButton = document.getElementById('swap-copy-hash');
    if (copyButton) {
      copyButton.addEventListener('click', function () {
        if (currentHash && R.ui && R.ui.copyText) R.ui.copyText(currentHash);
      });
    }
  }

  function init() {
    const ceilingInput = document.getElementById('base-fee-ceiling');
    const savedCeiling = storageGet(CEILING_KEY);
    if (ceilingInput && savedCeiling) ceilingInput.value = savedCeiling;
    const resultSection = document.getElementById('swap-result');
    if (resultSection && resultSection.parentNode && !document.getElementById('swap-copy-hash')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.id = 'swap-copy-hash';
      button.textContent = 'Copy hash';
      button.disabled = true;
      resultSection.parentNode.insertBefore(button, resultSection.nextSibling);
    }
    renderHistory();
    bind();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
