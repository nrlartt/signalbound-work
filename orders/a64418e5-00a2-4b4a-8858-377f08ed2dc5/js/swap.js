(function () {
  'use strict';
  var B = window.Barwood;
  var WETH = '0xfff9976782d46cc05630d1f6ebab18b2324d6b14';
  var USDC = '0x1c7d4b196cb0c7b01d743fbc6116a902379c7238';
  var QUOTER = '0xed1f6473345f45b75f8179591dd5ba1888cf2fb3';
  var ROUTER = '0x3bfa4769fb09eefc5a80d6e87c3b9c650f7ae48e';
  var state = { quote: null, snapshot: null, txHash: null, polling: null };

  function $(id) { return document.getElementById(id); }
  function setStatus(m) { var n = $('swap-status') || $('status'); if (n) n.textContent = m; }
  function padWord(v) { return v.toString(16).padStart(64, '0'); }
  function addrWord(a) { return a.toLowerCase().replace(/^0x/, '').padStart(64, '0'); }
  function parseEth(s) {
    s = String(s || '').trim();
    if (!/^\d+(\.\d+)?$/.test(s)) return null;
    var parts = s.split('.');
    var whole = parts[0];
    var frac = (parts[1] || '').padEnd(18, '0').slice(0, 18);
    if ((parts[1] || '').length > 18) return null;
    return BigInt(whole + frac);
  }
  function quoteCallData(amountIn) {
    return '0xc6a5026a' + addrWord(WETH) + addrWord(USDC) + padWord(amountIn) + padWord(3000) + padWord(0);
  }
  function routerCallData(p) {
    return '0x04e45aaf' + addrWord(WETH) + addrWord(USDC) + padWord(3000) + addrWord(p.recipient) + padWord(p.amountIn) + padWord(p.amountOutMinimum) + padWord(0);
  }
  function drawNonces(recorded, current) {
    var svg = $('nonce-comparison');
    if (!svg) return;
    svg.innerHTML = '';
    function bar(x, label, value, color) {
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      var r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      r.setAttribute('x', x); r.setAttribute('y', 20); r.setAttribute('width', 90); r.setAttribute('height', 40); r.setAttribute('fill', color); r.setAttribute('rx', 6);
      var t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', x + 45); t.setAttribute('y', 45); t.setAttribute('text-anchor', 'middle'); t.setAttribute('fill', '#fff'); t.textContent = String(value);
      var l = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      l.setAttribute('x', x + 45); l.setAttribute('y', 80); l.setAttribute('text-anchor', 'middle'); l.setAttribute('fill', '#1F2937'); l.textContent = label;
      g.appendChild(r); g.appendChild(t); g.appendChild(l); svg.appendChild(g);
    }
    bar(10, 'Recorded', recorded, '#8A5A2B');
    bar(140, 'Current', current, recorded === current ? '#115E59' : '#9F1239');
  }
  function getBalance() {
    var acct = B.wallet.account;
    if (!acct) return Promise.resolve(null);
    return B.rpcCall('eth_getBalance', [acct, 'latest']).then(function (b) { return BigInt(b); });
  }
  function fetchQuote() {
    var amount = parseEth($('eth-amount').value);
    if (amount === null) { setStatus('Enter a valid ETH amount.'); return Promise.reject(new Error('bad amount')); }
    if (amount < 100000000000000n) { setStatus('Minimum swap amount is 0.0001 ETH.'); return Promise.reject(new Error('min')); }
    return getBalance().then(function (bal) {
      if (bal !== null && amount > bal - 2000000000000000n) { setStatus('Amount must leave at least 0.002 ETH for gas.'); throw new Error('max'); }
      return B.rpcCall('eth_call', [{ to: QUOTER, data: quoteCallData(amount) }, 'latest']);
    }).then(function (res) {
      var quote = BigInt('0x' + String(res).replace(/^0x/, '').slice(0, 64));
      state.quote = { amountIn: amount, amountOut: quote };
      $('quote-output').textContent = quote.toString() + ' USDC units';
      return state.quote;
    });
  }
  function snapshotCounts(acct) {
    return Promise.all([
      B.rpcCall('eth_getTransactionCount', [acct, 'latest']),
      B.rpcCall('eth_getTransactionCount', [acct, 'pending'])
    ]);
  }
  function takeSnapshot() {
    var acct = B.wallet.account;
    var chain = B.wallet.chainId;
    if (!acct) {
      return fetchQuote().then(function () {
        state.snapshot = { account: null, chain: null, count: '0', preview: true };
        $('snapshot-account').textContent = 'Preview';
        $('snapshot-chain').textContent = 'Preview';
        $('snapshot-nonce').textContent = '0';
        $('current-nonce').textContent = '0';
        drawNonces(0, 0);
        $('send-swap-btn').disabled = false;
        setStatus('Preview snapshot created; sending is simulated.');
        scheduleSnapshotCheck();
      });
    }
    return fetchQuote().then(function () {
      return snapshotCounts(acct);
    }).then(function (counts) {
      if (counts[0] !== counts[1]) {
        state.snapshot = null;
        $('send-swap-btn').disabled = true;
        setStatus('Another wallet transaction is in flight; trade disabled.');
        drawNonces(Number(BigInt(counts[0])), Number(BigInt(counts[1])));
        return;
      }
      state.snapshot = { account: acct, chain: chain, count: counts[0], preview: false };
      $('snapshot-account').textContent = acct;
      $('snapshot-chain').textContent = chain === B.SEPOLIA_CHAIN_ID ? 'Sepolia' : (chain || 'Unknown');
      $('snapshot-nonce').textContent = counts[0];
      $('current-nonce').textContent = counts[0];
      drawNonces(Number(BigInt(counts[0])), Number(BigInt(counts[0])));
      $('send-swap-btn').disabled = false;
      setStatus('Quote snapshot recorded.');
      scheduleSnapshotCheck();
    });
  }
  function scheduleSnapshotCheck() {
    if (!state.snapshot) return;
    window.clearTimeout(state.polling);
    state.polling = window.setTimeout(checkSnapshot, 6000);
  }
  function checkSnapshot() {
    if (!state.snapshot) return;
    var snap = state.snapshot;
    if (snap.preview) { scheduleSnapshotCheck(); return; }
    var acct = B.wallet.account;
    var chain = B.wallet.chainId;
    if (acct !== snap.account || chain !== snap.chain) {
      discardSnapshot('Wallet account or chain changed.');
      return;
    }
    snapshotCounts(acct).then(function (counts) {
      $('current-nonce').textContent = counts[1];
      drawNonces(Number(BigInt(snap.count)), Number(BigInt(counts[1])));
      if (counts[0] !== snap.count || counts[1] !== snap.count) {
        discardSnapshot('Wallet activity changed; fresh snapshot required.');
      } else {
        scheduleSnapshotCheck();
      }
    }).catch(function (e) { setStatus('Snapshot check failed: ' + e.message); scheduleSnapshotCheck(); });
  }
  function discardSnapshot(reason) {
    state.snapshot = null;
    state.quote = null;
    $('send-swap-btn').disabled = true;
    $('quote-output').textContent = 'No quote yet';
    setStatus(reason);
  }
  function prepareReview() {
    if (!state.quote || !state.snapshot) { setStatus('Take a quote snapshot first.'); return; }
    var bps = parseInt($('slippage-bps').value, 10);
    if (!Number.isFinite(bps) || bps < 0 || bps > 500) { setStatus('Slippage must be 0-500 bps.'); return; }
    var minOut = state.quote.amountOut * BigInt(10000 - bps) / 10000n;
    if (!B.wallet.account) {
      $('review-summary').textContent = 'Preview: swap ' + state.quote.amountIn.toString() + ' wei ETH for at least ' + minOut.toString() + ' USDC units to the connected sender.';
      $('calldata').textContent = 'Preview only — connect a wallet to generate calldata.';
      $('review-details').open = true;
      return;
    }
    var data = routerCallData({ recipient: B.wallet.account, amountIn: state.quote.amountIn, amountOutMinimum: minOut });
    $('review-summary').textContent = 'Swap ' + state.quote.amountIn.toString() + ' wei ETH for at least ' + minOut.toString() + ' USDC units.';
    $('calldata').textContent = data;
    $('review-details').open = true;
  }
  function sendSwap() {
    var snap = state.snapshot;
    if (!snap) { setStatus('Fresh snapshot required.'); return; }
    var acct = B.wallet.account;
    var chain = B.wallet.chainId;
    if (snap.preview) {
      state.txHash = '0xpreview' + Date.now().toString(16);
      finishTx('Preview swap simulated. Hash: ' + state.txHash);
      return;
    }
    if (acct !== snap.account || chain !== snap.chain) { discardSnapshot('Wallet changed; fresh snapshot required.'); return; }
    snapshotCounts(acct).then(function (counts) {
      if (counts[0] !== snap.count || counts[1] !== snap.count) { discardSnapshot('Wallet activity changed; fresh snapshot required.'); return; }
      var bps = parseInt($('slippage-bps').value, 10);
      var minOut = state.quote.amountOut * BigInt(10000 - bps) / 10000n;
      var data = routerCallData({ recipient: acct, amountIn: state.quote.amountIn, amountOutMinimum: minOut });
      return B.wallet.provider.request({ method: 'eth_sendTransaction', params: [{ from: acct, to: ROUTER, value: '0x' + state.quote.amountIn.toString(16), data: data }] });
    }).then(function (hash) {
      if (!hash) return;
      state.txHash = hash;
      $('copy-hash-btn').disabled = false;
      pollReceipt(hash);
    }).catch(function (e) { setStatus('Send failed: ' + e.message); });
  }
  function pollReceipt(hash) {
    setStatus('Waiting for confirmation...');
    function check() {
      B.rpcCall('eth_getTransactionReceipt', [hash]).then(function (receipt) {
        if (!receipt) { state.polling = window.setTimeout(check, 4000); return; }
        if (receipt.status === '0x1') {
          B.storageSet('barwood.swap.last', JSON.stringify({ hash: hash, status: 'confirmed', time: Date.now() }));
          setStatus('Confirmed: ' + hash);
        } else {
          B.storageSet('barwood.swap.last', JSON.stringify({ hash: hash, status: 'reverted', time: Date.now() }));
          setStatus('Transaction reverted: ' + hash);
        }
      }).catch(function () { state.polling = window.setTimeout(check, 4000); });
    }
    check();
  }
  function finishTx(msg) {
    B.storageSet('barwood.swap.last', JSON.stringify({ hash: state.txHash, status: 'preview', time: Date.now() }));
    $('copy-hash-btn').disabled = false;
    setStatus(msg);
  }
  function copyHash() {
    if (!state.txHash) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(state.txHash).then(function () { setStatus('Hash copied.'); }).catch(fallbackCopy);
    } else fallbackCopy();
    function fallbackCopy() {
      var ta = document.createElement('textarea'); ta.value = state.txHash; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); setStatus('Hash copied.');
    }
  }

  $('quote-snapshot-btn').addEventListener('click', function () { takeSnapshot().catch(function (e) { setStatus(e.message); }); });
  $('refresh-quote-btn').addEventListener('click', function () { fetchQuote().then(function () { setStatus('Quote refreshed.'); }).catch(function (e) { setStatus(e.message); }); });
  $('review-btn').addEventListener('click', prepareReview);
  $('send-swap-btn').addEventListener('click', sendSwap);
  $('copy-hash-btn').addEventListener('click', copyHash);
})();
