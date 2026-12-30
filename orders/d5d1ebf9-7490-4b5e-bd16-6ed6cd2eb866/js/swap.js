(function () {
  'use strict';
  var B = window.Brimwell = window.Brimwell || {};
  var RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
  var WETH = '0xfff9976782d46cc05630d1f6ebab18b2324d6b14';
  var USDC = '0x1c7d4b196cb0c7b01d743fbc6116a902379c7238';
  var QUOTER = '0xed1f6473345f45b75f8179591dd5ba1888cf2fb3';
  var ROUTER = '0x3bfa4769fb09eefc5a80d6e87c3b9c650f7ae48e';
  var state = {
    recipients: [],
    pointer: 0,
    deliveries: {},
    history: [],
    pending: false,
    review: null,
    quote: null,
    lastHash: null,
    pollTimer: null
  };

  function storageKey(suffix) { var account = B.wallet.account(); return 'brimwell-swap-' + (account || 'preview') + '-' + suffix; }
  function loadState() {
    try {
      var raw = B.storage.get(storageKey('state'));
      if (raw) {
        var data = JSON.parse(raw);
        state.recipients = Array.isArray(data.recipients) ? data.recipients : [];
        state.pointer = Number.isInteger(data.pointer) ? data.pointer : 0;
        state.deliveries = data.deliveries || {};
      }
      var hraw = B.storage.get(storageKey('history'));
      state.history = hraw ? JSON.parse(hraw) : [];
    } catch (e) { state.recipients = []; state.pointer = 0; state.deliveries = {}; state.history = []; }
    if (state.pointer >= state.recipients.length) state.pointer = 0;
  }
  function saveState() {
    B.storage.set(storageKey('state'), JSON.stringify({ recipients: state.recipients, pointer: state.pointer, deliveries: state.deliveries }));
  }
  function saveHistory() { B.storage.set(storageKey('history'), JSON.stringify(state.history)); }

  function setStatus(text, kind) {
    var el = document.getElementById('swap-status');
    if (!el) return;
    el.textContent = text;
    el.className = 'status' + (kind ? ' ' + kind : '');
  }
  function setQuoteStatus(text, kind) {
    var el = document.getElementById('swap-quote-result');
    if (!el) return;
    el.textContent = text;
    el.className = 'status' + (kind ? ' ' + kind : '');
  }
  function validAddress(value) {
    return /^0x[0-9a-fA-F]{40}$/.test(String(value || '').trim()) && String(value).trim().toLowerCase() !== '0x0000000000000000000000000000000000000000';
  }
  function normalizeAddress(value) { return String(value).trim().toLowerCase(); }
  function parseEthToWei(text) {
    var value = String(text || '').trim();
    if (!/^\d+(\.\d{0,18})?$/.test(value)) return null;
    var parts = value.split('.');
    var whole = parts[0];
    var frac = parts[1] || '';
    frac = frac.padEnd(18, '0');
    try { return BigInt(whole + frac); } catch (e) { return null; }
  }
  function formatWei(wei) { return B.formatEth('0x' + wei.toString(16)); }

  function renderRecipients() {
    var el = document.getElementById('recipient-list');
    if (!el) return;
    if (!state.recipients.length) { el.textContent = 'No recipients saved.'; el.className = 'empty'; return; }
    el.className = '';
    el.innerHTML = '';
    state.recipients.forEach(function (item, index) {
      var row = document.createElement('div');
      row.style.display = 'flex';
      row.style.justifyContent = 'space-between';
      row.style.gap = '.5rem';
      row.style.padding = '.35rem 0';
      var text = document.createElement('span');
      text.textContent = (index === state.pointer ? 'Next: ' : '') + item.label + ' - ' + B.formatAddress(item.address);
      row.appendChild(text);
      var remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'secondary';
      remove.textContent = 'Remove';
      remove.setAttribute('data-action', 'remove-recipient');
      remove.setAttribute('data-index', String(index));
      remove.disabled = state.pending;
      row.appendChild(remove);
      el.appendChild(row);
    });
    renderRing();
  }
  function renderRing() {
    var svg = document.getElementById('rotation-ring');
    if (!svg) return;
    svg.innerHTML = '';
    var count = state.recipients.length;
    if (!count) {
      var text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', '110'); text.setAttribute('y', '110'); text.setAttribute('text-anchor', 'middle');
      text.textContent = 'No recipients';
      svg.appendChild(text);
      return;
    }
    var cx = 110, cy = 110, r = 78;
    for (var i = 0; i < count; i++) {
      var angle = (Math.PI * 2 * i / count) - Math.PI / 2;
      var x = cx + r * Math.cos(angle);
      var y = cy + r * Math.sin(angle);
      var circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', String(x)); circle.setAttribute('cy', String(y)); circle.setAttribute('r', '24');
      circle.setAttribute('fill', i === state.pointer ? '#831843' : '#FCE7F3');
      circle.setAttribute('stroke', '#4A1942'); circle.setAttribute('stroke-width', '3');
      svg.appendChild(circle);
      var label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('x', String(x)); label.setAttribute('y', String(y + 4));
      label.setAttribute('text-anchor', 'middle'); label.setAttribute('fill', i === state.pointer ? '#fff' : '#271D26');
      label.setAttribute('font-size', '10');
      label.textContent = state.recipients[i].label.slice(0, 8);
      svg.appendChild(label);
    }
  }
  function renderDeliveries() {
    var el = document.getElementById('swap-deliveries');
    if (!el) return;
    var rows = state.recipients.map(function (item) {
      var amount = state.deliveries[item.address] || '0';
      return item.label + ': ' + B.formatUsdc(amount) + ' USDC';
    });
    if (!rows.length) { el.textContent = 'No confirmed deliveries yet.'; el.className = 'empty'; return; }
    el.className = '';
    el.textContent = rows.join(' | ');
  }
  function renderHistory() {
    var el = document.getElementById('swap-history');
    if (!el) return;
    if (!state.history.length) { el.textContent = 'No transactions yet.'; el.className = 'history empty'; return; }
    el.className = 'history';
    el.innerHTML = '';
    state.history.slice().reverse().forEach(function (item) {
      var row = document.createElement('div');
      row.style.padding = '.35rem 0';
      row.textContent = item.status + ' - ' + B.formatEth(item.amount) + ' ETH -> ' + B.formatUsdc(item.expectedOut) + ' USDC to ' + B.formatAddress(item.recipient) + ' - ' + item.hash;
      var copy = document.createElement('button');
      copy.type = 'button'; copy.className = 'secondary'; copy.textContent = 'Copy Hash';
      copy.setAttribute('data-action', 'copy-hash'); copy.setAttribute('data-hash', item.hash);
      row.appendChild(copy);
      el.appendChild(row);
    });
  }
  function renderReview() {
    var el = document.getElementById('swap-review');
    if (!el) return;
    if (!state.review) { el.textContent = 'No transaction under review.'; el.className = 'empty'; return; }
    el.className = '';
    el.innerHTML = '';
    var r = state.review;
    var lines = [
      'Account: ' + B.formatAddress(r.account),
      'Recipient: ' + r.recipientLabel + ' (' + B.formatAddress(r.recipient) + ')',
      'ETH amount: ' + formatWei(r.amountWei),
      'Quoted USDC: ' + B.formatUsdc(r.quote),
      'Minimum USDC: ' + B.formatUsdc(r.amountOutMinimum),
      'Slippage: ' + r.slippage + ' bps'
    ];
    lines.forEach(function (line) { var p = document.createElement('p'); p.textContent = line; el.appendChild(p); });
    var code = document.getElementById('swap-calldata');
    if (code) code.textContent = r.calldata;
  }
  function invalidateReview() { state.review = null; renderReview(); }

  function padWord(value) { return value.toString(16).padStart(64, '0'); }
  function encodeQuote(amountWei) {
    return '0xc6a5026a' +
      padWord(BigInt(WETH)) +
      padWord(BigInt(USDC)) +
      padWord(amountWei) +
      padWord(3000n) +
      padWord(0n);
  }
  function encodeSwap(r) {
    return '0x04e45aaf' +
      padWord(BigInt(WETH)) +
      padWord(BigInt(USDC)) +
      padWord(3000n) +
      padWord(BigInt(r.recipient)) +
      padWord(r.amountWei) +
      padWord(r.amountOutMinimum) +
      padWord(0n);
  }

  function refreshPreview() {
    var notice = document.getElementById('swap-preview');
    if (!notice) return;
    var account = B.wallet.account();
    notice.style.display = account ? 'none' : '';
  }
  function refreshBalances() {
    var account = B.wallet.account();
    if (!account) return;
    B.wallet.balances().then(function (b) {
      state.balanceWei = BigInt(b.eth);
    }).catch(function () {});
  }

  function addRecipient(address, label) {
    if (state.pending) { setStatus('List editing is locked while a transaction is pending.', 'error'); return; }
    var addr = normalizeAddress(address);
    if (!validAddress(addr)) { setStatus('Enter a valid nonzero recipient address.', 'error'); return; }
    if (state.recipients.some(function (item) { return item.address === addr; })) { setStatus('Recipient addresses must be distinct.', 'error'); return; }
    if (state.recipients.length >= 4) { setStatus('You can save 2 to 4 recipients.', 'error'); return; }
    state.recipients.push({ address: addr, label: (label || '').trim() || B.formatAddress(addr) });
    invalidateReview();
    saveState();
    renderRecipients();
    renderDeliveries();
    setStatus('Recipient added.', '');
  }
  function removeRecipient(index) {
    if (state.pending) { setStatus('List editing is locked while a transaction is pending.', 'error'); return; }
    state.recipients.splice(index, 1);
    if (state.pointer >= state.recipients.length) state.pointer = 0;
    invalidateReview();
    saveState();
    renderRecipients();
    renderDeliveries();
  }

  function quoteSwap() {
    var amountWei = parseEthToWei(document.getElementById('swap-amount').value);
    if (amountWei === null) { setQuoteStatus('Enter a valid ETH amount with up to 18 decimals.', 'error'); return; }
    var minWei = 100000000000000n;
    var maxWei = state.balanceWei ? state.balanceWei - 2000000000000000n : null;
    if (amountWei < minWei) { setQuoteStatus('Minimum amount is 0.0001 ETH.', 'error'); return; }
    if (maxWei !== null && amountWei > maxWei) { setQuoteStatus('Amount must leave at least 0.002 ETH for gas.', 'error'); return; }
    var slippage = parseInt(document.getElementById('swap-slippage').value, 10);
    if (!Number.isInteger(slippage) || slippage < 0 || slippage > 500) { setQuoteStatus('Slippage must be 0 to 500 bps.', 'error'); return; }
    setQuoteStatus('Quoting...', 'loading');
    B.rpc(RPC, 'eth_call', [{ to: QUOTER, data: encodeQuote(amountWei) }, 'latest']).then(function (result) {
      var quote = BigInt(result.slice(0, 66));
      var amountOutMinimum = quote * BigInt(10000 - slippage) / 10000n;
      state.quote = { amountWei: amountWei, quote: quote, amountOutMinimum: amountOutMinimum, slippage: slippage };
      setQuoteStatus('Quote: ' + B.formatUsdc(quote) + ' USDC. Minimum: ' + B.formatUsdc(amountOutMinimum) + ' USDC.', '');
    }).catch(function (err) {
      setQuoteStatus(err && err.message ? err.message : 'Quote failed.', 'error');
    });
  }

  function openReview() {
    if (!B.wallet.account()) { setStatus('Connect a wallet to review a swap.', 'error'); return; }
    if (state.recipients.length < 2 || state.recipients.length > 4) { setStatus('Save 2 to 4 recipients before reviewing.', 'error'); return; }
    if (!state.quote) { setStatus('Quote the swap amount first.', 'error'); return; }
    var recipient = state.recipients[state.pointer];
    state.review = {
      account: B.wallet.account(),
      recipient: recipient.address,
      recipientLabel: recipient.label,
      amountWei: state.quote.amountWei,
      quote: state.quote.quote,
      amountOutMinimum: state.quote.amountOutMinimum,
      slippage: state.quote.slippage,
      calldata: encodeSwap({ recipient: recipient.address, amountWei: state.quote.amountWei, amountOutMinimum: state.quote.amountOutMinimum })
    };
    renderReview();
    setStatus('Review opened. Verify details before sending.', '');
  }

  function sendSwap() {
    if (!B.wallet.account()) { setStatus('Connect a wallet to send.', 'error'); return; }
    if (!state.review) { setStatus('Open a review before sending.', 'error'); return; }
    if (B.wallet.chainId() !== '0xaa36a7') { setStatus('Switch to Sepolia before sending.', 'error'); return; }
    var currentRecipient = state.recipients[state.pointer];
    if (!currentRecipient || currentRecipient.address !== state.review.recipient || B.wallet.account() !== state.review.account) {
      setStatus('The connected account or current recipient changed. Reopen review.', 'error');
      invalidateReview();
      return;
    }
    state.pending = true;
    renderRecipients();
    setStatus('Sending transaction...', 'loading');
    B.wallet.provider.request({
      method: 'eth_sendTransaction',
      params: [{
        from: B.wallet.account(),
        to: ROUTER,
        value: '0x' + state.review.amountWei.toString(16),
        data: state.review.calldata
      }]
    }).then(function (hash) {
      state.lastHash = hash;
      state.history.unshift({ hash: hash, status: 'pending', amount: state.review.amountWei.toString(), expectedOut: state.review.amountOutMinimum.toString(), recipient: state.review.recipient, time: Date.now() });
      saveHistory();
      renderHistory();
      pollReceipt(hash);
    }).catch(function (err) {
      state.pending = false;
      renderRecipients();
      setStatus(err && err.message ? err.message : 'Transaction rejected or failed.', 'error');
    });
  }

  function pollReceipt(hash) {
    B.rpc(RPC, 'eth_getTransactionReceipt', [hash]).then(function (receipt) {
      if (!receipt) {
        state.pollTimer = setTimeout(function () { pollReceipt(hash); }, 4000);
        return;
      }
      var success = receipt.status === '0x1';
      var item = state.history.find(function (entry) { return entry.hash === hash; });
      if (item) item.status = success ? 'success' : 'failed';
      saveHistory();
      renderHistory();
      state.pending = false;
      renderRecipients();
      if (success) {
        var amount = state.review ? state.review.quote : 0n;
        var addr = state.review ? state.review.recipient : null;
        if (addr) state.deliveries[addr] = (BigInt(state.deliveries[addr] || '0') + BigInt(amount)).toString();
        state.pointer = (state.pointer + 1) % state.recipients.length;
        saveState();
        renderDeliveries();
        renderRecipients();
        setStatus('Swap confirmed. Recipient advanced.', '');
      } else {
        setStatus('Transaction failed or reverted. Position unchanged.', 'error');
      }
      state.review = null;
      renderReview();
    }).catch(function (err) {
      state.pollTimer = setTimeout(function () { pollReceipt(hash); }, 4000);
    });
  }

  function copyHash(hash) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(hash).catch(function () {});
    } else {
      var ta = document.createElement('textarea');
      ta.value = hash;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  function bind() {
    var addBtn = document.getElementById('recipient-add');
    if (addBtn) addBtn.addEventListener('click', function () {
      addRecipient(document.getElementById('recipient-address').value, document.getElementById('recipient-label').value);
    });
    var walletBtn = document.getElementById('recipient-add-wallet');
    if (walletBtn) walletBtn.addEventListener('click', function () {
      var account = B.wallet.account();
      if (!account) { setStatus('Connect a wallet first.', 'error'); return; }
      addRecipient(account, 'Connected wallet');
    });
    var clearBtn = document.getElementById('recipient-clear');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      if (state.pending) { setStatus('List editing is locked while a transaction is pending.', 'error'); return; }
      state.recipients = [];
      state.pointer = 0;
      invalidateReview();
      saveState();
      renderRecipients();
      renderDeliveries();
      setStatus('Recipient list cleared.', '');
    });
    var list = document.getElementById('recipient-list');
    if (list) list.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.getAttribute) return;
      if (t.getAttribute('data-action') === 'remove-recipient') removeRecipient(parseInt(t.getAttribute('data-index'), 10));
    });
    var quoteBtn = document.getElementById('swap-quote');
    if (quoteBtn) quoteBtn.addEventListener('click', quoteSwap);
    var reviewBtn = document.getElementById('swap-review-open');
    if (reviewBtn) reviewBtn.addEventListener('click', openReview);
    var sendBtn = document.getElementById('swap-send');
    if (sendBtn) sendBtn.addEventListener('click', sendSwap);
    var cancelBtn = document.getElementById('swap-cancel-review');
    if (cancelBtn) cancelBtn.addEventListener('click', function () { state.review = null; renderReview(); setStatus('Review cancelled.', ''); });
    var history = document.getElementById('swap-history');
    if (history) history.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.getAttribute && t.getAttribute('data-action') === 'copy-hash') copyHash(t.getAttribute('data-hash'));
    });
    var amountInput = document.getElementById('swap-amount');
    if (amountInput) amountInput.addEventListener('input', invalidateReview);
    var slipInput = document.getElementById('swap-slippage');
    if (slipInput) slipInput.addEventListener('input', invalidateReview);
  }

  function init() {
    loadState();
    bind();
    refreshPreview();
    refreshBalances();
    renderRecipients();
    renderDeliveries();
    renderHistory();
    renderReview();
    B.wallet.onAccountsChanged(function () { loadState(); refreshPreview(); refreshBalances(); renderRecipients(); renderDeliveries(); renderHistory(); renderReview(); });
    B.wallet.onChainChanged(function () { refreshPreview(); });
    setStatus('Connect a wallet to begin.', '');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  B.swap = { init: init, state: state };
})();
