(function () {
  'use strict';
  var Burin = window.Burin || {};
  var amountInput = document.getElementById('bridge-amount');
  var sepoliaBalanceEl = document.getElementById('sepolia-balance');
  var domaBalanceEl = document.getElementById('doma-balance');
  var addDomaButton = document.getElementById('add-doma');
  var bridgeButton = document.getElementById('bridge-action');
  var statusEl = document.getElementById('bridge-status');
  var reviewEl = document.getElementById('bridge-review');
  var receiptEl = document.getElementById('bridge-receipt');
  var activityEl = document.getElementById('bridge-activity');

  var state = {
    amount: '',
    sepoliaBalance: null,
    domaBalance: null,
    sepoliaError: null,
    domaError: null,
    reviewTx: null,
    sending: false
  };

  function money(value, decimals) { return Burin.units.format(value, decimals); }

  function updateBridgeButton() {
    if (!bridgeButton) return;
    var wallet = Burin.wallet.getState();
    var check = Burin.units.validateAmount(state.amount, state.sepoliaBalance);
    var ok = check.ok && wallet.connected && !!state.sepoliaBalance && !state.sending;
    bridgeButton.disabled = !ok;
  }

  function renderBalances() {
    if (sepoliaBalanceEl) {
      if (state.sepoliaError) {
        Burin.ui.status(sepoliaBalanceEl, state.sepoliaError, 'error', refreshBalances);
      } else if (state.sepoliaBalance === null) {
        sepoliaBalanceEl.textContent = '—';
      } else {
        sepoliaBalanceEl.textContent = money(state.sepoliaBalance, 18) + ' ETH';
      }
    }
    if (domaBalanceEl) {
      if (state.domaError) {
        Burin.ui.status(domaBalanceEl, state.domaError, 'error', refreshBalances);
      } else if (state.domaBalance === null) {
        domaBalanceEl.textContent = '—';
      } else {
        domaBalanceEl.textContent = money(state.domaBalance, 18) + ' ETH';
      }
    }
  }

  async function refreshBalances() {
    var wallet = Burin.wallet.getState();
    if (!wallet.connected || !wallet.account) {
      state.sepoliaBalance = null;
      state.domaBalance = null;
      state.sepoliaError = null;
      state.domaError = null;
      renderBalances();
      updateBridgeButton();
      return;
    }
    state.sepoliaError = null;
    state.domaError = null;
    renderBalances();
    try {
      state.sepoliaBalance = await Burin.rpc.balance(wallet.account, Burin.config.sepolia.rpc);
    } catch (e) {
      state.sepoliaBalance = null;
      state.sepoliaError = e.message || 'Sepolia balance unavailable';
    }
    try {
      state.domaBalance = await Burin.rpc.balance(wallet.account, Burin.config.doma.rpc);
    } catch (e) {
      state.domaBalance = null;
      state.domaError = e.message || 'Doma Testnet RPC unavailable';
    }
    renderBalances();
    updateBridgeButton();
  }

  function buildTransaction(amountText) {
    var wallet = Burin.wallet.getState();
    if (!wallet.connected || !wallet.account) throw new Error('Wallet not connected');
    var check = Burin.units.validateAmount(amountText || state.amount, state.sepoliaBalance);
    if (!check.ok) throw new Error(check.message);
    var amountIn = check.value;
    var data = Burin.abi.encode('0x09fc8843', [
      Burin.abi.word(200000),
      Burin.abi.word(64),
      Burin.abi.word(0)
    ]);
    return {
      to: Burin.config.l1StandardBridge,
      data: data,
      value: Burin.units.hex(amountIn),
      gas: '0x30d40'
    };
  }

  function review() {
    var wallet = Burin.wallet.getState();
    if (!wallet.connected) {
      Burin.ui.status(statusEl, 'Connect a wallet first.', 'error');
      return;
    }
    var check = Burin.units.validateAmount(state.amount, state.sepoliaBalance);
    if (!check.ok) {
      Burin.ui.status(statusEl, check.message, 'error');
      return;
    }
    var tx;
    try { tx = buildTransaction(state.amount); }
    catch (e) { Burin.ui.status(statusEl, e.message, 'error'); return; }
    state.reviewTx = tx;
    Burin.tx.review(reviewEl, tx, [
      { label: 'Network', value: 'Sepolia' },
      { label: 'Recipient', value: wallet.account },
      { label: 'Value', value: state.amount + ' ETH' },
      { label: 'Operation', value: 'Bridge ETH to Doma Testnet' },
      { label: 'Destination', value: 'Doma Testnet (unverified settlement)' }
    ], async function onConfirm() {
      if (state.sending) return;
      state.sending = true;
      updateBridgeButton();
      try {
        var hash = await Burin.wallet.send(state.reviewTx);
        Burin.tx.track(hash, 'Bridge ETH to Doma', Burin.wallet.getState().account, receiptEl);
        Burin.tx.renderActivity(activityEl, 'Bridge ETH to Doma');
        Burin.ui.status(statusEl, 'Source transaction submitted. Destination settlement is not verified by this page.', 'success');
      } catch (e) {
        Burin.ui.status(receiptEl, e.message || 'Transaction failed', 'error');
      } finally {
        state.sending = false;
        updateBridgeButton();
      }
    }, function onCancel() {
      if (reviewEl) reviewEl.innerHTML = '';
      state.reviewTx = null;
    });
  }

  function addDoma() {
    Burin.wallet.addDoma().then(function (ok) {
      Burin.ui.status(statusEl, ok ? 'Doma Testnet added to wallet.' : 'Could not add Doma Testnet.', ok ? 'success' : 'error');
    });
  }

  function init() {
    Burin.tx.renderActivity(activityEl, 'Bridge ETH to Doma');
    if (bridgeButton) bridgeButton.addEventListener('click', review);
    if (addDomaButton) addDomaButton.addEventListener('click', addDoma);
    if (amountInput) {
      amountInput.addEventListener('input', function () {
        state.amount = amountInput.value.trim();
        updateBridgeButton();
      });
      amountInput.addEventListener('change', function () { state.amount = amountInput.value.trim(); updateBridgeButton(); });
    }
    Burin.wallet.subscribe(function (wallet) {
      if (wallet.connected) {
        refreshBalances();
        Burin.ui.status(statusEl, 'Wallet connected.', 'info');
      } else {
        state.sepoliaBalance = null;
        state.domaBalance = null;
        state.sepoliaError = null;
        state.domaError = null;
        renderBalances();
        Burin.ui.status(statusEl, 'Preview mode — no wallet connected', 'info');
      }
      updateBridgeButton();
      Burin.tx.renderActivity(activityEl, 'Bridge ETH to Doma');
    });
    updateBridgeButton();
  }

  Burin.bridge = {
    refreshBalances: refreshBalances,
    buildTransaction: buildTransaction,
    review: review,
    addDoma: addDoma
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.Burin = Burin;
})();
