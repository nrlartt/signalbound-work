(function () {
  'use strict';
  const K = window.CarouselKit || {};
  const SEPOLIA_RPC = (K.SEPOLIA_RPC || 'https://ethereum-sepolia-rpc.publicnode.com');
  const BOBA_RPC = 'https://sepolia.boba.network';
  const BRIDGE = '0x244d7b81EE3949788Da5F1178D911e83bA24E157';
  const SELECTOR = '9a2ac6d5';
  const MIN_GAS = 200000;
  const STORAGE_KEY = 'carousel.bridges';
  let provider = null;
  let account = null;
  let chainId = null;
  let lastHash = null;

  function status(text) { let el = document.getElementById('bridge-status'); if (el) el.textContent = text; }
  function setText(id, text) { const el = document.getElementById(id); if (el) el.textContent = text; }
  function padWord(hex) { return K.pad32 ? K.pad32(hex) : '0x' + String(hex || '').replace(/^0x/i, '').padStart(64, '0'); }
  function weiFromEth(str) { const n = Number(str); if (!isFinite(n) || n < 0.0001) return null; return BigInt(Math.round(n * 1e18)); }
  function validAddress(value) { return /^0x[0-9a-fA-F]{40}$/.test(String(value || '').trim()); }
  function storageGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function storageSet(key, value) { try { localStorage.setItem(key, value); return true; } catch (e) { return false; } }

  function encodeDeposit(recipient) {
    const addressWord = padWord(recipient).slice(2);
    const gasWord = padWord('0x' + MIN_GAS.toString(16)).slice(2);
    const offsetWord = padWord('0x60').slice(2);
    const lengthWord = padWord('0x0').slice(2);
    return '0x' + SELECTOR + addressWord + gasWord + offsetWord + lengthWord;
  }

  function refreshBalances() {
    if (!account) return;
    K.rpcPost(SEPOLIA_RPC, 'eth_getBalance', [account, 'latest'], 8000)
      .then(function (balance) { setText('sepolia-balance', K.formatWei ? K.formatWei(balance) : balance); })
      .catch(function () { setText('sepolia-balance', 'Unavailable'); });
    let recipient = (document.getElementById('recipient-address').value || '').trim();
    if (validAddress(recipient)) {
      K.rpcPost(BOBA_RPC, 'eth_getBalance', [recipient, 'latest'], 8000)
        .then(function (balance) { setText('boba-balance', K.formatWei ? K.formatWei(balance) : balance); })
        .catch(function () { setText('boba-balance', 'Unavailable'); });
    } else {
      setText('boba-balance', '-');
    }
  }

  function connectWallet() {
    const wallets = K.discoverWallets ? K.discoverWallets() : [];
    if (!wallets.length) { status('No wallet found. Install a browser wallet to continue.'); return; }
    provider = wallets[0].provider;
    provider.request({ method: 'eth_requestAccounts' })
      .then(function (accounts) {
        account = accounts && accounts[0] ? accounts[0] : null;
        let recipientInput = document.getElementById('recipient-address');
        if (recipientInput && account && !recipientInput.value) recipientInput.value = account;
        return provider.request({ method: 'eth_chainId' });
      })
      .then(function (id) {
        chainId = id;
        status('Connected ' + (K.shortAddress ? K.shortAddress(account) : account));
        refreshBalances();
        if (provider.on) {
          provider.on('accountsChanged', function (accs) { account = accs && accs[0] ? accs[0] : null; refreshBalances(); });
          provider.on('chainChanged', function (id) { chainId = id; refreshBalances(); });
        }
      })
      .catch(function (e) { status(e && e.message ? e.message : 'Connection failed.'); });
  }

  function addBobaChain() {
    if (!provider) { status('No wallet found. Install a browser wallet to continue.'); return; }
    provider.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: '0x70d2',
        chainName: 'Boba Sepolia',
        rpcUrls: [BOBA_RPC],
        nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 }
      }]
    }).then(function () { status('Boba Sepolia added.'); }).catch(function (e) { status(e && e.message ? e.message : 'Could not add Boba Sepolia.'); });
  }

  function deposit() {
    const recipient = (document.getElementById('recipient-address').value || '').trim();
    if (!validAddress(recipient)) { status('Enter a valid recipient address.'); return; }
    const amount = weiFromEth(document.getElementById('bridge-amount').value);
    if (!amount) { status('Enter an ETH amount from 0.0001.'); return; }
    if (!provider || !account) { status('Connect a wallet first.'); return; }
    K.rpcPost(SEPOLIA_RPC, 'eth_getBalance', [account, 'latest'], 8000)
      .then(function (balance) {
        const bal = BigInt(balance || '0');
        const minReserve = 2000000000000000n;
        if (amount > bal - minReserve) { status('Amount exceeds balance minus 0.002 ETH.'); throw new Error('range'); }
        const calldata = encodeDeposit(recipient);
        setText('review-recipient', recipient);
        setText('review-min-gas', String(MIN_GAS));
        setText('review-value', K.formatWei ? K.formatWei(amount) : amount.toString());
        setText('review-calldata', calldata);
        return provider.request({ method: 'eth_sendTransaction', params: [{ from: account, to: BRIDGE, value: '0x' + amount.toString(16), data: calldata }] });
      })
      .then(function (txHash) {
        lastHash = txHash;
        setText('tx-hash', txHash);
        status('Transaction sent: ' + txHash);
        K.pollReceipt(txHash, SEPOLIA_RPC, function (receipt) {
          status('Confirmed in block ' + receipt.blockNumber);
          const deposits = [];
          try { const raw = storageGet(STORAGE_KEY); if (raw) JSON.parse(raw).forEach(function (x) { deposits.push(x); }); } catch (e) {}
          deposits.push({ hash: txHash, recipient: recipient, value: amount.toString() });
          storageSet(STORAGE_KEY, JSON.stringify(deposits));
          refreshBalances();
        }, 4000);
      })
      .catch(function (e) { if (e && e.message !== 'range') status('Deposit failed: ' + (e && e.message ? e.message : e)); });
  }

  function copyHash() {
    if (!lastHash) { status('No transaction hash yet.'); return; }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lastHash).then(function () { status('Hash copied.'); }).catch(function () { fallbackCopy(lastHash); });
        return;
      }
    } catch (e) {}
    fallbackCopy(lastHash);
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); status('Hash copied.'); } catch (e) { status('Copy failed.'); }
    document.body.removeChild(ta);
  }

  function init() {
    try {
      const chip = document.querySelector('[data-testid="wallet-chip"]');
      if (chip) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('data-testid', 'connect-btn');
        btn.textContent = 'Connect wallet';
        btn.addEventListener('click', connectWallet);
        chip.appendChild(btn);
      }
      const addBtn = document.getElementById('add-boba-chain');
      if (addBtn) addBtn.addEventListener('click', addBobaChain);
      const depositBtn = document.getElementById('deposit-btn');
      if (depositBtn) depositBtn.addEventListener('click', deposit);
      const copyBtn = document.getElementById('copy-hash');
      if (copyBtn) copyBtn.addEventListener('click', copyHash);
      const recipientInput = document.getElementById('recipient-address');
      if (recipientInput) recipientInput.addEventListener('input', function () { refreshBalances(); });
      status('Ready.');
    } catch (e) {
      status('Bridge could not start: ' + (e && e.message ? e.message : e));
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();