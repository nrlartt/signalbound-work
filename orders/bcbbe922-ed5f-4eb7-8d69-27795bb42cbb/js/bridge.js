(function () {
  'use strict';

  const SEPOLIA_CHAIN_ID = '0xaa36a7';
  const CODEX_CHAIN_ID = '0xc64d2';
  const CODEX_RPC = 'https://rpc.codex-stg.xyz';
  const BRIDGE = '0xCf4df2bDB14C8FDB25FdacCEC10Ce5C4bAEDB3De';
  const MIN_GAS_LIMIT = 200000;
  const MIN_AMOUNT = 10n ** 14n;
  const RESERVED = 2n * 10n ** 15n;
  const STORAGE_KEY = 'bridge.history';

  const storage = (window.Iridescence && window.Iridescence.storage) || {
    load: function () { return null; },
    store: function () { return false; },
    remove: function () { return false; }
  };

  function padWord(value) {
    return BigInt(value).toString(16).padStart(64, '0');
  }

  function parseEthAmount(text) {
    let value = String(text || '').trim();
    if (!/^\d+(\.\d{1,18})?$/.test(value)) throw new Error('Invalid ETH amount');
    const parts = value.split('.');
    const whole = parts[0] || '0';
    const fraction = (parts[1] || '').padEnd(18, '0');
    const amount = BigInt(whole) * 10n ** 18n + BigInt(fraction || '0');
    if (amount < MIN_AMOUNT) throw new Error('Amount below minimum');
    return amount;
  }

  function validateAmount(amount, balance) {
    let value = BigInt(amount);
    if (value < MIN_AMOUNT) return { ok: false, error: 'Minimum amount is 0.0001 ETH' };
    if (balance !== null && balance !== undefined && value > BigInt(balance) - RESERVED) {
      return { ok: false, error: 'Amount exceeds balance minus 0.002 ETH' };
    }
    return { ok: true, amount: value };
  }

  function encodeDepositETH() {
    return '0xb1a1a882' +
      padWord(MIN_GAS_LIMIT) +
      padWord(64) +
      padWord(0);
  }

  function reviewBridge(input) {
    input = input || {};
    return {
      contract: BRIDGE,
      value: input.amount,
      calldata: encodeDepositETH(),
      minGasLimit: MIN_GAS_LIMIT,
      extraData: '0x',
      sourceChainId: SEPOLIA_CHAIN_ID,
      destinationChainId: CODEX_CHAIN_ID,
      destinationRpc: CODEX_RPC,
      recipient: input.recipient || null,
      txHash: input.txHash || null
    };
  }

  function loadHistory() {
    const value = storage.load(STORAGE_KEY, []);
    return Array.isArray(value) ? value : [];
  }

  function saveHistory(entry) {
    const history = loadHistory();
    history.unshift(entry);
    if (history.length > 50) history.length = 50;
    return storage.store(STORAGE_KEY, history);
  }

  function addCodexChain(provider) {
    if (!provider) return Promise.reject(new Error('No wallet provider'));
    return provider.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: CODEX_CHAIN_ID,
        chainName: 'Codex Testnet',
        nativeCurrency: { name: 'Codex ETH', symbol: 'ETH', decimals: 18 },
        rpcUrls: [CODEX_RPC]
      }]
    });
  }

  function pollReceipt(txHash, rpcCall, onStatus, intervalMs) {
    intervalMs = intervalMs || 4000;
    let stopped = false;
    function check() {
      if (stopped) return;
      rpcCall('eth_getTransactionReceipt', [txHash])
        .then(function (receipt) {
          if (!receipt) {
            if (typeof onStatus === 'function') onStatus('pending', null);
            setTimeout(check, intervalMs);
            return;
          }
          stopped = true;
          if (receipt.status === '0x1') {
            if (typeof onStatus === 'function') onStatus('success', receipt);
          } else {
            if (typeof onStatus === 'function') onStatus('reverted', receipt);
          }
        })
        .catch(function (error) {
          if (stopped) return;
          if (typeof onStatus === 'function') onStatus('error', error);
          setTimeout(check, intervalMs);
        });
    }
    setTimeout(check, intervalMs);
    return function stop() { stopped = true; };
  }

  const api = {
    SEPOLIA_CHAIN_ID: SEPOLIA_CHAIN_ID,
    CODEX_CHAIN_ID: CODEX_CHAIN_ID,
    CODEX_RPC: CODEX_RPC,
    BRIDGE: BRIDGE,
    MIN_GAS_LIMIT: MIN_GAS_LIMIT,
    MIN_AMOUNT: MIN_AMOUNT,
    RESERVED: RESERVED,
    parseEthAmount: parseEthAmount,
    validateAmount: validateAmount,
    encodeDepositETH: encodeDepositETH,
    reviewBridge: reviewBridge,
    loadHistory: loadHistory,
    saveHistory: saveHistory,
    addCodexChain: addCodexChain,
    pollReceipt: pollReceipt
  };

  window.Iridescence = window.Iridescence || {};
  window.Iridescence.Bridge = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
