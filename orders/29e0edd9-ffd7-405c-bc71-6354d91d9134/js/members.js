(function () {
  'use strict';

  var W = window.Whirligig || {};
  var storage = W.storage || {
    get: function (key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } },
    set: function (key, value) { try { window.localStorage.setItem(key, value); return true; } catch (e) { return false; } }
  };

  var TopData = window.TopData || { storageKeys: { members: 'whirligig.members' } };
  var keys = TopData.storageKeys || {};
  var membersKey = keys.members || 'whirligig.members';
  var RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  var SEPOLIA_CHAIN_ID = '0xaa36a7';
  var WETH_ADDRESS = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  var TIMEOUT_MS = 8000;

  var providers = [];
  var provider = null;
  var account = null;
  var chainId = null;
  var ethBalance = '0';
  var wethBalance = '0';
  var depositAmount = '';

  var statusEl = document.getElementById('members-status');
  var accountEl = document.getElementById('wallet-account');
  var chainEl = document.getElementById('wallet-chain');
  var ethBalanceEl = document.getElementById('wallet-balance');
  var wethBalanceEl = document.getElementById('weth-balance');
  var connectBtn = document.getElementById('connect-wallet');
  var disconnectBtn = document.getElementById('disconnect-wallet');
  var retryBtn = document.getElementById('retry-reads');
  var signBtn = document.getElementById('sign-promise');
  var signatureEl = document.getElementById('signature-output');
  var copyBtn = document.getElementById('copy-signature');
  var depositForm = document.getElementById('deposit-form');
  var amountEl = document.getElementById('deposit-amount');
  var reviewBtn = document.getElementById('review-deposit');
  var reviewBox = document.getElementById('deposit-review');
  var reviewText = document.getElementById('deposit-review-text');
  var confirmBtn = document.getElementById('confirm-deposit');
  var depositStatus = document.getElementById('deposit-status');
  var previewEl = document.getElementById('wallet-preview');

  function setStatus(text, kind) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = 'status' + (kind ? ' ' + kind : '');
  }

  function setDepositStatus(text, kind) {
    if (!depositStatus) return;
    depositStatus.textContent = text;
    depositStatus.className = 'status' + (kind ? ' ' + kind : '');
  }

  function shortAddress(value) {
    return value ? value.slice(0, 6) + '...' + value.slice(-4) : 'Not connected';
  }

  function toHexUtf8(text) {
    var bytes = new TextEncoder().encode(text);
    var hex = '0x';
    for (var i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, '0');
    return hex;
  }

  function weiToEth(wei) {
    var whole = wei / 1000000000000000000n;
    var frac = wei % 1000000000000000000n;
    return whole.toString() + '.' + frac.toString().padStart(18, '0').replace(/0+$/, '');
  }

  function ethToWei(value) {
    var parts = String(value).trim().split('.');
    var whole = parts[0] || '0';
    var frac = (parts[1] || '').padEnd(18, '0').slice(0, 18);
    return BigInt(whole) * 1000000000000000000n + BigInt(frac || '0');
  }

  function rpcCall(method, params) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, TIMEOUT_MS);
    return fetch(RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params }),
      signal: controller.signal
    }).then(function (response) {
      clearTimeout(timer);
      if (!response.ok) throw new Error('RPC request failed');
      return response.json();
    }).then(function (json) {
      if (json.error) throw new Error(json.error.message || 'RPC error');
      return json.result;
    }).catch(function (error) {
      clearTimeout(timer);
      throw error;
    });
  }

  function padAddress(address) {
    return '0x' + address.toLowerCase().replace(/^0x/, '').padStart(64, '0');
  }

  function decodeUint256(hex) {
    return BigInt(hex || '0x0');
  }

  function readBalances() {
    if (!account) return Promise.resolve();
    setStatus('Reading Sepolia balances...', '');
    return Promise.all([
      rpcCall('eth_getBalance', [account, 'latest']),
      rpcCall('eth_call', [{ to: WETH_ADDRESS, data: '0x70a08231' + padAddress(account).slice(2) }, 'latest'])
    ]).then(function (results) {
      ethBalance = weiToEth(BigInt(results[0] || '0x0'));
      wethBalance = weiToEth(decodeUint256(results[1]));
      if (ethBalanceEl) ethBalanceEl.textContent = ethBalance + ' ETH';
      if (wethBalanceEl) wethBalanceEl.textContent = wethBalance + ' WETH';
      setStatus('Sepolia balances updated.', 'success');
    }).catch(function (error) {
      setStatus('Balance read failed: ' + (error && error.message ? error.message : 'network error') + '. Use retry.', 'error');
    });
  }

  function updateWalletUi() {
    if (accountEl) accountEl.textContent = account ? shortAddress(account) : 'Not connected';
    if (chainEl) chainEl.textContent = chainId ? chainId : 'Unknown';
    if (!account) {
      if (ethBalanceEl) ethBalanceEl.textContent = '0';
      if (wethBalanceEl) wethBalanceEl.textContent = '0';
      if (previewEl) previewEl.textContent = 'Connect a wallet to sign the return promise and wrap Sepolia ETH into WETH.';
    } else if (previewEl) {
      previewEl.textContent = 'Wallet connected on ' + (chainId === SEPOLIA_CHAIN_ID ? 'Sepolia' : 'another chain') + '.';
    }
  }

  function ensureSepolia() {
    if (!provider || !account) return Promise.resolve(false);
    if (chainId === SEPOLIA_CHAIN_ID) return Promise.resolve(true);
    return provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: SEPOLIA_CHAIN_ID }] })
      .then(function () { chainId = SEPOLIA_CHAIN_ID; updateWalletUi(); return true; })
      .catch(function (error) {
        if (error && error.code === 4902) {
          return provider.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: SEPOLIA_CHAIN_ID,
              chainName: 'Sepolia',
              rpcUrls: [RPC_URL],
              nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 },
              blockExplorerUrls: ['https://sepolia.etherscan.io']
            }]
          }).then(function () { chainId = SEPOLIA_CHAIN_ID; updateWalletUi(); return true; });
        }
        setStatus('Chain switch failed: ' + (error && error.message ? error.message : 'unknown error'), 'error');
        return false;
      });
  }

  function connectWallet() {
    if (!provider) {
      setStatus('No wallet found. Install or enable an EIP-6963 wallet, or use window.ethereum.', 'error');
      return;
    }
    provider.request({ method: 'eth_requestAccounts' })
      .then(function (accounts) {
        account = accounts && accounts[0] ? accounts[0] : null;
        return provider.request({ method: 'eth_chainId' }).then(function (id) { chainId = id; });
      })
      .then(function () {
        updateWalletUi();
        return ensureSepolia();
      })
      .then(function () {
        if (account) readBalances();
      })
      .catch(function (error) {
        setStatus('Wallet connection failed: ' + (error && error.message ? error.message : 'unknown error'), 'error');
      });
  }

  function disconnectWallet() {
    account = null;
    chainId = null;
    ethBalance = '0';
    wethBalance = '0';
    updateWalletUi();
    setStatus('Wallet disconnected.', '');
  }

  function handleAccountsChanged(accounts) {
    account = accounts && accounts.length ? accounts[0] : null;
    updateWalletUi();
    if (account) readBalances();
  }

  function handleChainChanged(id) {
    chainId = id;
    updateWalletUi();
    if (account) readBalances();
  }

  function signPromise() {
    if (!account || !provider) {
      setStatus('Connect a wallet before signing.', 'error');
      return;
    }
    var date = new Date().toISOString().slice(0, 10);
    var message = 'I will return each top to its shelf — ' + account + ' — ' + date;
    var promiseEl = document.getElementById('promise-text');
    if (promiseEl) promiseEl.textContent = message;
    provider.request({ method: 'personal_sign', params: [toHexUtf8(message), account] })
      .then(function (signature) {
        if (signatureEl) signatureEl.value = signature;
        setStatus('Promise signed.', 'success');
      })
      .catch(function (error) {
        setStatus('Signing failed: ' + (error && error.message ? error.message : 'unknown error'), 'error');
      });
  }

  function copySignature() {
    if (!signatureEl || !signatureEl.value) {
      setStatus('No signature to copy.', 'error');
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(signatureEl.value).then(function () {
        setStatus('Signature copied.', 'success');
      }).catch(function () {
        fallbackCopy(signatureEl.value);
      });
    } else {
      fallbackCopy(signatureEl.value);
    }
  }

  function fallbackCopy(text) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      setStatus('Signature copied.', 'success');
    } catch (e) {
      setStatus('Copy failed. Select and copy the signature manually.', 'error');
    }
    document.body.removeChild(textarea);
  }

  function reviewDeposit(event) {
    if (event) event.preventDefault();
    depositAmount = amountEl ? amountEl.value.trim() : '';
    var amount;
    try { amount = ethToWei(depositAmount); } catch (e) { amount = null; }
    var min = ethToWei('0.0001');
    var max = ethToWei(ethBalance) - ethToWei('0.001');
    if (!amount || amount < min || amount > max || max < min) {
      setDepositStatus('Enter an amount from 0.0001 ETH up to your balance minus 0.001 ETH.', 'error');
      if (reviewBox) reviewBox.hidden = true;
      return;
    }
    if (reviewText) reviewText.textContent = 'Wrap ' + depositAmount + ' ETH into WETH at ' + WETH_ADDRESS + '.';
    if (reviewBox) reviewBox.hidden = false;
    setDepositStatus('Review the deposit, then confirm.', '');
  }

  function pollReceipt(txHash, attempts) {
    attempts = attempts || 0;
    if (attempts > 40) {
      setDepositStatus('Deposit submitted. Receipt polling timed out; check the transaction later.', 'error');
      return;
    }
    rpcCall('eth_getTransactionReceipt', [txHash]).then(function (receipt) {
      if (receipt && receipt.blockNumber) {
        storage.set(membersKey, JSON.stringify({ txHash: txHash, status: receipt.status, blockNumber: receipt.blockNumber }));
        setDepositStatus('Deposit confirmed in block ' + parseInt(receipt.blockNumber, 16) + '.', 'success');
        readBalances();
      } else {
        setTimeout(function () { pollReceipt(txHash, attempts + 1); }, 1500);
      }
    }).catch(function (error) {
      setDepositStatus('Receipt read failed: ' + (error && error.message ? error.message : 'network error'), 'error');
    });
  }

  function confirmDeposit() {
    if (!account || !provider) {
      setDepositStatus('Connect a wallet before depositing.', 'error');
      return;
    }
    ensureSepolia().then(function (ok) {
      if (!ok) return;
      var amount;
      try { amount = ethToWei(depositAmount); } catch (e) { amount = null; }
      if (!amount) {
        setDepositStatus('Review a valid amount first.', 'error');
        return;
      }
      setDepositStatus('Sending deposit transaction...', '');
      provider.request({
        method: 'eth_sendTransaction',
        params: [{ from: account, to: WETH_ADDRESS, value: '0x' + amount.toString(16), data: '0xd0e30db0' }]
      }).then(function (txHash) {
        setDepositStatus('Deposit submitted. Waiting for receipt...', '');
        setTimeout(function () { pollReceipt(txHash, 0); }, 1500);
      }).catch(function (error) {
        setDepositStatus('Deposit failed: ' + (error && error.message ? error.message : 'unknown error'), 'error');
      });
    });
  }

  function announceHandler(event) {
    if (event && event.detail && event.detail.provider) {
      providers.push(event.detail.provider);
      if (!provider) provider = event.detail.provider;
    }
  }

  function init() {
    window.addEventListener('eip6963:announceProvider', announceHandler);
    try { window.dispatchEvent(new Event('eip6963:requestProvider')); } catch (e) {}
    setTimeout(function () {
      if (!provider && window.ethereum) provider = window.ethereum;
      if (!provider) {
        setStatus('No wallet found. Previews remain available.', 'error');
        if (previewEl) previewEl.textContent = 'No wallet detected. Install a wallet to use the members actions.';
      } else {
        setStatus('Wallet available. Connect to continue.', '');
      }
      if (provider && provider.on) {
        provider.on('accountsChanged', handleAccountsChanged);
        provider.on('chainChanged', handleChainChanged);
      }
    }, 0);

    if (connectBtn) connectBtn.addEventListener('click', connectWallet);
    if (disconnectBtn) disconnectBtn.addEventListener('click', disconnectWallet);
    if (retryBtn) retryBtn.addEventListener('click', readBalances);
    if (signBtn) signBtn.addEventListener('click', signPromise);
    if (copyBtn) copyBtn.addEventListener('click', copySignature);
    if (depositForm) depositForm.addEventListener('submit', reviewDeposit);
    if (reviewBtn) reviewBtn.addEventListener('click', reviewDeposit);
    if (confirmBtn) confirmBtn.addEventListener('click', confirmDeposit);
    updateWalletUi();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  if (typeof module !== 'undefined' && module.exports) module.exports = { init: init };
})();
