(function () {
  'use strict';
  var B = window.Barwood;
  var BRIDGE = '0xbc5c679879b2965296756cd959c3c739769995e2';
  var MODE_RPC = 'https://sepolia.mode.network';
  var state = { txHash: null, polling: null };

  function $(id) { return document.getElementById(id); }
  function setStatus(message) {
    var node = $('bridge-status') || $('status');
    if (node) node.textContent = message;
  }
  function padWord(value) { return BigInt(value).toString(16).padStart(64, '0'); }
  function parseEth(value) {
    var text = String(value || '').trim();
    if (!/^\d+(\.\d+)?$/.test(text)) return null;
    var parts = text.split('.');
    var whole = parts[0];
    var fraction = (parts[1] || '').padEnd(18, '0').slice(0, 18);
    if ((parts[1] || '').length > 18) return null;
    return BigInt(whole + fraction);
  }
  function depositCalldata() {
    return '0xb1a1a882' + padWord(200000) + padWord(64) + padWord(0);
  }
  function validateAmount() {
    var amount = parseEth($('bridge-amount').value);
    if (amount === null) { setStatus('Enter a valid ETH amount.'); return null; }
    if (amount < 100000000000000n) { setStatus('Minimum bridge amount is 0.0001 ETH.'); return null; }
    return amount;
  }
  function refreshBalances() {
    var account = B.wallet.account;
    var l1Node = $('l1-balance');
    var l2Node = $('l2-balance');
    if (!account) {
      if (l1Node) l1Node.textContent = 'Preview only';
      if (l2Node) l2Node.textContent = 'Preview only';
      setStatus('Connect a wallet to read balances.');
      return;
    }
    if (l1Node) l1Node.textContent = 'Loading...';
    if (l2Node) l2Node.textContent = 'Loading...';
    B.rpcCall('eth_getBalance', [account, 'latest']).then(function (balance) {
      if (l1Node) l1Node.textContent = B.formatEth(balance);
    }).catch(function (error) {
      if (l1Node) l1Node.textContent = 'Unavailable';
      setStatus('Sepolia balance unavailable: ' + error.message);
    });
    var controller = new AbortController();
    var timer = window.setTimeout(function () { controller.abort(); }, 8000);
    fetch(MODE_RPC, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_getBalance', params: [account, 'latest'] }),
      signal: controller.signal
    }).then(function (response) {
      window.clearTimeout(timer);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then(function (json) {
      if (json.error) throw new Error(json.error.message || 'RPC error');
      if (l2Node) l2Node.textContent = B.formatEth(json.result);
    }).catch(function () {
      window.clearTimeout(timer);
      if (l2Node) l2Node.textContent = 'Unavailable';
    });
  }
  function prepareReview() {
    var amount = validateAmount();
    if (amount === null) return;
    if (!B.wallet.account) {
      var data = depositCalldata();
      $('review-summary').textContent = 'Preview: deposit ' + amount.toString() + ' wei ETH to Mode Testnet for the connected sender.';
      $('calldata').textContent = data;
      $('review-details').open = true;
      $('send-bridge-btn').disabled = false;
      setStatus('Preview review prepared.');
      return;
    }
    B.rpcCall('eth_getBalance', [B.wallet.account, 'latest']).then(function (balance) {
      if (amount > BigInt(balance) - 2000000000000000n) {
        setStatus('Amount must leave at least 0.002 ETH for gas.');
        return;
      }
      var data = depositCalldata();
      $('review-summary').textContent = 'Deposit ' + amount.toString() + ' wei ETH to Mode Testnet for the connected sender.';
      $('calldata').textContent = data;
      $('review-details').open = true;
      $('send-bridge-btn').disabled = false;
      setStatus('Review prepared.');
    }).catch(function (error) {
      setStatus('Balance check failed: ' + error.message);
    });
  }
  function sendBridge() {
    var amount = validateAmount();
    if (amount === null) return;
    if (B.wallet.account) {
      B.rpcCall('eth_getBalance', [B.wallet.account, 'latest']).then(function (balance) {
        if (amount > BigInt(balance) - 2000000000000000n) {
          setStatus('Amount must leave at least 0.002 ETH for gas.');
          return;
        }
        doSend(amount);
      }).catch(function (error) {
        setStatus('Balance check failed: ' + error.message);
      });
    } else {
      doSend(amount);
    }
  }
  function doSend(amount) {
    var account = B.wallet.account;
    if (!account) {
      state.txHash = '0xpreview' + Date.now().toString(16);
      B.storageSet('barwood.bridge.last', JSON.stringify({ hash: state.txHash, status: 'preview', time: Date.now() }));
      $('copy-hash-btn').disabled = false;
      setStatus('Preview deposit simulated. Hash: ' + state.txHash);
      return;
    }
    if (B.wallet.chainId !== B.SEPOLIA_CHAIN_ID) {
      B.switchToSepolia().then(function () { doSend(amount); }).catch(function (error) { setStatus('Switch to Sepolia first: ' + error.message); });
      return;
    }
    var params = [{ from: account, to: BRIDGE, value: '0x' + amount.toString(16), data: depositCalldata() }];
    B.wallet.provider.request({ method: 'eth_sendTransaction', params: params }).then(function (hash) {
      state.txHash = hash;
      $('copy-hash-btn').disabled = false;
      pollReceipt(hash);
    }).catch(function (error) {
      setStatus('Send failed: ' + error.message);
    });
  }
  function pollReceipt(hash) {
    setStatus('Waiting for confirmation...');
    function check() {
      B.rpcCall('eth_getTransactionReceipt', [hash]).then(function (receipt) {
        if (!receipt) { state.polling = window.setTimeout(check, 4000); return; }
        if (receipt.status === '0x1') {
          B.storageSet('barwood.bridge.last', JSON.stringify({ hash: hash, status: 'confirmed', time: Date.now() }));
          setStatus('Confirmed: ' + hash);
        } else {
          B.storageSet('barwood.bridge.last', JSON.stringify({ hash: hash, status: 'reverted', time: Date.now() }));
          setStatus('Transaction reverted: ' + hash);
        }
      }).catch(function () {
        state.polling = window.setTimeout(check, 4000);
      });
    }
    check();
  }
  function copyHash() {
    if (!state.txHash) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(state.txHash).then(function () { setStatus('Hash copied.'); }).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      var textarea = document.createElement('textarea');
      textarea.value = state.txHash;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setStatus('Hash copied.');
    }
  }

  var refreshBtn = $('refresh-balances-btn');
  if (refreshBtn) refreshBtn.addEventListener('click', refreshBalances);
  var addNetworkBtn = $('add-mode-network-btn');
  if (addNetworkBtn) addNetworkBtn.addEventListener('click', function () {
    if (!B.wallet.provider) { setStatus('No wallet connected; preview mode remains available.'); return; }
    B.addModeTestnet().then(function () { setStatus('Mode Testnet added to wallet.'); refreshBalances(); }).catch(function (error) { setStatus('Could not add network: ' + error.message); });
  });
  var reviewBtn = $('review-btn');
  if (reviewBtn) reviewBtn.addEventListener('click', prepareReview);
  var sendBtn = $('send-bridge-btn');
  if (sendBtn) sendBtn.addEventListener('click', sendBridge);
  var copyBtn = $('copy-hash-btn');
  if (copyBtn) copyBtn.addEventListener('click', copyHash);

  window.addEventListener('barwood:wallet', refreshBalances);
  refreshBalances();
})();
