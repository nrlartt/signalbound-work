(function () {
  'use strict';
  const WETH = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  const USDC = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
  const QUOTER = '0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3';
  const ROUTER = '0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E';
  const FEE = 3000;
  const BUDGET_KEY = 'wingcase.quotebudget';
  const SWAPS_KEY = 'wingcase.swaps';
  const MIN_ETH = 100000000000000n;
  const RESERVE = 2000000000000000n;
  const kit = window.WingcaseKit || {};
  const statusEl = document.getElementById('swap-status');
  const amountEl = document.getElementById('eth-amount');
  const slippageEl = document.getElementById('slippage-bps');
  const budgetEl = document.getElementById('quote-budget');
  const quotesLeftEl = document.getElementById('quotes-left');
  const tokensEl = document.getElementById('budget-tokens');
  const quoteResultEl = document.getElementById('quote-result');
  const summaryEl = document.getElementById('write-summary');
  const swapListEl = document.getElementById('swap-list');
  const getQuoteBtn = document.getElementById('get-quote');
  const swapBtn = document.getElementById('swap');
  let budget = 3;
  let quotesUsed = 0;
  let currentQuote = null;

  function notice(message) { if (statusEl) statusEl.textContent = message; }
  function storageAvailable() { try { const k = '__wingcase_test__'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch (e) { return false; } }
  function readBudget() {
    if (!storageAvailable()) return 3;
    try {
      let value = Number(localStorage.getItem(BUDGET_KEY));
      return [2, 3, 5].indexOf(value) >= 0 ? value : 3;
    } catch (e) { return 3; }
  }
  function saveBudget() { if (storageAvailable()) { try { localStorage.setItem(BUDGET_KEY, String(budget)); } catch (e) {} } }
  function padWord(value) { return kit.padWord ? kit.padWord(value) : BigInt(value).toString(16).padStart(64, '0'); }
  function formatWei(value) { return kit.formatWei ? kit.formatWei(value) : String(value); }
  function formatUsdc(value) { return kit.formatUsdc ? kit.formatUsdc(value) : String(value); }
  function shortenAddress(value) { return kit.shortenAddress ? kit.shortenAddress(value) : value; }

  function renderBudget() {
    const left = budget - quotesUsed;
    if (quotesLeftEl) quotesLeftEl.textContent = String(left);
    if (getQuoteBtn) getQuoteBtn.disabled = left <= 0;
    if (tokensEl) {
      let svg = '<svg viewBox="0 0 ' + (budget * 24) + ' 24" width="' + (budget * 24) + '" height="24" role="img" aria-label="Quote budget tokens">';
      for (let i = 0; i < budget; i++) {
        const used = i < quotesUsed;
        svg += '<circle cx="' + (i * 24 + 12) + '" cy="12" r="9" fill="' + (used ? '#7C4A2D' : '#FFF7ED') + '" stroke="#7C4A2D" stroke-width="2"></circle>';
      }
      svg += '</svg>';
      tokensEl.innerHTML = svg;
    }
    if (left <= 0) notice('Quote budget used up. Reload the page to start a new budget.');
  }

  function clearQuote() {
    currentQuote = null;
    if (quoteResultEl) quoteResultEl.textContent = '';
    if (swapBtn) swapBtn.disabled = true;
    if (summaryEl) summaryEl.textContent = '';
  }

  function parseEth(text) {
    const trimmed = String(text || '').trim();
    if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
    const parts = trimmed.split('.');
    const whole = parts[0];
    const frac = (parts[1] || '').padEnd(18, '0').slice(0, 18);
    try { return BigInt(whole) * 1000000000000000000n + BigInt(frac || '0'); } catch (e) { return null; }
  }

  function encodeQuoteCall(amountWei) {
    return '0xc6a5026a' +
      padWord(WETH) + padWord(USDC) + padWord(FEE) + padWord(amountWei) + padWord(0) + padWord(0);
  }

  function encodeSwapCall(amountWei, amountOutMinimum, recipient) {
    const deadline = Math.floor(Date.now() / 1000) + 600;
    return '0x04e45aaf' +
      padWord(WETH) + padWord(USDC) + padWord(FEE) + padWord(recipient) + padWord(deadline) +
      padWord(amountWei) + padWord(amountOutMinimum) + padWord(0);
  }

  async function getBalance() {
    let account = kit.state && kit.state.account;
    if (!account) return 0n;
    try { return BigInt(await kit.getSepoliaBalance(account)); } catch (e) { return 0n; }
  }

  async function quote() {
    if (!kit.postRpc) { notice('RPC helper unavailable.'); return; }
    const account = kit.state && kit.state.account;
    if (!account) { notice('Connect a wallet before requesting a quote.'); return; }
    const amountWei = parseEth(amountEl ? amountEl.value : '');
    if (amountWei === null || amountWei < MIN_ETH) { notice('Enter at least 0.0001 ETH.'); return; }
    const balance = await getBalance();
    if (amountWei > balance - RESERVE) { notice('Amount exceeds available balance.'); return; }
    if (budget - quotesUsed <= 0) { notice('Quote budget used up. Reload the page to start a new budget.'); return; }
    quotesUsed += 1;
    renderBudget();
    notice('Getting quote...');
    try {
      const result = await kit.postRpc('https://ethereum-sepolia-rpc.publicnode.com', 'eth_call', [{ to: QUOTER, data: encodeQuoteCall(amountWei) }, 'latest'], 8000);
      const amountOut = BigInt('0x' + String(result).slice(2, 66));
      const slippage = Number(slippageEl ? slippageEl.value : 50);
      const amountOutMinimum = amountOut * BigInt(10000 - slippage) / 10000n;
      currentQuote = { amountWei: amountWei, amountOut: amountOut, amountOutMinimum: amountOutMinimum };
      if (quoteResultEl) quoteResultEl.textContent = 'Quoted ' + formatUsdc(amountOut) + ' USDC';
      if (swapBtn) swapBtn.disabled = false;
      if (summaryEl) {
        summaryEl.textContent = 'Router: ' + ROUTER + '; selector: 0x04e45aaf; value: ' + amountWei.toString() + '; amountOutMinimum: ' + amountOutMinimum.toString() + '; quotes used: ' + quotesUsed + '; calldata: ' + encodeSwapCall(amountWei, amountOutMinimum, account);
      }
      notice('Quote ready.');
    } catch (error) {
      notice('Could not get quote. Retry.');
    }
  }

  async function swap() {
    if (!currentQuote || !kit.state || !kit.state.provider || !kit.state.account) { notice('Connect a wallet first.'); return; }
    const calldata = encodeSwapCall(currentQuote.amountWei, currentQuote.amountOutMinimum, kit.state.account);
    notice('Submitting swap...');
    try {
      const txHash = await kit.state.provider.request({
        method: 'eth_sendTransaction',
        params: [{ from: kit.state.account, to: ROUTER, value: '0x' + currentQuote.amountWei.toString(16), data: calldata }]
      });
      notice('Waiting for receipt...');
      kit.waitForReceipt(txHash, 4000, function (error, receipt) {
        if (error || !receipt) { notice('Swap failed.'); return; }
        let swaps = storageAvailable() ? JSON.parse(localStorage.getItem(SWAPS_KEY) || '[]') : [];
        swaps.push({ hash: txHash, amountIn: currentQuote.amountWei.toString(), amountOutMinimum: currentQuote.amountOutMinimum.toString() });
        if (storageAvailable()) { try { localStorage.setItem(SWAPS_KEY, JSON.stringify(swaps)); } catch (e) {} }
        renderSwaps();
        if (kit.state && kit.state.account) {
          kit.getSepoliaBalance(kit.state.account).then(function (bal) {
            const balanceEl = document.getElementById('sepolia-balance');
            if (balanceEl) balanceEl.textContent = formatWei(bal) + ' ETH';
          }).catch(function () {});
        }
        notice('Swap confirmed: ' + txHash);
      });
    } catch (error) {
      notice(error && error.message ? error.message : 'Swap failed.');
    }
  }

  function renderSwaps() {
    if (!swapListEl || !storageAvailable()) return;
    try {
      const swaps = JSON.parse(localStorage.getItem(SWAPS_KEY) || '[]');
      swapListEl.innerHTML = '';
      swaps.forEach(function (item) {
        const li = document.createElement('li');
        li.textContent = shortenAddress(item.hash) + ' - ' + formatWei(item.amountIn) + ' ETH';
        swapListEl.appendChild(li);
      });
    } catch (e) {}
  }

  function bind() {
    if (getQuoteBtn) getQuoteBtn.addEventListener('click', quote);
    if (swapBtn) swapBtn.addEventListener('click', swap);
    if (amountEl) amountEl.addEventListener('input', clearQuote);
    if (slippageEl) slippageEl.addEventListener('input', clearQuote);
    if (budgetEl) budgetEl.addEventListener('change', function () {
      const value = Number(budgetEl.value);
      if ([2, 3, 5].indexOf(value) < 0) return;
      if (quotesUsed === 0) {
        budget = value;
        saveBudget();
        renderBudget();
        clearQuote();
      } else {
        budgetEl.value = String(budget);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!window.fetch) notice('Fetch is unavailable in this browser.');
    if (!storageAvailable()) notice('Storage is unavailable; settings will not persist.');
    budget = readBudget();
    if (budgetEl) budgetEl.value = String(budget);
    renderBudget();
    renderSwaps();
    bind();
  });
})();
