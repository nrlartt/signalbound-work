(function () {
  'use strict';

  var BrassData = window.BrassData || {};
  var Brasswell = window.Brasswell || {};
  var wethAddress = BrassData.wethAddress || '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  var sepoliaChainId = BrassData.sepoliaChainId || '0xaa36a7';
  var rpcUrl = BrassData.sepoliaRpc || 'https://ethereum-sepolia-rpc.publicnode.com';
  var providers = [];
  var provider = null;
  var account = null;
  var chainId = null;
  var pendingDeposit = null;
  var ethBalanceWei = null;

  function setStatus(message, type) {
    if (typeof Brasswell.setStatus === 'function') {
      Brasswell.setStatus(message, type);
      return;
    }
    var status = document.getElementById('status');
    if (status) {
      status.textContent = message;
      status.classList.remove('error', 'success');
      if (type) status.classList.add(type);
    }
  }

  function rpcCall(method, params) {
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 8000);
    return fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params || [] }),
      signal: controller.signal
    }).then(function (response) {
      clearTimeout(timeout);
      if (!response.ok) throw new Error('RPC request failed');
      return response.json();
    }).then(function (json) {
      if (json.error) throw new Error(json.error.message || 'RPC error');
      return json.result;
    }).catch(function (error) {
      clearTimeout(timeout);
      throw error;
    });
  }

  function utf8ToHex(text) {
    var bytes = new TextEncoder().encode(text);
    var hex = '0x';
    bytes.forEach(function (byte) {
      hex += byte.toString(16).padStart(2, '0');
    });
    return hex;
  }

  function formatEth(weiBigInt) {
    var wei = BigInt(weiBigInt);
    var base = BigInt('1000000000000000000');
    var whole = wei / base;
    var frac = (wei % base).toString().padStart(18, '0').slice(0, 6);
    return whole.toString() + '.' + frac;
  }

  function renderProviders() {
    var list = document.getElementById('provider-list');
    if (!list) return;
    list.innerHTML = '';
    if (!providers.length) {
      var empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = 'No EIP-6963 wallet announced. window.ethereum will be used if available.';
      list.appendChild(empty);
      return;
    }
    providers.forEach(function (item) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'secondary';
      button.textContent = (item.info && item.info.name) ? item.info.name : 'Wallet';
      button.addEventListener('click', function () {
        provider = item.provider;
        setStatus('Selected ' + ((item.info && item.info.name) || 'wallet') + '.', 'success');
      });
      list.appendChild(button);
    });
  }

  function updateAccountView() {
    var accountEl = document.getElementById('account-address');
    var chainEl = document.getElementById('chain-id');
    if (accountEl) accountEl.textContent = account || 'Not connected';
    if (chainEl) chainEl.textContent = chainId || 'Unknown';
  }

  function readBalances() {
    if (!account) return;
    rpcCall('eth_getBalance', [account, 'latest']).then(function (result) {
      ethBalanceWei = BigInt(result);
      var el = document.getElementById('eth-balance');
      if (el) el.textContent = formatEth(ethBalanceWei);
      setStatus('Sepolia balance updated.', 'success');
    }).catch(function (error) {
      setStatus('Sepolia balance could not be read: ' + (error && error.message ? error.message : error) + '. Use Retry RPC.', 'error');
    });
    var data = '0x70a08231' + account.slice(2).toLowerCase().padStart(64, '0');
    rpcCall('eth_call', [{ to: wethAddress, data: data }, 'latest']).then(function (result) {
      var weth = BigInt(result);
      var el = document.getElementById('weth-balance');
      if (el) el.textContent = formatEth(weth);
    }).catch(function (error) {
      setStatus('WETH balance could not be read: ' + (error && error.message ? error.message : error) + '. Use Retry RPC.', 'error');
    });
  }

  function connect() {
    var target = provider || window.ethereum;
    if (!target || typeof target.request !== 'function') {
      setStatus('No wallet provider is available.', 'error');
      return;
    }
    target.request({ method: 'eth_requestAccounts' }).then(function (accounts) {
      account = Array.isArray(accounts) && accounts.length ? accounts[0] : null;
      return target.request({ method: 'eth_chainId' });
    }).then(function (id) {
      chainId = id;
      updateAccountView();
      readBalances();
      setStatus('Wallet connected.', 'success');
    }).catch(function (error) {
      setStatus('Wallet connection failed: ' + (error && error.message ? error.message : error), 'error');
    });
  }

  function disconnect() {
    account = null;
    chainId = null;
    ethBalanceWei = null;
    pendingDeposit = null;
    updateAccountView();
    var eth = document.getElementById('eth-balance');
    var weth = document.getElementById('weth-balance');
    if (eth) eth.textContent = '0';
    if (weth) weth.textContent = '0';
    setStatus('Wallet disconnected.', 'success');
  }

  function ensureSepolia() {
    var target = provider || window.ethereum;
    if (!target || !account) {
      setStatus('Connect a wallet first.', 'error');
      return Promise.resolve(false);
    }
    if (chainId === sepoliaChainId) return Promise.resolve(true);
    return target.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: sepoliaChainId }] }).then(function () {
      chainId = sepoliaChainId;
      updateAccountView();
      readBalances();
      return true;
    }).catch(function (error) {
      if (error && error.code === 4902) {
        return target.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: sepoliaChainId,
            chainName: 'Sepolia',
            rpcUrls: [rpcUrl],
            nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 }
          }]
        }).then(function () {
          chainId = sepoliaChainId;
          updateAccountView();
          readBalances();
          return true;
        });
      }
      throw error;
    });
  }

  function switchChain() {
    ensureSepolia().then(function (ok) {
      if (ok) setStatus('Switched to Sepolia.', 'success');
    }).catch(function (error) {
      setStatus('Could not switch chains: ' + (error && error.message ? error.message : error), 'error');
    });
  }

  function signPromise() {
    var target = provider || window.ethereum;
    if (!target || !account) {
      setStatus('Connect a wallet before signing.', 'error');
      return;
    }
    ensureSepolia().then(function (ok) {
      if (!ok) return;
      var text = (document.getElementById('promise-text') || {}).value || '';
      var date = new Date().toISOString().slice(0, 10);
      var message = text + ' — ' + account + ' — ' + date;
      return target.request({ method: 'personal_sign', params: [utf8ToHex(message), account] });
    }).then(function (signature) {
      if (!signature) return;
      var output = document.getElementById('signature-output');
      if (output) output.textContent = signature;
      setStatus('Workshop promise signed.', 'success');
    }).catch(function (error) {
      setStatus('Signing failed: ' + (error && error.message ? error.message : error), 'error');
    });
  }

  function fallbackCopy(text) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    try {
      var copied = document.execCommand('copy');
      if (copied) {
        setStatus('Signature copied.', 'success');
      } else {
        setStatus('Could not copy signature.', 'error');
      }
    } catch (error) {
      setStatus('Could not copy signature.', 'error');
    }
    document.body.removeChild(textarea);
  }

  function copySignature() {
    var output = document.getElementById('signature-output');
    var text = output ? output.textContent : '';
    if (!text || text === 'None') {
      setStatus('No signature to copy.', 'error');
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        setStatus('Signature copied.', 'success');
      }).catch(function () {
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  function parseEthAmountToWei(value) {
    var str = String(value || '').trim();
    if (!/^\d+(\.\d+)?$/.test(str)) return null;
    var parts = str.split('.');
    var whole = parts[0];
    var frac = (parts[1] || '').slice(0, 18);
    if ((parts[1] || '').length > 18) return null;
    var fracPadded = (frac + '000000000000000000').slice(0, 18);
    return BigInt(whole) * BigInt('1000000000000000000') + BigInt(fracPadded || '0');
  }

  function reviewDeposit() {
    var amountStr = (document.getElementById('weth-amount') || {}).value;
    var amountWei = parseEthAmountToWei(amountStr);
    var minWei = BigInt('100000000000000');
    var gasReserveWei = BigInt('1000000000000000');
    if (amountWei === null) {
      setStatus('Enter a valid ETH amount with up to 18 decimal places.', 'error');
      return;
    }
    if (amountWei < minWei) {
      setStatus('Enter at least 0.0001 ETH.', 'error');
      return;
    }
    if (ethBalanceWei !== null) {
      var maxWei = ethBalanceWei - gasReserveWei;
      if (maxWei < minWei) {
        setStatus('Insufficient Sepolia ETH balance for the minimum deposit plus 0.001 ETH gas reserve.', 'error');
        return;
      }
      if (amountWei > maxWei) {
        setStatus('Amount exceeds balance minus 0.001 ETH gas reserve. Maximum: ' + formatEth(maxWei) + ' ETH.', 'error');
        return;
      }
    }
    pendingDeposit = amountWei;
    setStatus('Reviewing deposit of ' + amountStr + ' ETH into WETH (' + wethAddress + ').', 'success');
  }

  function sendDeposit() {
    var target = provider || window.ethereum;
    if (!target || !account) {
      setStatus('Connect a wallet before sending a deposit.', 'error');
      return;
    }
    if (pendingDeposit === null) {
      setStatus('Review the deposit before sending.', 'error');
      return;
    }
    ensureSepolia().then(function (ok) {
      if (!ok) return;
      var value = '0x' + pendingDeposit.toString(16);
      return target.request({
        method: 'eth_sendTransaction',
        params: [{ from: account, to: wethAddress, value: value, data: '0xd0e30db0' }]
      });
    }).then(function (hash) {
      if (!hash) return;
      setStatus('Deposit submitted: ' + hash, 'success');
      pollReceipt(target, hash, 0);
    }).catch(function (error) {
      setStatus('Deposit failed: ' + (error && error.message ? error.message : error), 'error');
    });
  }

  function pollReceipt(target, hash, attempts) {
    target.request({ method: 'eth_getTransactionReceipt', params: [hash] }).then(function (receipt) {
      if (receipt) {
        var receiptEl = document.getElementById('deposit-receipt');
        if (receiptEl) receiptEl.textContent = 'Transaction ' + hash + ' confirmed in block ' + receipt.blockNumber + '.';
        setStatus('WETH deposit confirmed.', 'success');
        readBalances();
        pendingDeposit = null;
      } else if (attempts < 30) {
        setTimeout(function () { pollReceipt(target, hash, attempts + 1); }, 2000);
      } else {
        setStatus('Deposit receipt not found yet. You can retry RPC to refresh balances.', 'error');
      }
    }).catch(function (error) {
      setStatus('Receipt polling failed: ' + (error && error.message ? error.message : error) + '. Use Retry RPC.', 'error');
    });
  }

  function bindEvents() {
    var connectButton = document.getElementById('connect-wallet');
    if (connectButton) connectButton.addEventListener('click', connect);
    var disconnectButton = document.getElementById('disconnect-wallet');
    if (disconnectButton) disconnectButton.addEventListener('click', disconnect);
    var switchButton = document.getElementById('switch-chain');
    if (switchButton) switchButton.addEventListener('click', switchChain);
    var retryButton = document.getElementById('retry-rpc');
    if (retryButton) retryButton.addEventListener('click', readBalances);
    var signButton = document.getElementById('sign-promise');
    if (signButton) signButton.addEventListener('click', signPromise);
    var copyButton = document.getElementById('copy-signature');
    if (copyButton) copyButton.addEventListener('click', copySignature);
    var reviewButton = document.getElementById('review-deposit');
    if (reviewButton) reviewButton.addEventListener('click', reviewDeposit);
    var sendButton = document.getElementById('send-deposit');
    if (sendButton) sendButton.addEventListener('click', sendDeposit);
  }

  function init() {
    window.addEventListener('eip6963:announceProvider', function (event) {
      if (event && event.detail && event.detail.provider) {
        providers.push(event.detail);
        renderProviders();
      }
    });
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    if (window.ethereum && !providers.length) {
      provider = window.ethereum;
    }
    renderProviders();
    bindEvents();
    updateAccountView();
    if (window.ethereum && typeof window.ethereum.on === 'function') {
      window.ethereum.on('accountsChanged', function (accounts) {
        account = Array.isArray(accounts) && accounts.length ? accounts[0] : null;
        updateAccountView();
        if (account) {
          readBalances();
        } else {
          ethBalanceWei = null;
          var eth = document.getElementById('eth-balance');
          var weth = document.getElementById('weth-balance');
          if (eth) eth.textContent = '0';
          if (weth) weth.textContent = '0';
        }
      });
      window.ethereum.on('chainChanged', function (id) {
        chainId = id;
        updateAccountView();
        if (account) readBalances();
      });
    }
  }

  var api = {
    connect: connect,
    disconnect: disconnect,
    switchChain: switchChain,
    signPromise: signPromise,
    reviewDeposit: reviewDeposit,
    sendDeposit: sendDeposit,
    readBalances: readBalances
  };

  window.BrasswellMembers = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
