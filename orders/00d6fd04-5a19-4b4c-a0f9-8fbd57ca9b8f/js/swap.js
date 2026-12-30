(function () {
  'use strict';

  var D = window.Damside;
  var WETH = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  var USDC = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
  var QUOTER = '0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3';
  var ROUTER = '0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E';
  var QUOTE_SELECTOR = '0xc6a5026a';
  var SWAP_SELECTOR = '0x04e45aaf';
  var FEE = 3000;
  var SEPOLIA_CHAIN_HEX = '0xaa36a7';
  var SEPOLIA_CHAIN_DEC = 11155111n;
  var MIN_ETH_WEI = 100000000000000n; // 0.0001
  var GAS_RESERVE_WEI = 2000000000000000n; // 0.002
  var RPC_A = 'https://ethereum-sepolia-rpc.publicnode.com';
  var RPC_B = 'https://rpc.sepolia.ethpandaops.io';

  var state = {
    comparison: null,
    reviewed: null,
    busy: false
  };

  function $(id) { return document.getElementById(id); }

  function pad32(hexNo0x) {
    hexNo0x = String(hexNo0x || '').replace(/^0x/, '');
    if (hexNo0x.length > 64) throw new Error('Value too large');
    return hexNo0x.padStart(64, '0');
  }

  function encAddress(addr) {
    return pad32(String(addr).toLowerCase().replace(/^0x/, ''));
  }

  function encUint(value) {
    var n = typeof value === 'bigint' ? value : BigInt(value);
    if (n < 0n) throw new Error('Negative uint');
    return pad32(n.toString(16));
  }

  function encodeQuoteExactInputSingle(amountIn) {
    // (address tokenIn,address tokenOut,uint256 amountIn,uint24 fee,uint160 sqrtPriceLimitX96)
    return QUOTE_SELECTOR + encAddress(WETH) + encAddress(USDC) + encUint(amountIn) + encUint(FEE) + encUint(0);
  }

  function encodeExactInputSingle(recipient, amountIn, amountOutMinimum) {
    // (address tokenIn,address tokenOut,uint24 fee,address recipient,uint256 amountIn,uint256 amountOutMinimum,uint160 sqrtPriceLimitX96)
    return SWAP_SELECTOR + encAddress(WETH) + encAddress(USDC) + encUint(FEE) + encAddress(recipient) + encUint(amountIn) + encUint(amountOutMinimum) + encUint(0);
  }

  function decodeUintWord(hex, wordIndex) {
    var h = String(hex || '').replace(/^0x/, '');
    var start = wordIndex * 64;
    var chunk = h.slice(start, start + 64);
    if (!chunk) return 0n;
    return BigInt('0x' + chunk);
  }

  function toHexQuantity(value) {
    var n = typeof value === 'bigint' ? value : BigInt(value);
    return '0x' + n.toString(16);
  }

  function setSwapStatus(message, type) {
    var el = $('swap-status');
    if (el) {
      el.textContent = message;
      el.setAttribute('data-status-type', type || 'info');
    }
    if (D && D.setStatus) D.setStatus(message, type || 'info');
  }

  function showError(message, retryFn) {
    setSwapStatus(message, 'error');
    var box = $('swap-error');
    if (!box) return;
    box.innerHTML = '';
    var p = document.createElement('div');
    p.className = 'error-state';
    p.textContent = message;
    box.appendChild(p);
    if (retryFn) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'secondary retry-button';
      btn.textContent = 'Retry';
      btn.addEventListener('click', function () { retryFn(); });
      box.appendChild(btn);
    }
  }

  function clearError() {
    var box = $('swap-error');
    if (box) box.innerHTML = '';
  }

  function getInputs() {
    var amountEl = $('swap-amount');
    var slippageEl = $('swap-slippage');
    var maxDisEl = $('swap-max-disagreement');
    var amountText = amountEl ? amountEl.value.trim() : '';
    var slippageBps = slippageEl ? Number(slippageEl.value) : 50;
    var maxDisBps = maxDisEl ? Number(maxDisEl.value) : 30;
    return { amountText: amountText, slippageBps: slippageBps, maxDisBps: maxDisBps };
  }

  function validateInputs(inputs) {
    if (!inputs.amountText) throw new Error('Enter an ETH amount.');
    var amountWei;
    try { amountWei = D.parseUnits(inputs.amountText, 18); } catch (e) { throw new Error('Enter a valid ETH amount with up to 18 decimals.'); }
    if (amountWei < MIN_ETH_WEI) throw new Error('Amount must be at least 0.0001 ETH.');
    if (!Number.isInteger(inputs.slippageBps) || inputs.slippageBps < 0 || inputs.slippageBps > 500) {
      throw new Error('Slippage must be an integer between 0 and 500 bps.');
    }
    if (!Number.isInteger(inputs.maxDisBps) || inputs.maxDisBps < 0 || inputs.maxDisBps > 200) {
      throw new Error('Maximum provider disagreement must be an integer between 0 and 200 bps.');
    }
    return amountWei;
  }

  function checkBalance(amountWei) {
    if (!D.state.connected || !D.state.account || !D.state.provider) {
      return Promise.resolve({ ok: false, reason: 'Connect a wallet on Sepolia to send. Balance check skipped for read-only comparison.' });
    }
    if (D.state.chainId !== SEPOLIA_CHAIN_HEX) {
      return Promise.resolve({ ok: false, reason: 'Switch to Sepolia (chain 11155111) before sending.' });
    }
    return D.getBalance(D.state.account).then(function (bal) {
      var max = bal > GAS_RESERVE_WEI ? (bal - GAS_RESERVE_WEI) : 0n;
      if (amountWei > max) {
        return { ok: false, reason: 'Amount exceeds balance minus 0.002 ETH gas reserve. Available to swap: ' + D.formatUnits(max, 18) + ' ETH.' };
      }
      return { ok: true, balance: bal };
    });
  }

  function fetchQuote(url, amountWei) {
    var calldata = encodeQuoteExactInputSingle(amountWei);
    var chainPromise = D.rpcRequest(url, 'eth_chainId', [], 8000);
    var blockPromise = D.rpcRequest(url, 'eth_blockNumber', [], 8000);
    var quotePromise = D.rpcRequest(url, 'eth_call', [{ to: QUOTER, data: calldata }, 'latest'], 8000);
    return Promise.all([chainPromise, blockPromise, quotePromise]).then(function (results) {
      var chainIdHex = String(results[0]);
      var blockHex = String(results[1]);
      var quoteHex = String(results[2]);
      var chainId = BigInt(chainIdHex);
      if (chainId !== SEPOLIA_CHAIN_DEC) {
        throw new Error('Provider ' + url + ' reported chain ID ' + chainId.toString() + ', expected 11155111.');
      }
      var blockNumber = BigInt(blockHex);
      var quote = decodeUintWord(quoteHex, 0);
      return { url: url, chainId: chainIdHex, blockNumber: blockNumber, blockHex: blockHex, quote: quote, quoteHex: quoteHex };
    });
  }

  function renderChart(qA, qB) {
    var svg = $('quote-chart');
    if (!svg) return;
    var max = qA > qB ? qA : qB;
    if (max === 0n) max = 1n;
    var aH = Number((qA * 140n) / max);
    var bH = Number((qB * 140n) / max);
    var aY = 170 - aH;
    var bY = 170 - bH;
    var aLabel = D.formatUnits(qA, 6);
    var bLabel = D.formatUnits(qB, 6);
    svg.innerHTML = '';
    function el(name, attrs, text) {
      var n = document.createElementNS('http://www.w3.org/2000/svg', name);
      Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
      if (text) n.textContent = text;
      svg.appendChild(n);
      return n;
    }
    el('rect', { x: '0', y: '0', width: '520', height: '220', fill: '#FFFDF7', rx: '10' });
    el('text', { x: '20', y: '24', fill: '#0B3040', 'font-size': '14', 'font-family': 'sans-serif', 'font-weight': '700' }, 'Paired quote comparison (USDC out)');
    el('rect', { x: '90', y: String(aY), width: '90', height: String(aH), fill: '#1F6F8B', rx: '4' });
    el('rect', { x: '300', y: String(bY), width: '90', height: String(bH), fill: '#854D0E', rx: '4' });
    el('text', { x: '135', y: '195', 'text-anchor': 'middle', fill: '#17252A', 'font-size': '12', 'font-family': 'sans-serif' }, 'PublicNode');
    el('text', { x: '345', y: '195', 'text-anchor': 'middle', fill: '#17252A', 'font-size': '12', 'font-family': 'sans-serif' }, 'ethpandaops');
    el('text', { x: '135', y: String(Math.max(20, aY - 8)), 'text-anchor': 'middle', fill: '#0B3040', 'font-size': '11', 'font-family': 'sans-serif' }, aLabel + ' USDC');
    el('text', { x: '345', y: String(Math.max(20, bY - 8)), 'text-anchor': 'middle', fill: '#0B3040', 'font-size': '11', 'font-family': 'sans-serif' }, bLabel + ' USDC');
  }

  function renderComparison(comp) {
    var a = comp.quotes[0];
    var b = comp.quotes[1];
    var qa = $('quote-a');
    var qb = $('quote-b');
    var ba = $('block-a');
    var bb = $('block-b');
    var minEl = $('amount-out-min');
    var disEl = $('quote-disagreement');
    if (qa) qa.textContent = D.formatUnits(a.quote, 6) + ' USDC';
    if (qb) qb.textContent = D.formatUnits(b.quote, 6) + ' USDC';
    if (ba) ba.textContent = a.blockNumber.toString();
    if (bb) bb.textContent = b.blockNumber.toString();
    if (minEl) minEl.textContent = D.formatUnits(comp.amountOutMinimum, 6) + ' USDC';
    if (disEl) disEl.textContent = comp.disagreementBps.toString() + ' bps';
    renderChart(a.quote, b.quote);
  }

  function clearComparison() {
    state.comparison = null;
    state.reviewed = null;
    var ids = ['quote-a', 'quote-b', 'block-a', 'block-b', 'amount-out-min', 'quote-disagreement'];
    ids.forEach(function (id) { var el = $(id); if (el) el.textContent = '-'; });
    var svg = $('quote-chart');
    if (svg) svg.innerHTML = '';
    var reviewBox = $('review-summary');
    if (reviewBox) reviewBox.textContent = 'No comparison reviewed yet.';
  }

  function compareProviders() {
    clearError();
    var inputs;
    var amountWei;
    try {
      inputs = getInputs();
      amountWei = validateInputs(inputs);
    } catch (e) {
      showError(e.message || 'Invalid input.', null);
      return Promise.reject(e);
    }
    setSwapStatus('Comparing quotes from two Sepolia providers...', 'info');
    state.busy = true;
    return Promise.all([fetchQuote(RPC_A, amountWei), fetchQuote(RPC_B, amountWei)]).then(function (quotes) {
      var a = quotes[0];
      var b = quotes[1];
      var blockDiff = a.blockNumber > b.blockNumber ? (a.blockNumber - b.blockNumber) : (b.blockNumber - a.blockNumber);
      if (blockDiff > 3n) {
        throw new Error('Provider block numbers differ by ' + blockDiff.toString() + ' blocks (max allowed 3). One provider may be behind. Swap blocked.');
      }
      var higher = a.quote > b.quote ? a.quote : b.quote;
      if (higher === 0n) throw new Error('Both providers returned a zero quote. Swap blocked.');
      var diff = a.quote > b.quote ? (a.quote - b.quote) : (b.quote - a.quote);
      var disagreementBps = (diff * 10000n) / higher;
      if (disagreementBps > BigInt(inputs.maxDisBps)) {
        throw new Error('Provider disagreement is ' + disagreementBps.toString() + ' bps, above your maximum of ' + inputs.maxDisBps + ' bps. Swap blocked.');
      }
      var lower = a.quote < b.quote ? a.quote : b.quote;
      var amountOutMinimum = (lower * BigInt(10000 - inputs.slippageBps)) / 10000n;
      var comp = {
        amountInWei: amountWei,
        amountText: inputs.amountText,
        slippageBps: inputs.slippageBps,
        maxDisBps: inputs.maxDisBps,
        quotes: [a, b],
        blockDiff: blockDiff,
        disagreementBps: disagreementBps,
        lowerQuote: lower,
        amountOutMinimum: amountOutMinimum,
        checkedAt: new Date().toISOString()
      };
      state.comparison = comp;
      state.reviewed = null;
      renderComparison(comp);
      setSwapStatus('Quotes compared. Lower quote sets amountOutMinimum. Review before sending.', 'success');
      return comp;
    }).catch(function (err) {
      state.comparison = null;
      state.reviewed = null;
      renderComparisonFallback();
      var msg = err && err.message ? err.message : 'Quote comparison failed.';
      if (/abort/i.test(msg)) msg = 'A provider request timed out after 8 seconds. ' + msg;
      showError(msg + ' Swap blocked; no single-provider quote was used.', compareProviders);
      throw err;
    }).finally(function () { state.busy = false; });
  }

  function renderComparisonFallback() {
    var qa = $('quote-a');
    var qb = $('quote-b');
    var ba = $('block-a');
    var bb = $('block-b');
    if (qa) qa.textContent = 'Unavailable';
    if (qb) qb.textContent = 'Unavailable';
    if (ba) ba.textContent = '-';
    if (bb) bb.textContent = '-';
    var svg = $('quote-chart');
    if (svg) svg.innerHTML = '';
  }

  function buildReviewDetails(comp, recipient) {
    var a = comp.quotes[0];
    var b = comp.quotes[1];
    var calldata = encodeExactInputSingle(recipient, comp.amountInWei, comp.amountOutMinimum);
    return {
      action: 'Swap Sepolia ETH for USDC (exactInputSingle)',
      network: 'Sepolia (11155111)',
      router: ROUTER,
      tokenIn: WETH + ' (WETH)',
      tokenOut: USDC + ' (USDC)',
      fee: String(FEE),
      recipient: recipient,
      amountIn: D.formatUnits(comp.amountInWei, 18) + ' ETH',
      amountInWei: comp.amountInWei.toString(),
      quotePublicNode: D.formatUnits(a.quote, 6) + ' USDC (block ' + a.blockNumber.toString() + ')',
      quoteEthpandaops: D.formatUnits(b.quote, 6) + ' USDC (block ' + b.blockNumber.toString() + ')',
      disagreementBps: comp.disagreementBps.toString(),
      slippageBps: String(comp.slippageBps),
      amountOutMinimum: D.formatUnits(comp.amountOutMinimum, 6) + ' USDC',
      amountOutMinimumRaw: comp.amountOutMinimum.toString(),
      value: toHexQuantity(comp.amountInWei),
      calldata: calldata
    };
  }

  function reviewSwap() {
    clearError();
    if (!state.comparison) {
      showError('Compare providers first. No swap can be reviewed without a paired quote check.', null);
      return Promise.resolve(false);
    }
    if (!D.state.connected || !D.state.account) {
      showError('Connect a wallet on Sepolia before reviewing a send.', null);
      return Promise.resolve(false);
    }
    if (D.state.chainId !== SEPOLIA_CHAIN_HEX) {
      showError('Switch to Sepolia before reviewing a send.', null);
      return Promise.resolve(false);
    }
    var inputs;
    var amountWei;
    try {
      inputs = getInputs();
      amountWei = validateInputs(inputs);
    } catch (e) {
      showError(e.message, null);
      return Promise.resolve(false);
    }
    if (amountWei !== state.comparison.amountInWei || inputs.slippageBps !== state.comparison.slippageBps || inputs.maxDisBps !== state.comparison.maxDisBps) {
      showError('Inputs changed after comparison. Compare providers again before review.', null);
      return Promise.resolve(false);
    }
    return checkBalance(amountWei).then(function (balCheck) {
      if (!balCheck.ok) throw new Error(balCheck.reason);
      var details = buildReviewDetails(state.comparison, D.state.account);
      return D.reviewTransaction(details).then(function (ok) {
        if (!ok) {
          setSwapStatus('Swap review cancelled.', 'info');
          return false;
        }
        state.reviewed = {
          comparison: state.comparison,
          recipient: D.state.account,
          amountOutMinimum: state.comparison.amountOutMinimum,
          calldata: details.calldata,
          reviewedAt: new Date().toISOString()
        };
        var reviewBox = $('review-summary');
        if (reviewBox) {
          reviewBox.textContent = 'Reviewed: ' + D.formatUnits(state.reviewed.comparison.amountInWei, 18) + ' ETH for min ' + D.formatUnits(state.reviewed.amountOutMinimum, 6) + ' USDC (slippage ' + state.reviewed.comparison.slippageBps + ' bps). Re-check runs before sending.';
        }
        setSwapStatus('Swap reviewed. You can send; a fresh paired quote check will run first.', 'success');
        return true;
      });
    }).catch(function (e) {
      showError(e && e.message ? e.message : 'Review failed.', null);
      return false;
    });
  }

  function storeHistory(entry) {
    if (!D || !D.storage || !D.storage.json || !D.storage.setJson) return;
    var list = D.storage.json('swapHistory', []);
    if (!Array.isArray(list)) list = [];
    list.unshift(entry);
    if (list.length > 20) list = list.slice(0, 20);
    D.storage.setJson('swapHistory', list);
    renderHistory();
  }

  function renderHistory() {
    var el = $('swap-history');
    if (!el) return;
    var list = (D && D.storage && D.storage.json) ? D.storage.json('swapHistory', []) : [];
    if (!Array.isArray(list) || list.length === 0) {
      el.innerHTML = '<li class="empty-state">No swap transactions yet.</li>';
      return;
    }
    el.innerHTML = '';
    list.forEach(function (item) {
      var li = document.createElement('li');
      var text = document.createElement('div');
      text.textContent = (item.time || '') + ' ' + (item.status || '') + ' ' + (item.amountEth || '') + ' ETH -> min ' + (item.minUsdc || '') + ' USDC';
      li.appendChild(text);
      if (item.hash) {
        var hash = document.createElement('div');
        hash.className = 'mono';
        hash.textContent = item.hash;
        li.appendChild(hash);
        var copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'secondary';
        copyBtn.textContent = 'Copy tx hash';
        copyBtn.setAttribute('data-copy-hash', item.hash);
        li.appendChild(copyBtn);
      }
      el.appendChild(li);
    });
  }

  function sendSwap() {
    clearError();
    if (!state.reviewed) {
      showError('Review the swap first. A paired quote check and review are required before sending.', null);
      return Promise.resolve(null);
    }
    if (!D.state.connected || !D.state.account || !D.state.provider) {
      showError('Connect a wallet on Sepolia before sending.', null);
      return Promise.resolve(null);
    }
    if (D.state.chainId !== SEPOLIA_CHAIN_HEX) {
      showError('Switch to Sepolia before sending.', null);
      return Promise.resolve(null);
    }
    var inputs;
    var amountWei;
    try {
      inputs = getInputs();
      amountWei = validateInputs(inputs);
    } catch (e) {
      showError(e.message, null);
      return Promise.resolve(null);
    }
    var reviewed = state.reviewed;
    if (amountWei !== reviewed.comparison.amountInWei || inputs.slippageBps !== reviewed.comparison.slippageBps || inputs.maxDisBps !== reviewed.comparison.maxDisBps) {
      showError('Inputs changed after review. Compare and review again.', null);
      return Promise.resolve(null);
    }
    if (D.state.account.toLowerCase() !== reviewed.recipient.toLowerCase()) {
      showError('Connected account changed. Review the swap again.', null);
      return Promise.resolve(null);
    }
    setSwapStatus('Running fresh paired quote check before sending...', 'info');
    return compareProviders().then(function (fresh) {
      // compareProviders updates state.comparison; retain reviewed minimum as required.
      if (fresh.lowerQuote < reviewed.amountOutMinimum) {
        state.reviewed = null;
        throw new Error('Fresh lower quote (' + D.formatUnits(fresh.lowerQuote, 6) + ' USDC) is below the reviewed minimum (' + D.formatUnits(reviewed.amountOutMinimum, 6) + ' USDC). Swap stopped. Review again.');
      }
      // Re-check block diff/disagreement already enforced by compareProviders. Also ensure no failure.
      return checkBalance(amountWei).then(function (balCheck) {
        if (!balCheck.ok) throw new Error(balCheck.reason);
        var calldata = encodeExactInputSingle(reviewed.recipient, amountWei, reviewed.amountOutMinimum);
        var tx = {
          from: reviewed.recipient,
          to: ROUTER,
          data: calldata,
          value: toHexQuantity(amountWei)
        };
        setSwapStatus('Submitting swap transaction to wallet...', 'info');
        return D.state.provider.request({ method: 'eth_sendTransaction', params: [tx] }).then(function (hash) {
          setSwapStatus('Transaction submitted: ' + hash + '. Waiting for confirmation...', 'info');
          var entry = {
            time: new Date().toISOString(),
            hash: hash,
            status: 'pending',
            amountEth: D.formatUnits(amountWei, 18),
            minUsdc: D.formatUnits(reviewed.amountOutMinimum, 6)
          };
          storeHistory(entry);
          D.pollReceipt(hash, function (status, message) {
            setSwapStatus(message, status === 'confirmed' ? 'success' : (status === 'reverted' ? 'error' : 'info'));
            updateHistoryStatus(hash, status);
          });
          // Clear reviewed state after submission to avoid accidental duplicate sends with stale review.
          state.reviewed = null;
          var reviewBox = $('review-summary');
          if (reviewBox) reviewBox.textContent = 'Transaction submitted. Compare and review again before another swap.';
          return hash;
        });
      });
    }).catch(function (e) {
      var msg = e && e.message ? e.message : 'Swap failed.';
      showError(msg, null);
      return null;
    });
  }

  function updateHistoryStatus(hash, status) {
    if (!D || !D.storage || !D.storage.json || !D.storage.setJson) return;
    var list = D.storage.json('swapHistory', []);
    if (!Array.isArray(list)) return;
    for (var i = 0; i < list.length; i++) {
      if (list[i].hash === hash) { list[i].status = status; break; }
    }
    D.storage.setJson('swapHistory', list);
    renderHistory();
  }

  function bindInputClear() {
    ['swap-amount', 'swap-slippage', 'swap-max-disagreement'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('input', function () {
        clearComparison();
        clearError();
        setSwapStatus('Inputs changed. Compare providers again before reviewing or sending.', 'info');
      });
    });
  }

  function bindActions() {
    var compareBtn = $('compare-providers');
    if (compareBtn) compareBtn.addEventListener('click', function () { compareProviders().catch(function () {}); });
    var reviewBtn = $('review-swap');
    if (reviewBtn) reviewBtn.addEventListener('click', function () { reviewSwap(); });
    var sendBtn = $('send-swap');
    if (sendBtn) sendBtn.addEventListener('click', function () { sendSwap(); });
    var historyEl = $('swap-history');
    if (historyEl) {
      historyEl.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-copy-hash]') : null;
        if (!btn) return;
        var hash = btn.getAttribute('data-copy-hash');
        if (!hash) return;
        D.copyText(hash).then(function () { D.toast('Transaction hash copied.', 'success'); }).catch(function () { D.toast('Copy failed.', 'error'); });
      });
    }
  }

  function initSwap() {
    bindInputClear();
    bindActions();
    renderHistory();
    clearComparison();
    var net = $('swap-network');
    if (net) net.textContent = 'Sepolia (11155111) via PublicNode + ethpandaops';
    setSwapStatus('Enter an amount and compare providers. Sending requires a connected Sepolia wallet.', 'info');
  }

  window.DamsideSwap = {
    initSwap: initSwap,
    compareProviders: compareProviders,
    reviewSwap: reviewSwap,
    sendSwap: sendSwap
  };
})();
