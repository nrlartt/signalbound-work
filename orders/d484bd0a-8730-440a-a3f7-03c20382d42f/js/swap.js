(function () {
  'use strict';
  var Burin = window.Burin || {};
  var amountInput = document.getElementById('swap-amount');
  var slippageInput = document.getElementById('slippage');
  var lagInput = document.getElementById('lag-limit');
  var checkButton = document.getElementById('check-finality');
  var swapButton = document.getElementById('swap-action');
  var latestEl = document.getElementById('latest-block');
  var finalizedEl = document.getElementById('finalized-block');
  var lagEl = document.getElementById('finality-lag');
  var chartEl = document.getElementById('lag-chart');
  var quoteEl = document.getElementById('quote');
  var minOutEl = document.getElementById('minimum-output');
  var statusEl = document.getElementById('swap-status');
  var reviewEl = document.getElementById('swap-review');
  var receiptEl = document.getElementById('swap-receipt');
  var activityEl = document.getElementById('swap-activity');

  var state = {
    amount: '',
    slippage: 50,
    lagLimit: 96,
    quoted: null,
    minOut: null,
    latest: null,
    finalized: null,
    lag: null,
    valid: false,
    token: 0,
    refreshTimer: null,
    sending: false,
    reviewTx: null
  };

  function money(value, decimals) { return Burin.units.format(value, decimals); }
  function clearTimer() { if (state.refreshTimer) { clearTimeout(state.refreshTimer); state.refreshTimer = null; } }
  function invalidate() {
    state.valid = false;
    state.quoted = null;
    state.minOut = null;
    state.latest = null;
    state.finalized = null;
    state.lag = null;
    state.reviewTx = null;
    clearTimer();
    if (latestEl) latestEl.textContent = '—';
    if (finalizedEl) finalizedEl.textContent = '—';
    if (lagEl) lagEl.textContent = '—';
    if (quoteEl) quoteEl.textContent = '—';
    if (minOutEl) minOutEl.textContent = '—';
    if (chartEl) chartEl.innerHTML = '';
    if (reviewEl) reviewEl.innerHTML = '';
    updateSwapButton();
  }

  function readInputs() {
    state.amount = amountInput ? amountInput.value.trim() : '';
    var slip = slippageInput ? parseInt(slippageInput.value, 10) : 50;
    if (!Number.isFinite(slip) || slip < 0 || slip > 500) slip = 50;
    state.slippage = slip;
    var lag = lagInput ? parseInt(lagInput.value, 10) : 96;
    if (!Number.isFinite(lag) || lag < 32 || lag > 200) lag = 96;
    state.lagLimit = lag;
    Burin.store.set('burin.lag', lag);
    var homeLag = document.getElementById('saved-lag');
    if (homeLag) homeLag.textContent = lag + ' blocks';
  }

  function updateSwapButton() {
    if (!swapButton) return;
    var wallet = Burin.wallet.getState();
    var amountCheck = Burin.units.validateAmount(state.amount, wallet.connected ? (wallet.ethBalance ? BigInt(wallet.ethBalance) : null) : null);
    var ok = state.valid && !!state.quoted && !!state.minOut && amountCheck.ok && wallet.connected && state.lag !== null && state.lag <= state.lagLimit;
    swapButton.disabled = !ok || state.sending;
  }

  function drawChart() {
    if (!chartEl) return;
    var lag = state.lag || 0;
    var limit = state.lagLimit || 96;
    var max = Math.max(lag, limit, 1);
    var width = 280;
    var lagWidth = Math.round((lag / max) * width);
    var limitX = 20 + Math.round((limit / max) * width);
    chartEl.innerHTML = '';
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 320 80');
    svg.setAttribute('class', 'diagram');
    var base = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    base.setAttribute('x', '20'); base.setAttribute('y', '30'); base.setAttribute('width', '280'); base.setAttribute('height', '16'); base.setAttribute('fill', '#F3E7D3'); base.setAttribute('stroke', '#D6C7A8');
    svg.appendChild(base);
    var bar = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bar.setAttribute('x', '20'); bar.setAttribute('y', '30'); bar.setAttribute('width', String(lagWidth)); bar.setAttribute('height', '16'); bar.setAttribute('fill', lag > limit ? '#9F1239' : '#0F766E');
    svg.appendChild(bar);
    var marker = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    marker.setAttribute('x1', String(limitX)); marker.setAttribute('y1', '22'); marker.setAttribute('x2', String(limitX)); marker.setAttribute('y2', '54'); marker.setAttribute('stroke', '#9A4D2E'); marker.setAttribute('stroke-width', '3');
    svg.appendChild(marker);
    var text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', '20'); text.setAttribute('y', '70'); text.setAttribute('font-size', '11'); text.setAttribute('fill', '#475569');
    text.textContent = 'lag ' + lag + ' / limit ' + limit;
    svg.appendChild(text);
    chartEl.appendChild(svg);
  }

  async function quote(amountText) {
    var wallet = Burin.wallet.getState();
    var check = Burin.units.validateAmount(amountText, wallet.connected ? (wallet.ethBalance ? BigInt(wallet.ethBalance) : null) : null);
    if (!check.ok) throw new Error(check.message);
    var amountIn = check.value;
    var data = Burin.abi.encode('0xc6a5026a', [
      Burin.abi.address(Burin.config.weth.address),
      Burin.abi.address(Burin.config.usdc.address),
      Burin.abi.word(amountIn),
      Burin.abi.word(3000),
      Burin.abi.word(0)
    ]);
    var result = await Burin.rpc.request('eth_call', [{ to: Burin.config.quoterV2, data: data }, 'latest'], Burin.config.sepolia.rpc);
    if (!result || result === '0x') throw new Error('Quote unavailable');
    var hex = result.slice(2);
    var quoted = BigInt('0x' + hex.slice(0, 64));
    return quoted;
  }

  function buildTransaction(snapshot) {
    snapshot = snapshot || state;
    var wallet = Burin.wallet.getState();
    if (!wallet.connected || !wallet.account) throw new Error('Wallet not connected');
    var amountCheck = Burin.units.validateAmount(state.amount, wallet.ethBalance ? BigInt(wallet.ethBalance) : null);
    if (!amountCheck.ok) throw new Error(amountCheck.message);
    if (!state.quoted || !state.minOut) throw new Error('No valid quote');
    var amountIn = amountCheck.value;
    var minOut = state.minOut;
    var data = Burin.abi.encode('0x04e45aaf', [
      Burin.abi.address(Burin.config.weth.address),
      Burin.abi.address(Burin.config.usdc.address),
      Burin.abi.word(3000),
      Burin.abi.address(wallet.account),
      Burin.abi.word(amountIn),
      Burin.abi.word(minOut),
      Burin.abi.word(0)
    ]);
    return {
      to: Burin.config.swapRouter02,
      data: data,
      value: Burin.units.hex(amountIn)
    };
  }

  async function checkFinality() {
    readInputs();
    var token = ++state.token;
    Burin.ui.status(statusEl, 'Checking finality...', 'loading');
    try {
      var latestHex = await Burin.rpc.request('eth_blockNumber', [], Burin.config.sepolia.rpc);
      if (token !== state.token) return;
      var finalizedBlock = await Burin.rpc.request('eth_getBlockByNumber', ['finalized', false], Burin.config.sepolia.rpc);
      if (token !== state.token) return;
      if (!finalizedBlock || !finalizedBlock.number) {
        state.valid = false;
        state.latest = null;
        state.finalized = null;
        state.lag = null;
        if (latestEl) latestEl.textContent = latestHex || '—';
        if (finalizedEl) finalizedEl.textContent = 'unavailable';
        if (lagEl) lagEl.textContent = '—';
        Burin.ui.status(statusEl, 'Finalized block unavailable.', 'error');
        updateSwapButton();
        return;
      }
      var latest = parseInt(latestHex, 16);
      var finalized = parseInt(finalizedBlock.number, 16);
      var lag = latest - finalized;
      state.latest = latest;
      state.finalized = finalized;
      state.lag = lag;
      if (latestEl) latestEl.textContent = latest;
      if (finalizedEl) finalizedEl.textContent = finalized;
      if (lagEl) lagEl.textContent = lag;
      drawChart();
      if (lag > state.lagLimit) {
        state.valid = false;
        state.quoted = null;
        state.minOut = null;
        if (quoteEl) quoteEl.textContent = '—';
        if (minOutEl) minOutEl.textContent = '—';
        Burin.ui.status(statusEl, 'Finality lag is above your limit.', 'error');
        updateSwapButton();
        return;
      }
      var quoted = await quote(state.amount);
      if (token !== state.token) return;
      state.quoted = quoted;
      state.minOut = (quoted * BigInt(10000 - state.slippage)) / BigInt(10000);
      if (quoteEl) quoteEl.textContent = money(state.quoted, Burin.config.usdc.decimals) + ' USDC';
      if (minOutEl) minOutEl.textContent = money(state.minOut, Burin.config.usdc.decimals) + ' USDC';
      state.valid = true;
      Burin.ui.status(statusEl, 'Finality and quote are valid.', 'success');
      updateSwapButton();
      scheduleRefresh();
    } catch (e) {
      if (token !== state.token) return;
      state.valid = false;
      Burin.ui.status(statusEl, e.message || 'Finality check failed', 'error', checkFinality);
      updateSwapButton();
    }
  }

  function scheduleRefresh() {
    clearTimer();
    state.refreshTimer = setTimeout(async function () {
      if (!state.valid) return;
      var token = state.token;
      try {
        var latestHex = await Burin.rpc.request('eth_blockNumber', [], Burin.config.sepolia.rpc);
        if (token !== state.token) return;
        var finalizedBlock = await Burin.rpc.request('eth_getBlockByNumber', ['finalized', false], Burin.config.sepolia.rpc);
        if (token !== state.token) return;
        if (!finalizedBlock || !finalizedBlock.number) {
          state.valid = false;
          if (finalizedEl) finalizedEl.textContent = 'unavailable';
          Burin.ui.status(statusEl, 'Finalized block unavailable.', 'error');
          updateSwapButton();
          return;
        }
        state.latest = parseInt(latestHex, 16);
        state.finalized = parseInt(finalizedBlock.number, 16);
        state.lag = state.latest - state.finalized;
        if (latestEl) latestEl.textContent = state.latest;
        if (finalizedEl) finalizedEl.textContent = state.finalized;
        if (lagEl) lagEl.textContent = state.lag;
        drawChart();
        if (state.lag > state.lagLimit) {
          state.valid = false;
          Burin.ui.status(statusEl, 'Finality lag is above your limit.', 'error');
        } else {
          Burin.ui.status(statusEl, 'Finality and quote are valid.', 'success');
        }
        updateSwapButton();
      } catch (e) {
        if (token !== state.token) return;
        Burin.ui.status(statusEl, e.message || 'Finality refresh failed', 'error');
      }
      if (state.valid) scheduleRefresh();
    }, 12000);
  }

  function review() {
    readInputs();
    if (!state.valid || !state.quoted || !state.minOut) {
      Burin.ui.status(statusEl, 'Check finality and quote first.', 'error');
      return;
    }
    var wallet = Burin.wallet.getState();
    if (!wallet.connected) {
      Burin.ui.status(statusEl, 'Connect a wallet first.', 'error');
      return;
    }
    var amountCheck = Burin.units.validateAmount(state.amount, wallet.ethBalance ? BigInt(wallet.ethBalance) : null);
    if (!amountCheck.ok) {
      Burin.ui.status(statusEl, amountCheck.message, 'error');
      return;
    }
    if (state.lag > state.lagLimit) {
      Burin.ui.status(statusEl, 'Finality lag is above your limit.', 'error');
      return;
    }
    var tx = buildTransaction();
    state.reviewTx = tx;
    Burin.tx.review(reviewEl, tx, [
      { label: 'Network', value: 'Sepolia' },
      { label: 'Recipient', value: wallet.account },
      { label: 'Value', value: state.amount + ' ETH' },
      { label: 'Operation', value: 'Swap WETH to USDC' },
      { label: 'Minimum output', value: money(state.minOut, Burin.config.usdc.decimals) + ' USDC' }
    ], async function onConfirm() {
      if (state.sending) return;
      state.sending = true;
      updateSwapButton();
      try {
        var latestHex = await Burin.rpc.request('eth_blockNumber', [], Burin.config.sepolia.rpc);
        var finalizedBlock = await Burin.rpc.request('eth_getBlockByNumber', ['finalized', false], Burin.config.sepolia.rpc);
        if (!finalizedBlock || !finalizedBlock.number) {
          Burin.ui.status(statusEl, 'Finalized block unavailable.', 'error');
          state.sending = false;
          updateSwapButton();
          return;
        }
        var lag = parseInt(latestHex, 16) - parseInt(finalizedBlock.number, 16);
        if (lag > state.lagLimit) {
          state.valid = false;
          Burin.ui.status(statusEl, 'Finality lag is above your limit.', 'error');
          state.sending = false;
          updateSwapButton();
          return;
        }
        var hash = await Burin.wallet.send(state.reviewTx);
        Burin.tx.track(hash, 'Swap ETH to USDC', Burin.wallet.getState().account, receiptEl);
        Burin.tx.renderActivity(activityEl, 'Swap ETH to USDC');
      } catch (e) {
        Burin.ui.status(receiptEl, e.message || 'Transaction failed', 'error');
      } finally {
        state.sending = false;
        updateSwapButton();
      }
    }, function onCancel() {
      if (reviewEl) reviewEl.innerHTML = '';
      state.reviewTx = null;
    });
  }

  function refreshLag() {
    if (state.valid) scheduleRefresh();
  }

  function init() {
    var savedLag = Burin.store.get('burin.lag', 96);
    if (typeof savedLag === 'number' && savedLag >= 32 && savedLag <= 200) state.lagLimit = savedLag;
    if (lagInput) lagInput.value = state.lagLimit;
    if (slippageInput && !slippageInput.value) slippageInput.value = '50';
    Burin.tx.renderActivity(activityEl, 'Swap ETH to USDC');
    if (checkButton) checkButton.addEventListener('click', checkFinality);
    if (swapButton) swapButton.addEventListener('click', review);
    [amountInput, slippageInput, lagInput].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', function () {
        readInputs();
        invalidate();
        Burin.ui.status(statusEl, 'Inputs changed. Check finality again.', 'info');
      });
      el.addEventListener('change', function () { readInputs(); });
    });
    Burin.wallet.subscribe(function (wallet) {
      readInputs();
      if (wallet.connected) {
        Burin.ui.status(statusEl, statusEl && statusEl.textContent ? statusEl.textContent : 'Wallet connected.', 'info');
      }
      invalidate();
      Burin.tx.renderActivity(activityEl, 'Swap ETH to USDC');
      updateSwapButton();
    });
    readInputs();
    updateSwapButton();
  }

  Burin.swap = {
    checkFinality: checkFinality,
    quote: quote,
    buildTransaction: buildTransaction,
    invalidate: invalidate,
    review: review,
    refreshLag: refreshLag
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.Burin = Burin;
})();
