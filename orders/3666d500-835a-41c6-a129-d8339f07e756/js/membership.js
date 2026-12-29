(function(){
  'use strict';
  var D = window.SilverData || {};
  var G = window.SilverGuild || {};
  var MEM_KEY = 'silverplate.membership';
  var WALLET_KEY = 'silverplate.wallet';
  var chainId = (D.chain && D.chain.id) || 11155111;
  var wethAddress = (D.weth && D.weth.address) || '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';

  var providerSelect = document.getElementById('provider-select');
  var connectBtn = document.getElementById('connect-wallet');
  var disconnectBtn = document.getElementById('disconnect-wallet');
  var accountEl = document.getElementById('account');
  var networkEl = document.getElementById('network');
  var ethBalanceEl = document.getElementById('eth-balance');
  var wethBalanceEl = document.getElementById('weth-balance');
  var walletStatus = document.getElementById('wallet-status');
  var pledgeText = document.getElementById('pledge-text');
  var signBtn = document.getElementById('sign-pledge');
  var pledgeStatus = document.getElementById('pledge-status');
  var signatureEl = document.getElementById('signature');
  var copyBtn = document.getElementById('copy-signature');
  var wrapAmount = document.getElementById('wrap-amount');
  var reviewBtn = document.getElementById('review-wrap');
  var reviewBox = document.getElementById('wrap-review');
  var reviewAmount = document.getElementById('review-amount');
  var confirmBtn = document.getElementById('confirm-wrap');
  var wrapStatus = document.getElementById('wrap-status');

  var account = null;
  var currentProvider = null;
  var pendingTx = null;
  var cancelPoll = null;

  function readJson(key, fallback){
    try {
      var raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function writeJson(key, value){
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }
  function removeKey(key){ try { localStorage.removeItem(key); } catch (e) {} }
  function setStatus(el, message, type){
    if(!el) return;
    el.textContent = message;
    el.className = 'status' + (type ? ' ' + type : '');
  }
  function weiToEth(hex){
    try { return Number(BigInt(hex)) / 1e18; } catch (e) { return 0; }
  }
  function formatEth(value){ return value.toFixed(6).replace(/\.?0+$/, '') || '0'; }
  function today(){ return new Date().toISOString().slice(0, 10); }
  function normalize(address){ return address ? String(address).toLowerCase() : ''; }
  function hasProvider(){ return !!G.getProvider && !!G.getProvider(); }

  function updatePledgeText(){
    if(!pledgeText) return;
    var address = account || 'not connected';
    pledgeText.textContent = 'I will protect silver plates from light and damp — ' + address + ' — ' + today();
  }

  function setWalletUi(connected){
    if(signBtn) signBtn.disabled = !connected || !hasProvider();
    if(reviewBtn) reviewBtn.disabled = !connected || !hasProvider();
    if(confirmBtn) confirmBtn.disabled = !connected || !hasProvider() || !reviewBox || reviewBox.hidden;
    if(disconnectBtn) disconnectBtn.disabled = !connected;
  }

  function populateProviders(){
    if(!providerSelect) return;
    providerSelect.innerHTML = '';
    var providers = (G.discoverProviders && G.discoverProviders()) || [];
    if(!providers.length && window.ethereum){
      providers = [{ info: { name: 'Injected wallet' }, provider: window.ethereum }];
    }
    providers.forEach(function(entry, index){
      var option = document.createElement('option');
      option.value = String(index);
      option.textContent = (entry.info && entry.info.name) || 'Wallet ' + (index + 1);
      providerSelect.appendChild(option);
    });
    if(!providers.length){
      var option = document.createElement('option');
      option.value = '';
      option.textContent = 'No wallet detected';
      providerSelect.appendChild(option);
      providerSelect.disabled = true;
    } else {
      providerSelect.disabled = false;
    }
  }

  function selectedProviderFromSelect(){
    var providers = (G.discoverProviders && G.discoverProviders()) || [];
    if(!providers.length && window.ethereum){ providers = [{ provider: window.ethereum }]; }
    var index = Number(providerSelect ? providerSelect.value : 0);
    return providers[index] ? providers[index].provider : (window.ethereum || null);
  }

  function bindProviderEvents(provider){
    if(!provider || !provider.on) return;
    provider.on('accountsChanged', function(accounts){
      account = accounts && accounts[0] ? accounts[0] : null;
      if(account){
        writeJson(WALLET_KEY, { account: normalize(account), chainId: chainId });
      } else {
        removeKey(WALLET_KEY);
      }
      refreshWallet();
    });
    provider.on('chainChanged', function(){ refreshWallet(); });
  }

  async function refreshWallet(){
    var provider = currentProvider || G.getProvider();
    if(provider) G.setSelectedProvider(provider);
    if(!provider){
      account = null;
      if(accountEl) accountEl.textContent = 'Not connected';
      if(networkEl) networkEl.textContent = 'No wallet';
      if(ethBalanceEl) ethBalanceEl.textContent = '—';
      if(wethBalanceEl) wethBalanceEl.textContent = '—';
      updatePledgeText();
      setWalletUi(false);
      setStatus(walletStatus, 'No wallet detected. Browsing and preview remain available.', '');
      return;
    }
    try {
      var accounts = await G.getAccounts();
      account = accounts && accounts[0] ? accounts[0] : null;
      var chainHex = await G.getChainId();
      var numericChain = parseInt(chainHex, 16);
      if(networkEl) networkEl.textContent = numericChain === chainId ? 'Sepolia (11155111)' : 'Chain ' + numericChain;
      if(account){
        if(accountEl) accountEl.textContent = account;
        var ethHex = await G.getEthBalance(account);
        var wethHex = await G.getWethBalance(account);
        if(ethBalanceEl) ethBalanceEl.textContent = formatEth(weiToEth(ethHex)) + ' ETH';
        if(wethBalanceEl) wethBalanceEl.textContent = formatEth(weiToEth(wethHex)) + ' WETH';
        setStatus(walletStatus, 'Wallet connected on ' + (numericChain === chainId ? 'Sepolia' : 'unsupported chain') + '.', numericChain === chainId ? 'success' : 'error');
      } else {
        if(accountEl) accountEl.textContent = 'Not connected';
        if(ethBalanceEl) ethBalanceEl.textContent = '—';
        if(wethBalanceEl) wethBalanceEl.textContent = '—';
        setStatus(walletStatus, 'Wallet available. Connect to use signing and wrapping.', '');
      }
    } catch (e) {
      setStatus(walletStatus, 'Could not read wallet state: ' + (e && e.message ? e.message : e), 'error');
    }
    updatePledgeText();
    setWalletUi(!!account);
  }

  async function connect(){
    var provider = selectedProviderFromSelect();
    if(!provider){ setStatus(walletStatus, 'No wallet provider available.', 'error'); return; }
    currentProvider = provider;
    G.setSelectedProvider(provider);
    bindProviderEvents(provider);
    try {
      var accounts = await G.connectWallet();
      account = accounts && accounts[0] ? accounts[0] : null;
      if(account){
        writeJson(WALLET_KEY, { account: normalize(account), chainId: chainId });
      }
      await refreshWallet();
    } catch (e) {
      setStatus(walletStatus, 'Connection failed: ' + (e && e.message ? e.message : e), 'error');
    }
  }

  function disconnect(){
    account = null;
    currentProvider = null;
    G.setSelectedProvider(null);
    removeKey(WALLET_KEY);
    if(reviewBox) reviewBox.hidden = true;
    refreshWallet();
    setStatus(walletStatus, 'Disconnected locally. Wallet provider remains available.', '');
  }

  async function signPledge(){
    if(!account){ setStatus(pledgeStatus, 'Connect a wallet first.', 'error'); return; }
    try {
      await G.ensureSepolia();
      var message = 'I will protect silver plates from light and damp — ' + account + ' — ' + today();
      var signature = await G.personalSign(message, account);
      if(signatureEl) signatureEl.textContent = signature;
      writeJson(MEM_KEY, Object.assign(readJson(MEM_KEY, {}), { pledge: { address: normalize(account), date: today(), signature: signature } }));
      setStatus(pledgeStatus, 'Pledge signed. No transaction was sent.', 'success');
    } catch (e) {
      setStatus(pledgeStatus, 'Signing failed: ' + (e && e.message ? e.message : e), 'error');
    }
  }

  function copySignature(){
    var text = signatureEl ? signatureEl.textContent : '';
    if(!text || text === 'No signature yet'){ setStatus(pledgeStatus, 'No signature to copy.', 'error'); return; }
    try {
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(text);
      } else {
        var area = document.createElement('textarea');
        area.value = text;
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
      setStatus(pledgeStatus, 'Signature copied.', 'success');
    } catch (e) {
      setStatus(pledgeStatus, 'Copy failed: ' + (e && e.message ? e.message : e), 'error');
    }
  }

  function reviewWrap(){
    if(!account){ setStatus(wrapStatus, 'Connect a wallet first.', 'error'); return; }
    var amountText = wrapAmount ? wrapAmount.value.trim() : '';
    if(!/^\d+(\.\d+)?$/.test(amountText)){ setStatus(wrapStatus, 'Enter a valid ETH amount.', 'error'); return; }
    var amount = Number(amountText);
    if(!isFinite(amount) || amount < 0.0001){ setStatus(wrapStatus, 'Minimum wrap amount is 0.0001 ETH.', 'error'); return; }
    G.getEthBalance(account).then(function(hex){
      var available = weiToEth(hex);
      var max = available - 0.001;
      if(amount > max){ setStatus(wrapStatus, 'Amount exceeds available ETH minus 0.001 ETH.', 'error'); return; }
      if(reviewAmount) reviewAmount.textContent = amountText;
      if(reviewBox) reviewBox.hidden = false;
      setWalletUi(true);
      setStatus(wrapStatus, 'Review the wrap, then confirm in your wallet.', '');
    }).catch(function(e){
      setStatus(wrapStatus, 'Could not read ETH balance: ' + (e && e.message ? e.message : e), 'error');
    });
  }

  async function confirmWrap(){
    if(!account){ setStatus(wrapStatus, 'Connect a wallet first.', 'error'); return; }
    if(!reviewBox || reviewBox.hidden){ setStatus(wrapStatus, 'Review the wrap first.', 'error'); return; }
    var amountText = wrapAmount ? wrapAmount.value.trim() : '';
    var valueWei = BigInt(Math.round(Number(amountText) * 1e18)).toString();
    try {
      await G.ensureSepolia();
      setStatus(wrapStatus, 'Opening wallet for wrap transaction.', '');
      var txHash = await G.wrapEth(valueWei);
      pendingTx = txHash;
      writeJson(MEM_KEY, Object.assign(readJson(MEM_KEY, {}), { lastWrap: { txHash: txHash, amount: amountText, status: 'pending', startedAt: new Date().toISOString() } }));
      setStatus(wrapStatus, 'Transaction submitted: ' + txHash + '. Checking receipt.', '');
      if(cancelPoll) cancelPoll();
      cancelPoll = G.pollReceipt(txHash, function(error, receipt){
        if(error){
          writeJson(MEM_KEY, Object.assign(readJson(MEM_KEY, {}), { lastWrap: { txHash: txHash, amount: amountText, status: 'error', error: String(error && error.message ? error.message : error) } }));
          setStatus(wrapStatus, 'Receipt check failed: ' + (error && error.message ? error.message : error), 'error');
          return;
        }
        var statusValue = receipt && receipt.status === '0x1' ? 'success' : 'failed';
        writeJson(MEM_KEY, Object.assign(readJson(MEM_KEY, {}), { lastWrap: { txHash: txHash, amount: amountText, status: statusValue, blockNumber: receipt && receipt.blockNumber } }));
        setStatus(wrapStatus, statusValue === 'success' ? 'Wrap confirmed in block ' + receipt.blockNumber + '.' : 'Wrap transaction failed.', statusValue === 'success' ? 'success' : 'error');
        refreshWallet();
      }, 4000);
    } catch (e) {
      setStatus(wrapStatus, 'Wrap failed: ' + (e && e.message ? e.message : e), 'error');
    }
  }

  populateProviders();
  if(providerSelect) providerSelect.addEventListener('change', function(){
    currentProvider = selectedProviderFromSelect();
    if(currentProvider) G.setSelectedProvider(currentProvider);
    bindProviderEvents(currentProvider);
    refreshWallet();
  });
  if(connectBtn) connectBtn.addEventListener('click', connect);
  if(disconnectBtn) disconnectBtn.addEventListener('click', disconnect);
  if(signBtn) signBtn.addEventListener('click', signPledge);
  if(copyBtn) copyBtn.addEventListener('click', copySignature);
  if(reviewBtn) reviewBtn.addEventListener('click', reviewWrap);
  if(confirmBtn) confirmBtn.addEventListener('click', confirmWrap);

  currentProvider = selectedProviderFromSelect();
  if(currentProvider){ G.setSelectedProvider(currentProvider); bindProviderEvents(currentProvider); }
  var stored = readJson(WALLET_KEY, null);
  if(stored && stored.account){ account = stored.account; }
  refreshWallet();
  updatePledgeText();
})();