(function () {
  'use strict';
  const K = window.CarouselKit || {};
  const WETH = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  const USDC = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
  const QUOTER = '0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3';
  const ROUTER = '0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E';
  const FEE = 3000;
  const STORAGE_KEY = 'carousel.swaps';
  const FLOOR_KEY = 'carousel.gasfloor';
  let provider = null;
  let account = null;
  let chainId = null;
  let quote = null;

  function status(text) { let el = document.getElementById('swap-status'); if (el) el.textContent = text; }
  function setDisabled(id, disabled) { let el = document.getElementById(id); if (el) el.disabled = !!disabled; }
  function weiFromEth(str) { let n = Number(str); if (!isFinite(n) || n <= 0) return null; return BigInt(Math.round(n * 1e18)); }
  function usdcToUnits(str) { const n = Number(str); if (!isFinite(n) || n < 0.01 || n > 1000) return null; return BigInt(Math.round(n * 1e6)); }
  function clearQuote() {
    quote = null;
    ['quoted-usdc','gas-estimate','usdc-per-gas'].forEach(function (id) { let el = document.getElementById(id); if (el) el.textContent = '-'; });
    let bar = document.getElementById('gas-bar'); if (bar) bar.style.width = '0%';
    setDisabled('swap-btn', true);
  }

  function padWord(hex) { return K.pad32 ? K.pad32(hex) : '0x' + String(hex || '').replace(/^0x/i, '').padStart(64, '0'); }
  function encodeQuote(amountIn) {
    let sel = 'c6a5026a';
    let tokenIn = padWord(WETH).slice(2);
    let tokenOut = padWord(USDC).slice(2);
    let fee = padWord('0x' + FEE.toString(16)).slice(2);
    const amt = padWord('0x' + amountIn.toString(16)).slice(2);
    let sqrtPriceLimit = padWord('0').slice(2);
    return '0x' + sel + tokenIn + tokenOut + fee + amt + sqrtPriceLimit;
  }
  function encodeSwap(amountIn, amountOutMinimum) {
    const sel = '04e45aaf';
    const tokenIn = padWord(WETH).slice(2);
    const tokenOut = padWord(USDC).slice(2);
    const fee = padWord('0x' + FEE.toString(16)).slice(2);
    const recipient = padWord(account).slice(2);
    const deadline = padWord('0x' + (Math.floor(Date.now() / 1000) + 1800).toString(16)).slice(2);
    const amountInW = padWord('0x' + amountIn.toString(16)).slice(2);
    const amountOutMinW = padWord('0x' + amountOutMinimum.toString(16)).slice(2);
    const sqrtPriceLimit = padWord('0').slice(2);
    return '0x' + sel + tokenIn + tokenOut + fee + recipient + deadline + amountInW + amountOutMinW + sqrtPriceLimit;
  }

  function checkQuote() {
    const ethStr = document.getElementById('eth-amount').value;
    const slippage = Number(document.getElementById('slippage-bps').value);
    const floorStr = document.getElementById('min-usdc-gas').value;
    const amountIn = weiFromEth(ethStr);
    const floorUnits = usdcToUnits(floorStr);
    if (!amountIn || amountIn < 100000000000000n) { status('Enter ETH from 0.0001.'); return; }
    if (!Number.isFinite(slippage) || slippage < 0 || slippage > 10000) { status('Slippage must be 0 to 10000 bps.'); return; }
    if (!floorUnits) { status('Floor must be 0.01 to 1000.'); return; }
    status('Checking quote...');
    const data = encodeQuote(amountIn);
    let rpc = (K.SEPOLIA_RPC || 'https://ethereum-sepolia-rpc.publicnode.com');
    K.rpcPost(rpc, 'eth_call', [{ to: QUOTER, data: data }, 'latest'], 8000)
      .then(function (result) {
        // QuoterV2 returns amountOut (uint256) then gasEstimate (uint256) ... parse first two words
        const hex = String(result || '0x').replace(/^0x/, '');
        const amountOut = BigInt('0x' + (hex.slice(0, 64) || '0'));
        const gasEstimate = BigInt('0x' + (hex.slice(64, 128) || '0'));
        if (gasEstimate === 0n) { status('Quoter returned no gas estimate.'); clearQuote(); return; }
        const perGas = amountOut * 100000n / gasEstimate;
        const perGasUsdc = Number(perGas) / 1e6;
        const floorPerGas = Number(floorUnits) / 1e6;
        document.getElementById('quoted-usdc').textContent = K.formatUsdc ? K.formatUsdc(amountOut, 6) : (Number(amountOut) / 1e6).toFixed(6);
        document.getElementById('gas-estimate').textContent = gasEstimate.toString();
        document.getElementById('usdc-per-gas').textContent = perGasUsdc.toFixed(6);
        document.getElementById('floor-value').textContent = floorStr;
        const pct = Math.min(100, Math.max(0, (perGasUsdc / Math.max(floorPerGas, 0.000001)) * 50));
        const bar = document.getElementById('gas-bar'); if (bar) bar.style.width = pct + '%';
        if (perGas < floorUnits) { status('Quoted USDC per gas unit is below your floor.'); setDisabled('swap-btn', true); return; }
        const slippageBps = BigInt(slippage);
        const amountOutMinimum = amountOut * (10000n - slippageBps) / 10000n;
        quote = { amountIn: amountIn, amountOut: amountOut, gasEstimate: gasEstimate, perGas: perGas, amountOutMinimum: amountOutMinimum };
        document.getElementById('review-value').textContent = K.formatWei ? K.formatWei(amountIn) : amountIn.toString();
        document.getElementById('review-minimum').textContent = K.formatUsdc ? K.formatUsdc(amountOutMinimum, 6) : (Number(amountOutMinimum) / 1e6).toFixed(6);
        document.getElementById('review-gas').textContent = gasEstimate.toString();
        document.getElementById('review-per-gas').textContent = perGasUsdc.toFixed(6);
        document.getElementById('review-calldata').textContent = encodeSwap(amountIn, amountOutMinimum);
        setDisabled('swap-btn', false);
        status('Quote ready. Swap enabled.');
        try { K.storageSet(FLOOR_KEY, floorStr); } catch (e) {}
      })
      .catch(function (e) { status('Quote failed: ' + (e && e.message ? e.message : e)); clearQuote(); });
  }

  function doSwap() {
    if (!quote || !provider || !account) { status('Connect wallet and check quote first.'); return; }
    const calldata = encodeSwap(quote.amountIn, quote.amountOutMinimum);
    provider.request({ method: 'eth_sendTransaction', params: [{ from: account, to: ROUTER, value: '0x' + quote.amountIn.toString(16), data: calldata }] })
      .then(function (txHash) {
        status('Transaction sent: ' + txHash);
        const rpc = K.SEPOLIA_RPC || 'https://ethereum-sepolia-rpc.publicnode.com';
        K.pollReceipt(txHash, rpc, function (receipt) {
          status('Confirmed in block ' + receipt.blockNumber);
          // refresh balances best-effort
          K.rpcPost(rpc, 'eth_getBalance', [account, 'latest'], 8000).catch(function () {});
          const swaps = [];
          try { const raw = K.storageGet(STORAGE_KEY); if (raw) JSON.parse(raw).forEach(function (x) { swaps.push(x); }); } catch (e) {}
          swaps.push({ hash: txHash, usdcPerGas: quote.perGas.toString(), amountIn: quote.amountIn.toString() });
          try { K.storageSet(STORAGE_KEY, JSON.stringify(swaps)); } catch (e) {}
        }, 4000);
      })
      .catch(function (e) { status('Swap failed: ' + (e && e.message ? e.message : e)); });
  }

  function init() {
    try {
      ['eth-amount','slippage-bps','min-usdc-gas'].forEach(function (id) {
        let el = document.getElementById(id);
        if (el) el.addEventListener('input', clearQuote);
      });
      const checkBtn = document.getElementById('check-quote');
      if (checkBtn) checkBtn.addEventListener('click', checkQuote);
      const swapBtn = document.getElementById('swap-btn');
      if (swapBtn) swapBtn.addEventListener('click', doSwap);
      // load saved floor
      try {
        const saved = K.storageGet ? K.storageGet(FLOOR_KEY) : null;
        if (saved) { const el = document.getElementById('min-usdc-gas'); if (el) el.value = saved; }
      } catch (e) {}
      // wallet discovery
      const wallets = K.discoverWallets ? K.discoverWallets() : [];
      if (wallets && wallets.length) { provider = wallets[0].provider; }
      const chip = document.querySelector('[data-testid="wallet-chip"]');
      if (chip) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('data-testid', 'connect-btn');
        btn.textContent = 'Connect wallet';
        btn.addEventListener('click', function () {
          if (!provider) { status('No wallet found. Install a browser wallet to continue.'); return; }
          provider.request({ method: 'eth_requestAccounts' }).then(function (accs) {
            account = accs && accs[0] ? accs[0] : null;
            return provider.request({ method: 'eth_chainId' });
          }).then(function (id) { chainId = id; status('Connected ' + (K.shortAddress ? K.shortAddress(account) : account)); }).catch(function (e) { status(e && e.message ? e.message : 'Connection failed.'); });
        });
        chip.appendChild(btn);
      }
      status('Ready.');
    } catch (e) {
      status('Swap could not start: ' + (e && e.message ? e.message : e));
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
