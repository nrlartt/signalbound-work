(function () {
  'use strict';
  const K = window.CueclothKit;
  const RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
  const L2_RPC = 'https://sepolia-rpc.giwa.io';
  const BRIDGE = '0x77b2ffc0F57598cAe1DB76cb398059cF5d10A7E7';
  const MIN_GAS = 200000;
  const STORAGE_KEY = 'cuecloth.bridges';
  const SEPOLIA_CHAIN_ID = '0xaa36a7';

  const statusEl = document.getElementById('bridge-status');
  const amountEl = document.getElementById('bridge-amount');
  const minGasEl = document.getElementById('min-gas-limit');
  const addBtn = document.getElementById('add-giwa-btn');
  const depositBtn = document.getElementById('deposit-btn');
  const hashEl = document.getElementById('deposit-hash');
  const copyBtn = document.getElementById('copy-hash-btn');
  const sepoliaBalanceEl = document.getElementById('sepolia-eth-balance');
  const giwaBalanceEl = document.getElementById('giwa-eth-balance');
  const reviewEl = document.getElementById('write-summary');

  let provider = null;
  let account = null;
  let chainId = null;
  let sepoliaBalance = 0n;
  let giwaBalance = null;

  function notice(message, cls) {
    if (statusEl) {
      statusEl.textContent = message;
      statusEl.className = 'status ' + (cls || '');
    }
  }

  function pad(value) {
    return K.pad32(value);
  }

  function encodeDeposit() {
    return '0xb1a1a882' + pad(MIN_GAS) + pad(64) + pad(0);
  }

  function parseEth() {
    let value = amountEl ? amountEl.value.trim() : '';
    if (!/^\d+(\.\d+)?$/.test(value)) return null;
    const parts = value.split('.');
    const whole = parts[0];
    const frac = (parts[1] || '').padEnd(18, '0').slice(0, 18);
    try {
      return BigInt(whole) * 1000000000000000000n + BigInt(frac || '0');
    } catch (e) {
      return null;
    }
  }

  function formatWei(value) {
    return K.formatWei(value);
  }

  function readSepoliaBalance() {
    if (!account) {
      sepoliaBalanceEl.textContent = '-';
      return Promise.resolve();
    }
    const request = provider
      ? provider.request({ method: 'eth_getBalance', params: [account, 'latest'] })
      : K.rpc(RPC, 'eth_getBalance', [account, 'latest']);
    return request.then(function (balance) {
      sepoliaBalance = BigInt(balance);
      sepoliaBalanceEl.textContent = formatWei(balance);
    }).catch(function () {
      sepoliaBalanceEl.textContent = 'unavailable';
    });
  }

  function readGiwaBalance() {
    if (!account) {
      giwaBalanceEl.textContent = '-';
      return Promise.resolve();
    }
    return K.rpc(L2_RPC, 'eth_getBalance', [account, 'latest'], 8000).then(function (balance) {
      giwaBalance = BigInt(balance);
      giwaBalanceEl.textContent = formatWei(balance);
    }).catch(function () {
      giwaBalance = null;
      giwaBalanceEl.textContent = 'unavailable';
    });
  }

  function refreshBalances() {
    readSepoliaBalance().then(readGiwaBalance);
  }

  function renderReview(amountWei) {
    const value = amountWei ? amountWei.toString() : '0';
    const calldata = amountWei ? encodeDeposit() : '-';
    reviewEl.innerHTML = '<details><summary>Transaction review</summary>' +
      '<p>Bridge: ' + BRIDGE + '</p>' +
      '<p>Selector: 0xb1a1a882</p>' +
      '<p>Minimum gas limit: ' + MIN_GAS + '</p>' +
      '<p>Value: ' + value + '</p>' +
      '<p>Calldata: ' + calldata + '</p>' +
      '</details>';
  }

  function validateAmount() {
    let amountWei = parseEth();
    if (amountWei === null) {
      notice('Enter a valid ETH amount.', 'error');
      return null;
    }
    if (!account) {
      notice('Connect a wallet first.', 'error');
      return null;
    }
    if (chainId !== SEPOLIA_CHAIN_ID) {
      notice('Switch to Sepolia', 'error');
      return null;
    }
    if (amountWei < 100000000000000n) {
      notice('Minimum deposit is 0.0001 ETH.', 'error');
      return null;
    }
    if (amountWei > sepoliaBalance - 2000000000000000n) {
      notice('Amount must leave at least 0.002 ETH for gas.', 'error');
      return null;
    }
    return amountWei;
  }

  function storeDeposit(hash, amountWei) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const previous = raw ? JSON.parse(raw) : [];
      previous.push({ hash: hash, amountWei: amountWei.toString(), at: new Date().toISOString() });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(previous));
    } catch (e) {}
  }

  function deposit() {
    const amountWei = validateAmount();
    if (amountWei === null) return;
    const data = encodeDeposit();
    provider.request({
      method: 'eth_sendTransaction',
      params: [{ from: account, to: BRIDGE, value: '0x' + amountWei.toString(16), data: data }]
    }).then(function (hash) {
      hashEl.textContent = hash;
      notice('Submitted ' + hash, '');
      depositBtn.disabled = true;
      K.pollReceipt(hash, function () {
        refreshBalances();
        storeDeposit(hash, amountWei);
        notice('Deposit confirmed: ' + hash, '');
        depositBtn.disabled = false;
      }, undefined, 4000);
    }).catch(function (error) {
      notice('Deposit failed: ' + (error && error.message ? error.message : error), 'error');
      depositBtn.disabled = false;
    });
  }

  function addGiwaChain() {
    let wallets = K.discoverWallets();
    if (!wallets.length) {
      notice('No wallet found. Install a browser wallet to continue.', 'error');
      return;
    }
    const selected = provider || wallets[0].provider;
    selected.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: '0x164ce',
        chainName: 'GIWA Sepolia',
        rpcUrls: [L2_RPC],
        nativeCurrency: { name: 'GIWA ETH', symbol: 'ETH', decimals: 18 }
      }]
    }).then(function () {
      notice('GIWA Sepolia added to wallet.', '');
    }).catch(function (error) {
      notice('Could not add GIWA Sepolia: ' + (error && error.message ? error.message : error), 'error');
    });
  }

  function copyHash() {
    const text = hashEl ? hashEl.textContent : '';
    if (!text || text === 'No deposit submitted.') return;
    function fallback() {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(fallback);
    } else {
      fallback();
    }
  }

  function initWallet() {
    const wallets = K.discoverWallets();
    if (!wallets.length) {
      notice('No wallet found. Install a browser wallet to continue.', 'error');
      refreshBalances();
      return;
    }
    provider = wallets[0].provider;
    provider.request({ method: 'eth_requestAccounts' }).then(function (accounts) {
      account = accounts && accounts[0] ? accounts[0] : null;
      return provider.request({ method: 'eth_chainId' });
    }).then(function (id) {
      chainId = id;
      if (id !== SEPOLIA_CHAIN_ID) notice('Switch to Sepolia', 'error');
      else notice('Wallet connected.', '');
      refreshBalances();
    }).catch(function (error) {
      notice(error && error.message ? error.message : 'Wallet error', 'error');
      refreshBalances();
    });
    if (provider.on) {
      provider.on('accountsChanged', function (accounts) {
        account = accounts && accounts[0] ? accounts[0] : null;
        refreshBalances();
      });
      provider.on('chainChanged', function (id) {
        chainId = id;
        if (id !== SEPOLIA_CHAIN_ID) notice('Switch to Sepolia', 'error');
        else notice('Wallet connected.', '');
        refreshBalances();
      });
    }
  }

  if (minGasEl) minGasEl.textContent = String(MIN_GAS);
  if (amountEl) amountEl.addEventListener('input', function () {
    renderReview(parseEth());
  });
  if (addBtn) addBtn.addEventListener('click', addGiwaChain);
  if (depositBtn) depositBtn.addEventListener('click', deposit);
  if (copyBtn) copyBtn.addEventListener('click', copyHash);

  renderReview(null);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWallet);
  } else {
    initWallet();
  }
})();
