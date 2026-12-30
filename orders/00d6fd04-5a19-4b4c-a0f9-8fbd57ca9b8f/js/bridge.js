(function () {
  'use strict';

  var D = window.Damside;
  var BRIDGE = '0xc7206C8d1F5558a7C899A427bf26AfA377Ad0afA';
  var BRIDGE_SELECTOR = '0x09fc8843';
  var MIN_GAS_LIMIT = 200000;
  var SEPOLIA_CHAIN_HEX = '0xaa36a7';
  var SEPOLIA_RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
  var LIGHTLINK_CHAIN_HEX = '0x763';
  var LIGHTLINK_CHAIN_DEC = 1891;
  var LIGHTLINK_RPC = 'https://replicator.pegasus.lightlink.io/rpc/v1';
  var MIN_ETH_WEI = 100000000000000n; // 0.0001
  var GAS_RESERVE_WEI = 2000000000000000n; // 0.002

  var state = {
    reviewed: null,
    busy: false
  };

  function $(id) { return document.getElementById(id); }

  function pad32(hexNo0x) {
    var h = String(hexNo0x || '').replace(/^0x/, '').toLowerCase();
    if (h.length > 64) throw new Error('Value too large for ABI word');
    return h.padStart(64, '0');
  }

  function encUint(value) {
    var n = typeof value === 'bigint' ? value : BigInt(value);
    if (n < 0n) throw new Error('Negative uint');
    return pad32(n.toString(16));
  }

  function padRight(hexNo0x) {
    var h = String(hexNo0x || '').replace(/^0x/, '');
    if (h.length % 2 !== 0) h = '0' + h;
    var padLen = (64 - (h.length % 64)) % 64;
    for (var i = 0; i < padLen; i++) h += '0';
    return h;
  }

  function encodeBridgeETH(minGasLimit, extraDataHex) {
    // bridgeETH(uint32 _minGasLimit, bytes _extraData)
    // head: word0 = minGasLimit (uint32), word1 = offset to bytes (64)
    // tail at offset 64: length, data padded
    var extra = (extraDataHex || '').replace(/^0x/, '');
    if (extra.length % 2 !== 0) extra = '0' + extra;
    var lenBytes = extra.length / 2;
    var head = encUint(minGasLimit) + encUint(64);
    var tail = encUint(lenBytes) + padRight(extra);
    return BRIDGE_SELECTOR + head + tail;
  }

  function toHexQuantity(value) {
    var n = typeof value === 'bigint' ? value : BigInt(value);
    return '0x' + n.toString(16);
  }

  function setBridgeStatus(message, type) {
    var el = $('bridge-status');
    if (el) {
      el.textContent = message;
      el.setAttribute('data-status-type', type || 'info');
    }
    if (D && D.setStatus) D.setStatus(message, type || 'info');
  }

  function showError(message, retryFn) {
    setBridgeStatus(message, 'error');
    var box = $('bridge-error');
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
    var box = $('bridge-error');
    if (box) box.innerHTML = '';
  }

  function getAmountInput() {
    var el = $('bridge-amount');
    return el ? String(el.value || '').trim() : '';
  }

  function validateAmount(amountText) {
    if (!amountText) throw new Error('Enter an ETH amount.');
    var amountWei;
    try {
      amountWei = D.parseUnits(amountText, 18);
    } catch (e) {
      throw new Error('Enter a valid ETH amount with up to 18 decimals.');
    }
    if (amountWei < MIN_ETH_WEI) throw new Error('Amount must be at least 0.0001 ETH.');
    return amountWei;
  }

  function shortAddr(addr) {
    if (!addr) return '';
    var s = String(addr);
    if (s.length < 12) return s;
    return s.slice(0, 6) + '...' + s.slice(-4);
  }

  function fetchEthBalance(rpcUrl, address) {
    return D.rpcRequest(rpcUrl, 'eth_getBalance', [address, 'latest'], 8000).then(function (hex) {
      return BigInt(hex || '0x0');
    });
  }

  function renderBalances() {
    var sepoliaEl = $('sepolia-balance');
    var lightlinkEl = $('lightlink-balance');
    var account = D && D.state ? D.state.account : null;

    if (!account) {
      if (sepoliaEl) sepoliaEl.textContent = 'Connect wallet to view';
      if (lightlinkEl) lightlinkEl.textContent = 'Connect wallet to view';
      return Promise.resolve();
    }

    if (sepoliaEl) sepoliaEl.textContent = 'Loading...';
    if (lightlinkEl) lightlinkEl.textContent = 'Loading...';

    var sepoliaPromise = fetchEthBalance(SEPOLIA_RPC, account).then(function (bal) {
      if (sepoliaEl) sepoliaEl.textContent = D.formatUnits(bal, 18) + ' ETH';
      return { ok: true, balance: bal };
    }).catch(function (err) {
      if (sepoliaEl) sepoliaEl.textContent = 'Unavailable (Sepolia RPC error)';
      return { ok: false, error: err };
    });

    var lightlinkPromise = fetchEthBalance(LIGHTLINK_RPC, account).then(function (bal) {
      if (lightlinkEl) lightlinkEl.textContent = D.formatUnits(bal, 18) + ' ETH';
      return { ok: true, balance: bal };
    }).catch(function (err) {
      if (lightlinkEl) lightlinkEl.textContent = 'Unavailable (Lightlink RPC error)';
      return { ok: false, error: err };
    });

    return Promise.all([sepoliaPromise, lightlinkPromise]).then(function (results) {
      var sep = results[0];
      var ll = results[1];
      if (!ll.ok && sep.ok) {
        setBridgeStatus('Sepolia balance loaded. Lightlink Pegasus balance unavailable; destination RPC did not respond. You can still review and send from Sepolia.', 'info');
      } else if (!sep.ok && ll.ok) {
        setBridgeStatus('Lightlink balance loaded. Sepolia balance unavailable; retry to refresh Sepolia balance.', 'error');
      } else if (!sep.ok && !ll.ok) {
        setBridgeStatus('Both balance lookups failed. Check your connection and retry.', 'error');
      } else {
        setBridgeStatus('Balances updated. Enter an amount to bridge Sepolia ETH to Lightlink Pegasus.', 'success');
      }
      return results;
    });
  }

  function checkSepoliaBalance(amountWei) {
    var account = D && D.state ? D.state.account : null;
    if (!account) return Promise.reject(new Error('Connect a wallet on Sepolia before sending.'));
    return fetchEthBalance(SEPOLIA_RPC, account).then(function (bal) {
      var max = bal > GAS_RESERVE_WEI ? (bal - GAS_RESERVE_WEI) : 0n;
      if (amountWei > max) {
        throw new Error('Amount exceeds Sepolia balance minus 0.002 ETH reserve. Available to bridge: ' + D.formatUnits(max, 18) + ' ETH.');
      }
      return { ok: true, balance: bal, max: max };
    });
  }

  function buildReviewDetails(amountWei, account) {
    var calldata = encodeBridgeETH(MIN_GAS_LIMIT, '');
    return {
      action: 'Bridge ETH from Sepolia to Lightlink Pegasus',
      network: 'Sepolia (11155111)',
      bridgeContract: BRIDGE,
      function: 'bridgeETH(uint32 _minGasLimit, bytes _extraData)',
      minGasLimit: String(MIN_GAS_LIMIT),
      extraData: '0x (empty)',
      sender: account,
      recipientOnL2: account + ' (same sender receives ETH on Lightlink)',
      destination: 'Lightlink Pegasus Testnet (chain 1891 / 0x763)',
      destinationRpc: LIGHTLINK_RPC,
      amount: D.formatUnits(amountWei, 18) + ' ETH',
      amountWei: amountWei.toString(),
      value: toHexQuantity(amountWei),
      calldata: calldata
    };
  }

  function clearReview() {
    state.reviewed = null;
    var box = $('bridge-review-summary');
    if (box) box.textContent = 'No bridge transaction reviewed yet.';
  }

  function reviewBridge() {
    clearError();
    var amountText = getAmountInput();
    var amountWei;
    try {
      amountWei = validateAmount(amountText);
    } catch (e) {
      showError(e.message || 'Invalid amount.', null);
      return Promise.resolve(false);
    }
    if (!D.state.connected || !D.state.account) {
      showError('Connect a wallet on Sepolia before reviewing a bridge transaction.', null);
      return Promise.resolve(false);
    }
    if (D.state.chainId !== SEPOLIA_CHAIN_HEX) {
      showError('Switch your wallet to Sepolia (chain 11155111) before reviewing. The bridge contract is on Sepolia.', null);
      return Promise.resolve(false);
    }
    setBridgeStatus('Checking Sepolia balance before review...', 'info');
    return checkSepoliaBalance(amountWei).then(function () {
      var details = buildReviewDetails(amountWei, D.state.account);
      return D.reviewTransaction(details).then(function (ok) {
        if (!ok) {
          setBridgeStatus('Bridge review cancelled.', 'info');
          return false;
        }
        state.reviewed = {
          amountWei: amountWei,
          amountText: amountText,
          account: D.state.account,
          calldata: details.calldata,
          reviewedAt: new Date().toISOString()
        };
        var box = $('bridge-review-summary');
        if (box) {
          box.textContent = 'Reviewed: ' + D.formatUnits(amountWei, 18) + ' ETH from ' + shortAddr(D.state.account) + ' on Sepolia to Lightlink Pegasus (min gas limit ' + String(MIN_GAS_LIMIT) + ', empty extra data). Balance and inputs are rechecked before sending.';
        }
        setBridgeStatus('Bridge transaction reviewed. Confirm send to open your wallet.', 'success');
        return true;
      });
    }).catch(function (e) {
      var msg = e && e.message ? e.message : 'Review failed.';
      if (/abort/i.test(msg)) msg = 'Request timed out after 8 seconds. ' + msg;
      showError(msg, function () { reviewBridge(); });
      return false;
    });
  }

  function storeHistory(entry) {
    if (!D || !D.storage || !D.storage.json || !D.storage.setJson) return;
    var list = D.storage.json('bridgeHistory', []);
    if (!Array.isArray(list)) list = [];
    list.unshift(entry);
    if (list.length > 20) list = list.slice(0, 20);
    D.storage.setJson('bridgeHistory', list);
    renderHistory();
  }

  function updateHistoryStatus(hash, status) {
    if (!D || !D.storage || !D.storage.json || !D.storage.setJson) return;
    var list = D.storage.json('bridgeHistory', []);
    if (!Array.isArray(list)) return;
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].hash === hash) {
        list[i].status = status;
        break;
      }
    }
    D.storage.setJson('bridgeHistory', list);
    renderHistory();
  }

  function renderHistory() {
    var el = $('bridge-history');
    if (!el) return;
    var list = (D && D.storage && D.storage.json) ? D.storage.json('bridgeHistory', []) : [];
    if (!Array.isArray(list) || list.length === 0) {
      el.innerHTML = '<li class="empty-state">No bridge transactions yet.</li>';
      return;
    }
    el.innerHTML = '';
    list.forEach(function (item) {
      var li = document.createElement('li');
      var text = document.createElement('div');
      text.textContent = (item.time || '') + ' ' + (item.status || '') + ' ' + (item.amountEth || '') + ' ETH Sepolia -> Lightlink Pegasus';
      li.appendChild(text);
      if (item.hash) {
        var hash = document.createElement('div');
        hash.className = 'mono';
        hash.textContent = item.hash;
        li.appendChild(hash);
        var copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'secondary';
        copyBtn.setAttribute('data-copy-hash', item.hash);
        copyBtn.textContent = 'Copy tx hash';
        li.appendChild(copyBtn);
      }
      el.appendChild(li);
    });
  }

  function sendBridge() {
    clearError();
    if (!state.reviewed) {
      showError('Review the bridge transaction first. A review is required before sending.', null);
      return Promise.resolve(null);
    }
    if (!D.state.connected || !D.state.account || !D.state.provider) {
      showError('Connect a wallet on Sepolia before sending.', null);
      return Promise.resolve(null);
    }
    if (D.state.chainId !== SEPOLIA_CHAIN_HEX) {
      showError('Switch to Sepolia before sending. The bridge contract is on Sepolia.', null);
      return Promise.resolve(null);
    }
    var amountText = getAmountInput();
    var amountWei;
    try {
      amountWei = validateAmount(amountText);
    } catch (e) {
      showError(e.message || 'Invalid amount.', null);
      return Promise.resolve(null);
    }
    if (amountWei !== state.reviewed.amountWei) {
      showError('Amount changed after review. Review the bridge transaction again.', null);
      state.reviewed = null;
      clearReview();
      return Promise.resolve(null);
    }
    if (String(D.state.account).toLowerCase() !== String(state.reviewed.account).toLowerCase()) {
      showError('Connected account changed. Review the bridge transaction again.', null);
      state.reviewed = null;
      clearReview();
      return Promise.resolve(null);
    }

    setBridgeStatus('Rechecking Sepolia balance before sending...', 'info');
    return checkSepoliaBalance(amountWei).then(function () {
      var calldata = encodeBridgeETH(MIN_GAS_LIMIT, '');
      var tx = {
        from: D.state.account,
        to: BRIDGE,
        data: calldata,
        value: toHexQuantity(amountWei)
      };
      setBridgeStatus('Submitting bridge transaction to your wallet...', 'info');
      return D.state.provider.request({ method: 'eth_sendTransaction', params: [tx] });
    }).then(function (hash) {
      setBridgeStatus('Transaction submitted: ' + hash + '. Waiting for Sepolia confirmation...', 'info');
      var entry = {
        time: new Date().toISOString(),
        hash: hash,
        status: 'pending',
        amountEth: D.formatUnits(state.reviewed.amountWei, 18),
        from: D.state.account,
        toChain: 'Lightlink Pegasus (1891)'
      };
      storeHistory(entry);
      D.pollReceipt(hash, function (status, message) {
        var type = status === 'confirmed' ? 'success' : (status === 'reverted' ? 'error' : 'info');
        setBridgeStatus(message, type);
        updateHistoryStatus(hash, status);
        if (status === 'confirmed' || status === 'reverted') {
          renderBalances().catch(function () {});
        }
      });
      state.reviewed = null;
      var box = $('bridge-review-summary');
      if (box) box.textContent = 'Transaction submitted. Review again before another bridge transfer.';
      return hash;
    }).catch(function (e) {
      var msg = e && e.message ? e.message : 'Bridge transaction failed.';
      if (/user rejected|denied/i.test(msg)) {
        setBridgeStatus('Transaction cancelled in wallet.', 'info');
        return null;
      }
      showError(msg, null);
      return null;
    });
  }

  function addLightlink() {
    clearError();
    var provider = (D && D.state && D.state.provider) ? D.state.provider : window.ethereum;
    if (!provider || !provider.request) {
      showError('No injected wallet found. Install a wallet to add Lightlink Pegasus.', null);
      return Promise.resolve(false);
    }
    var params = {
      chainId: LIGHTLINK_CHAIN_HEX,
      chainName: 'Lightlink Pegasus Testnet',
      nativeCurrency: { name: 'Ethereum', symbol: 'ETH', decimals: 18 },
      rpcUrls: [LIGHTLINK_RPC]
    };
    setBridgeStatus('Requesting wallet to add Lightlink Pegasus Testnet...', 'info');
    return provider.request({ method: 'wallet_addEthereumChain', params: [params] }).then(function () {
      setBridgeStatus('Lightlink Pegasus Testnet was added or is already available in your wallet.', 'success');
      if (D && D.toast) D.toast('Lightlink Pegasus added to wallet.', 'success');
      return true;
    }).catch(function (e) {
      var msg = e && e.message ? e.message : 'Could not add Lightlink Pegasus.';
      if (/user rejected|denied/i.test(msg)) {
        setBridgeStatus('Wallet request to add Lightlink Pegasus was cancelled.', 'info');
        return false;
      }
      showError(msg, null);
      return false;
    });
  }

  function bindInputClear() {
    var amountEl = $('bridge-amount');
    if (!amountEl) return;
    amountEl.addEventListener('input', function () {
      if (state.reviewed) {
        clearReview();
        setBridgeStatus('Amount changed. Review the bridge transaction again before sending.', 'info');
      }
      clearError();
    });
  }

  function bindActions() {
    var reviewBtn = $('review-bridge');
    if (reviewBtn) reviewBtn.addEventListener('click', function () { reviewBridge(); });

    var sendBtn = $('send-bridge');
    if (sendBtn) sendBtn.addEventListener('click', function () { sendBridge(); });

    var addBtn = $('add-lightlink');
    if (addBtn) addBtn.addEventListener('click', function () { addLightlink(); });

    var refreshBtn = $('refresh-balances');
    if (refreshBtn) refreshBtn.addEventListener('click', function () {
      clearError();
      renderBalances().catch(function (e) {
        showError(e && e.message ? e.message : 'Failed to refresh balances.', function () { renderBalances(); });
      });
    });

    var historyEl = $('bridge-history');
    if (historyEl) {
      historyEl.addEventListener('click', function (e) {
        var target = e.target;
        var btn = target && target.closest ? target.closest('[data-copy-hash]') : null;
        if (!btn) return;
        var hash = btn.getAttribute('data-copy-hash');
        if (!hash) return;
        D.copyText(hash).then(function () {
          if (D && D.toast) D.toast('Transaction hash copied.', 'success');
        }).catch(function () {
          if (D && D.toast) D.toast('Copy failed.', 'error');
        });
      });
    }
  }

  function initBridge() {
    bindInputClear();
    bindActions();
    renderHistory();
    clearReview();

    var net = $('bridge-network');
    if (net) net.textContent = 'Sepolia (11155111) to Lightlink Pegasus (1891)';

    var contractEl = $('bridge-contract');
    if (contractEl) contractEl.textContent = BRIDGE;

    if (D && D.on) {
      D.on('wallet', function () {
        state.reviewed = null;
        clearReview();
        renderBalances().catch(function () {});
      });
    }

    setBridgeStatus('Enter an amount to bridge. Sending requires a connected Sepolia wallet; destination balance is read from Lightlink Pegasus.', 'info');
    renderBalances().catch(function () {});
  }

  function autoInit() {
    if ($('bridge-amount') || $('send-bridge') || $('review-bridge') || $('add-lightlink') || $('bridge-history')) {
      initBridge();
    }
  }

  window.DamsideBridge = {
    initBridge: initBridge,
    reviewBridge: reviewBridge,
    sendBridge: sendBridge,
    addLightlink: addLightlink
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
})();
