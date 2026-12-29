(function () {
  'use strict';
  var RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
  var WETH = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  var USDC = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
  var POOL = '0x6Ce0896eAE6D4BD668fDe41BB784548fb8F59b50';
  var QUOTER = '0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3';
  var ROUTER = '0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E';
  var HISTORY_KEY = 'stirrup-swap-history';
  var state = { quote: null, counters: null, latest: null, polling: false, txHash: null, history: [] };
  var pollTimer = null;

  function S() { return window.Stirrup; }
  function setStatus(message) { if (S() && S().setStatus) S().setStatus(message, 'swap-status'); }
  function provider() { return S() ? S().getProvider() : null; }
  function account() { return S() ? S().getAccount() : null; }
  function toHexBigInt(value) { return '0x' + value.toString(16); }
  function padWord(value) { return value.toString(16).padStart(64, '0'); }
  function parseUnits(text, decimals) {
    var parts = String(text || '').trim().split('.');
    if (parts.length > 2) throw new Error('Invalid amount');
    var whole = parts[0] || '0';
    var frac = parts[1] || '';
    if (!/^\d+$/.test(whole) || (frac && !/^\d+$/.test(frac))) throw new Error('Invalid amount');
    if (frac.length > decimals) throw new Error('Too many decimals');
    frac = (frac + '0'.repeat(decimals)).slice(0, decimals);
    return BigInt(whole) * (10n ** BigInt(decimals)) + BigInt(frac || '0');
  }
  function formatUnits(value, decimals) {
    var s = value.toString();
    if (decimals === 0) return s;
    var pad = s.padStart(decimals + 1, '0');
    var i = pad.length - decimals;
    return pad.slice(0, i) + '.' + pad.slice(i).replace(/0+$/, '') || '0';
  }
  function rpc(method, params) { return S().fetchRpc(RPC, method, params, 8000); }
  function ethCall(to, data) { return rpc('eth_call', [{ to: to, data: data }, 'latest']); }
  function encodeCall(selector, words) { return selector + words.join(''); }
  function wordAddress(address) { return padWord(BigInt(address)); }
  function wordUint(value) { return padWord(BigInt(value)); }

  function readCounters() {
    var a = ethCall(POOL, '0xf3058399');
    var b = ethCall(POOL, '0x46141319');
    return Promise.all([a, b]).then(function (results) {
      return { c0: BigInt(results[0]), c1: BigInt(results[1]) };
    });
  }

  function updateCounterSvg(saved, current) {
    var c0 = document.getElementById('counter0');
    var c1 = document.getElementById('counter1');
    var d0 = document.getElementById('diff0');
    var d1 = document.getElementById('diff1');
    var st = document.getElementById('counter-state');
    if (c0) c0.textContent = current ? current.c0.toString() : '0';
    if (c1) c1.textContent = current ? current.c1.toString() : '0';
    var diff0 = saved && current ? current.c0 - saved.c0 : 0n;
    var diff1 = saved && current ? current.c1 - saved.c1 : 0n;
    if (d0) d0.textContent = 'difference: ' + diff0.toString();
    if (d1) d1.textContent = 'difference: ' + diff1.toString();
    if (st) st.textContent = (!saved || !current || (diff0 === 0n && diff1 === 0n)) ? 'Steady' : 'Changed';
  }

  function loadHistory() {
    try {
      var raw = window.localStorage.getItem(HISTORY_KEY);
      state.history = raw ? JSON.parse(raw) || [] : [];
    } catch (e) { state.history = []; }
    renderHistory();
  }
  function saveHistory() {
    try { window.localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history)); } catch (e) {}
  }
  function renderHistory() {
    var list = document.getElementById('swap-history');
    if (!list) return;
    list.innerHTML = '';
    if (!state.history.length) { var li = document.createElement('li'); li.textContent = 'No saved swaps yet.'; list.appendChild(li); return; }
    state.history.forEach(function (item) {
      var li = document.createElement('li');
      li.textContent = item.hash + ' - ' + item.amount + ' ETH';
      list.appendChild(li);
    });
  }

  function cancelQuote(reason) {
    state.quote = null; state.counters = null; state.latest = null; state.polling = false;
    if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
    var out = document.getElementById('swap-quote-output');
    if (out) out.textContent = reason || 'No active quote.';
    var send = document.getElementById('swap-send');
    if (send) send.disabled = true;
    updateCounterSvg(null, null);
    var reviewValue = document.getElementById('review-value');
    var reviewData = document.getElementById('review-data');
    if (reviewValue) reviewValue.textContent = '0 ETH';
    if (reviewData) reviewData.textContent = '0x';
  }

  function invalidateQuote(message) {
    cancelQuote(message || 'Quote invalidated.');
    setStatus(message || 'The pool traded after your quote. Get a new quote.');
  }

  function pollCounters() {
    if (!state.quote || !state.polling) return;
    readCounters().then(function (current) {
      state.latest = current;
      updateCounterSvg(state.counters, current);
      if (current.c0 !== state.counters.c0 || current.c1 !== state.counters.c1) {
        invalidateQuote('The pool traded after your quote. Get a new quote.');
        return;
      }
      pollTimer = setTimeout(pollCounters, 5000);
    }).catch(function () {
      var send = document.getElementById('swap-send');
      if (send) send.disabled = true;
      setStatus('Pool read failed. Sending disabled.');
      pollTimer = setTimeout(pollCounters, 5000);
    });
  }

  function getQuote() {
    var amountInput = document.getElementById('swap-amount');
    var slippageInput = document.getElementById('swap-slippage');
    var amountText = amountInput ? amountInput.value : '';
    var slippage = slippageInput ? parseInt(slippageInput.value, 10) : NaN;
    if (!amountText || isNaN(slippage) || slippage < 0 || slippage > 500) {
      setStatus('Enter a valid amount and slippage from 0 to 500 bps.');
      return;
    }
    var amountIn;
    try { amountIn = parseUnits(amountText, 18); } catch (e) { setStatus(e.message); return; }
    if (amountIn < 100000000000000n) { setStatus('Minimum amount is 0.0001 ETH.'); return; }
    var acct = account();
    if (!acct) { setStatus('Connect a wallet first.'); return; }
    rpc('eth_getBalance', [acct, 'latest']).then(function (result) {
      var balance = BigInt(result);
      var max = balance - 2000000000000000n;
      if (amountIn > max) { setStatus('Amount exceeds wallet balance minus 0.002 ETH.'); return; }
      setStatus('Reading pool counters...');
      var before;
      return readCounters().then(function (b) {
        before = b;
        var data = encodeCall('0xc6a5026a', [
          wordAddress(WETH), wordAddress(USDC), wordUint(amountIn), wordUint(3000), wordUint(0)
        ]);
        return ethCall(QUOTER, data);
      }).then(function (result) {
        var after;
        return readCounters().then(function (a) {
          after = a;
          if (before.c0 !== after.c0 || before.c1 !== after.c1) {
            setStatus('The pool traded during quoting. Get another quote.');
            updateCounterSvg(before, after);
            return;
          }
          var amountOut = BigInt('0x' + String(result).slice(2, 66));
          state.quote = { amountIn: amountIn, amountOut: amountOut, slippage: slippage };
          state.counters = after;
          state.latest = after;
          state.polling = true;
          updateCounterSvg(after, after);
          var out = document.getElementById('swap-quote-output');
          if (out) out.textContent = 'Quote: ' + formatUnits(amountOut, 6) + ' USDC for ' + formatUnits(amountIn, 18) + ' ETH';
          var minOut = amountOut * BigInt(10000 - slippage) / 10000n;
          var reviewValue = document.getElementById('review-value');
          var reviewData = document.getElementById('review-data');
          var calldata = encodeCall('0x04e45aaf', [
            wordAddress(WETH), wordAddress(USDC), wordUint(3000), wordAddress(acct), wordUint(amountIn), wordUint(minOut), wordUint(0)
          ]);
          if (reviewValue) reviewValue.textContent = formatUnits(amountIn, 18) + ' ETH';
          if (reviewData) reviewData.textContent = calldata;
          var send = document.getElementById('swap-send');
          if (send) send.disabled = false;
          setStatus('Quote saved. Pool counters are steady.');
          if (pollTimer) clearTimeout(pollTimer);
          pollTimer = setTimeout(pollCounters, 5000);
        });
      });
    }).catch(function (error) {
      setStatus(error && error.message ? error.message : 'Quote failed.');
    });
  }

  function sendSwap() {
    var acct = account();
    var q = state.quote;
    if (!acct || !q) { setStatus('Get a quote first.'); return; }
    setStatus('Rereading pool counters...');
    readCounters().then(function (current) {
      state.latest = current;
      updateCounterSvg(state.counters, current);
      if (current.c0 !== state.counters.c0 || current.c1 !== state.counters.c1) {
        invalidateQuote('The pool traded after your quote. Get a new quote.');
        return;
      }
      var minOut = q.amountOut * BigInt(10000 - q.slippage) / 10000n;
      var calldata = encodeCall('0x04e45aaf', [
        wordAddress(WETH), wordAddress(USDC), wordUint(3000), wordAddress(acct), wordUint(q.amountIn), wordUint(minOut), wordUint(0)
      ]);
      var p = provider();
      if (!p) { setStatus('No wallet available.'); return; }
      return p.request({
        method: 'eth_sendTransaction',
        params: [{ from: acct, to: ROUTER, value: toHexBigInt(q.amountIn), data: calldata }]
      }).then(function (hash) {
        state.txHash = hash;
        var hashNode = document.getElementById('swap-tx-hash');
        if (hashNode) hashNode.textContent = hash;
        var copy = document.getElementById('copy-tx');
        if (copy) copy.disabled = false;
        setStatus('Transaction submitted. Waiting for receipt...');
        waitForReceipt(hash);
      });
    }).catch(function (error) {
      setStatus(error && error.message ? error.message : 'Send failed.');
    });
  }

  function waitForReceipt(hash) {
    rpc('eth_getTransactionReceipt', [hash]).then(function (receipt) {
      if (!receipt) {
        setTimeout(function () { waitForReceipt(hash); }, 4000);
        return;
      }
      if (receipt.status === '0x1') {
        state.history.unshift({ hash: hash, amount: formatUnits(state.quote.amountIn, 18) });
        state.history = state.history.slice(0, 20);
        saveHistory();
        renderHistory();
        setStatus('Swap confirmed.');
      } else {
        setStatus('Swap failed on chain.');
      }
    }).catch(function () {
      setTimeout(function () { waitForReceipt(hash); }, 4000);
    });
  }

  function copyHash() {
    if (!state.txHash) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(state.txHash).catch(function () { fallbackCopy(state.txHash); });
    } else fallbackCopy(state.txHash);
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  function bindInputs() {
    var amount = document.getElementById('swap-amount');
    var slippage = document.getElementById('swap-slippage');
    if (amount) amount.addEventListener('input', function () { if (state.quote) cancelQuote('Quote cancelled.'); });
    if (slippage) slippage.addEventListener('input', function () { if (state.quote) cancelQuote('Quote cancelled.'); });
  }

  function init() {
    loadHistory();
    bindInputs();
    var quoteBtn = document.getElementById('swap-quote');
    var sendBtn = document.getElementById('swap-send');
    var copyBtn = document.getElementById('copy-tx');
    if (quoteBtn) quoteBtn.addEventListener('click', getQuote);
    if (sendBtn) sendBtn.addEventListener('click', sendSwap);
    if (copyBtn) copyBtn.addEventListener('click', copyHash);
    cancelQuote('No active quote.');
    if (S() && S().disableTransactionButtons) S().disableTransactionButtons(!account());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.Stirrup = window.Stirrup || {};
  window.Stirrup.swap = { getQuote: getQuote, sendSwap: sendSwap, cancelQuote: cancelQuote, getState: function () { return state; } };
})();
