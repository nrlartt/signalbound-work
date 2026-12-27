(function () {
  'use strict';
  const K = window.CueclothKit;
  const RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
  const WETH = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  const USDC = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
  const QUOTER = '0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3';
  const ROUTER = '0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E';
  const FEE = 3000;
  const LIMIT_KEY = 'cuecloth.nextblock';
  const SWAPS_KEY = 'cuecloth.swaps';

  const statusEl = document.getElementById('swap-status');
  const waitEl = document.getElementById('wait-message');
  const ethAmountEl = document.getElementById('eth-amount');
  const slippageEl = document.getElementById('slippage-bps');
  const limitEl = document.getElementById('limit-bps');
  const startBtn = document.getElementById('start-confirmation');
  const swapBtn = document.getElementById('swap-btn');
  const firstBlockEl = document.getElementById('first-block');
  const nextBlockEl = document.getElementById('next-block');
  const firstOutputEl = document.getElementById('first-output');
  const nextOutputEl = document.getElementById('next-output');
  const fallEl = document.getElementById('fall-bps');
  const firstBar = document.getElementById('first-bar');
  const nextBar = document.getElementById('next-bar');
  const reviewEl = document.getElementById('write-summary');
  const ethBalanceEl = document.getElementById('eth-balance');
  const usdcBalanceEl = document.getElementById('usdc-balance');

  let provider = null;
  let account = null;
  let chainId = null;
  let firstBlock = null;
  let firstQuote = null;
  let nextBlock = null;
  let nextQuote = null;
  let fallBps = 0;
  let waiting = false;
  let waitTimer = null;
  let receiptStop = null;
  let amountOutMinimum = 0n;

  function notice(msg, cls) {
    if (statusEl) { statusEl.textContent = msg; statusEl.className = 'status ' + (cls || ''); }
  }

  function pad(v) { return K.pad32(v); }
  function encodeQuote(amountWei) {
    return '0xc6a5026a' +
      pad(WETH) + pad(USDC) + pad(amountWei) + pad(FEE) + pad(0);
  }
  function encodeSwap(amountWei, minOut, recipient, deadline) {
    return '0x04e45aaf' +
      pad(WETH) + pad(USDC) + pad(FEE) + pad(recipient) + pad(deadline) +
      pad(amountWei) + pad(minOut) + pad(0);
  }

  function quote(amountWei) {
    return K.rpc(RPC, 'eth_call', [{ to: QUOTER, data: encodeQuote(amountWei) }, 'latest'])
      .then(function (res) {
        const hex = String(res).replace(/^0x/, '');
        return BigInt('0x' + hex.slice(0, 64));
      });
  }

  function blockNumber() {
    return K.rpc(RPC, 'eth_blockNumber', []).then(function (n) { return parseInt(n, 16); });
  }

  function parseEth() {
    const v = ethAmountEl.value.trim();
    if (!/^\d+(\.\d+)?$/.test(v)) return null;
    const parts = v.split('.');
    const whole = parts[0];
    const frac = (parts[1] || '').padEnd(18, '0').slice(0, 18);
    try { return BigInt(whole) * 1000000000000000000n + BigInt(frac || '0'); } catch (e) { return null; }
  }

  function refreshBalances() {
    if (!account) { ethBalanceEl.textContent = '-'; usdcBalanceEl.textContent = '-'; return; }
    K.rpc(RPC, 'eth_getBalance', [account, 'latest']).then(function (b) {
      ethBalanceEl.textContent = K.formatWei(b);
    }).catch(function () { ethBalanceEl.textContent = 'unavailable'; });
    let data = '0x70a08231' + pad(account);
    K.rpc(RPC, 'eth_call', [{ to: USDC, data: data }, 'latest']).then(function (r) {
      usdcBalanceEl.textContent = K.formatUsdc(r);
    }).catch(function () { usdcBalanceEl.textContent = 'unavailable'; });
  }

  function clearConfirmation() {
    if (waitTimer) { clearTimeout(waitTimer); waitTimer = null; }
    waiting = false;
    firstBlock = null; firstQuote = null; nextBlock = null; nextQuote = null; fallBps = 0; amountOutMinimum = 0n;
    firstBlockEl.textContent = '-'; nextBlockEl.textContent = '-';
    firstOutputEl.textContent = '-'; nextOutputEl.textContent = '-';
    fallEl.textContent = '0';
    firstBar.style.height = '2rem'; nextBar.style.height = '2rem';
    swapBtn.disabled = true;
    waitEl.textContent = 'No confirmation running.';
    renderReview();
  }

  function renderReview() {
    let amountWei = parseEth();
    const value = amountWei ? amountWei.toString() : '0';
    const calldata = amountWei && nextQuote ? encodeSwap(amountWei, amountOutMinimum, account || '0x0', Math.floor(Date.now() / 1000) + 1200) : '-';
    reviewEl.innerHTML = '<details><summary>Transaction review</summary>' +
      '<p>Router: ' + ROUTER + '</p>' +
      '<p>Selector: 0x04e45aaf</p>' +
      '<p>Value: ' + value + '</p>' +
      '<p>amountOutMinimum: ' + amountOutMinimum.toString() + '</p>' +
      '<p>First block: ' + (firstBlock === null ? '-' : firstBlock) + '</p>' +
      '<p>Next block: ' + (nextBlock === null ? '-' : nextBlock) + '</p>' +
      '<p>Fall: ' + fallBps + ' bps</p>' +
      '<p>Calldata: ' + calldata + '</p>' +
      '</details>';
  }

  function updateBars() {
    const max = firstQuote && nextQuote ? (firstQuote > nextQuote ? firstQuote : nextQuote) : 1n;
    const fh = firstQuote ? Math.max(2, Number(firstQuote * 100n / max)) : 2;
    const nh = nextQuote ? Math.max(2, Number(nextQuote * 100n / max)) : 2;
    firstBar.style.height = fh + 'px';
    nextBar.style.height = nh + 'px';
  }

  function finishConfirmation() {
    waiting = false;
    if (waitTimer) { clearTimeout(waitTimer); waitTimer = null; }
    if (firstQuote === null || nextQuote === null) return;
    if (nextQuote < firstQuote) {
      fallBps = Number((firstQuote - nextQuote) * 10000n / firstQuote);
    } else {
      fallBps = 0;
    }
    const limit = parseInt(limitEl.value, 10) || 25;
    if (fallBps > limit) {
      swapBtn.disabled = true;
      waitEl.textContent = 'Next-block quote fell more than your limit.';
    } else {
      const slippage = parseInt(slippageEl.value, 10) || 50;
      amountOutMinimum = nextQuote * BigInt(10000 - slippage) / 10000n;
      swapBtn.disabled = false;
      waitEl.textContent = 'Confirmation complete.';
    }
    firstBlockEl.textContent = firstBlock;
    nextBlockEl.textContent = nextBlock;
    firstOutputEl.textContent = K.formatUsdc(firstQuote);
    nextOutputEl.textContent = K.formatUsdc(nextQuote);
    fallEl.textContent = fallBps;
    updateBars();
    renderReview();
  }

  function pollNextBlock() {
    if (!waiting) return;
    waitTimer = setTimeout(function () {
      blockNumber().then(function (bn) {
        if (bn > firstBlock) {
          nextBlock = bn;
          let amountWei = parseEth();
          return quote(amountWei).then(function (q) {
            nextQuote = q;
            finishConfirmation();
          });
        }
        waitEl.textContent = 'Waiting for the next block.';
        pollNextBlock();
      }).catch(function () {
        waitEl.textContent = 'Waiting for the next block.';
        pollNextBlock();
      });
    }, 4000);
  }

  function startConfirmation() {
    let amountWei = parseEth();
    if (!amountWei) { notice('Enter a valid ETH amount.', 'error'); return; }
    clearConfirmation();
    waiting = true;
    waitEl.textContent = 'Waiting for the next block.';
    blockNumber().then(function (bn) {
      firstBlock = bn;
      firstBlockEl.textContent = bn;
      return quote(amountWei);
    }).then(function (q) {
      firstQuote = q;
      firstOutputEl.textContent = K.formatUsdc(q);
      updateBars();
      renderReview();
      pollNextBlock();
    }).catch(function (e) {
      clearConfirmation();
      notice('Could not quote: ' + (e && e.message ? e.message : e), 'error');
    });
  }

  function doSwap() {
    if (!provider || !account) { notice('Connect a wallet first.', 'error'); return; }
    const amountWei = parseEth();
    if (!amountWei || !nextQuote) return;
    const deadline = Math.floor(Date.now() / 1000) + 1200;
    const data = encodeSwap(amountWei, amountOutMinimum, account, deadline);
    provider.request({ method: 'eth_sendTransaction', params: [{ from: account, to: ROUTER, value: '0x' + amountWei.toString(16), data: data }] })
      .then(function (hash) {
        notice('Submitted ' + hash, '');
        swapBtn.disabled = true;
        K.pollReceipt(hash, function (receipt) {
          refreshBalances();
          try {
            const prev = JSON.parse(K.storage.get(SWAPS_KEY) || '[]');
            prev.push({ hash: hash, amountWei: amountWei.toString(), amountOutMinimum: amountOutMinimum.toString(), at: new Date().toISOString() });
            K.storage.set(SWAPS_KEY, JSON.stringify(prev));
          } catch (e) {}
          notice('Swap confirmed: ' + hash, '');
        }, function () {}, 4000);
      }).catch(function (e) { notice('Swap failed: ' + (e && e.message ? e.message : e), 'error'); });
  }

  function cancelWait() { if (waiting) clearConfirmation(); }

  if (ethAmountEl) ethAmountEl.addEventListener('input', function () { cancelWait(); renderReview(); });
  if (slippageEl) slippageEl.addEventListener('input', function () { cancelWait(); });
  if (limitEl) {
    limitEl.addEventListener('input', function () {
      cancelWait();
      try { K.storage.set(LIMIT_KEY, limitEl.value); } catch (e) {}
    });
    const saved = K.storage.get(LIMIT_KEY);
    if (saved) limitEl.value = saved;
  }
  if (startBtn) startBtn.addEventListener('click', startConfirmation);
  if (swapBtn) swapBtn.addEventListener('click', doSwap);

  function initWallet() {
    const wallets = K.discoverWallets();
    if (!wallets.length) { notice('No wallet found. Install a browser wallet to continue.', 'error'); return; }
    provider = wallets[0].provider;
    provider.request({ method: 'eth_requestAccounts' }).then(function (accs) {
      account = accs && accs[0];
      return provider.request({ method: 'eth_chainId' });
    }).then(function (cid) {
      chainId = cid;
      if (cid !== '0xaa36a7') notice('Switch to Sepolia', 'error');
      refreshBalances();
    }).catch(function (e) { notice(e && e.message ? e.message : 'Wallet error', 'error'); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { initWallet(); renderReview(); });
  else { initWallet(); renderReview(); }
})();
