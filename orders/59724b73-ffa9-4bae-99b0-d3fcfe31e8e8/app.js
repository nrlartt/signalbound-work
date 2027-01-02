(function () {
  'use strict';

  const RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  const FALLBACK_GAS_PRICE = '0x3b9aca00';

  let lastGasPrice = FALLBACK_GAS_PRICE;

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function convertWei(value, fromUnit, toUnit) {
    const units = { wei: 0n, gwei: 9n, eth: 18n };
    if (!Object.prototype.hasOwnProperty.call(units, fromUnit) || !Object.prototype.hasOwnProperty.call(units, toUnit)) {
      throw new Error('Unknown unit');
    }
    const input = String(value).trim();
    if (!/^-?\d+(\.\d+)?$/.test(input)) throw new Error('Invalid number');
    const negative = input.startsWith('-');
    const raw = negative ? input.slice(1) : input;
    const parts = raw.split('.');
    const whole = parts[0] || '0';
    const fraction = parts[1] || '';
    const fromScale = units[fromUnit];
    const toScale = units[toUnit];

    // Reject sub-wei precision (more fractional digits than the source unit can represent in wei).
    if (BigInt(fraction.length) > fromScale) {
      throw new Error('Too much precision');
    }

    // Scale input exactly once into canonical wei (integer).
    let weiAmount = BigInt(whole + fraction) * (10n ** (fromScale - BigInt(fraction.length)));
    if (negative) weiAmount = -weiAmount;

    // Format from wei to target unit using quotient and remainder.
    const divisor = 10n ** toScale;
    const sign = weiAmount < 0n ? '-' : '';
    const absWei = weiAmount < 0n ? -weiAmount : weiAmount;
    const quotient = absWei / divisor;
    const remainder = absWei % divisor;
    if (remainder === 0n) {
      return sign + quotient.toString();
    }
    const remStr = remainder.toString().padStart(Number(toScale), '0').replace(/0+$/, '');
    return sign + quotient.toString() + '.' + remStr;
  }

  function utf8ToHex(text) {
    let bytes = new TextEncoder().encode(text);
    let hex = '0x';
    for (const byte of bytes) hex += byte.toString(16).padStart(2, '0');
    return hex;
  }

  function hexToUtf8(hex) {
    let clean = String(hex).trim().replace(/^0x/i, '');
    if (!/^[0-9a-fA-F]*$/.test(clean) || clean.length % 2 !== 0) throw new Error('Invalid hex');
    const bytes = new Uint8Array(clean.length / 2);
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    return new TextDecoder().decode(bytes);
  }

  function splitCalldata(hex) {
    const clean = String(hex).trim().replace(/^0x/i, '');
    if (!/^[0-9a-fA-F]*$/.test(clean)) return [];
    let chunks = [];
    if (clean.length >= 8) chunks.push('0x' + clean.slice(0, 8));
    for (let i = 8; i < clean.length; i += 64) {
      chunks.push('0x' + clean.slice(i, i + 64).padEnd(64, '0'));
    }
    return chunks;
  }

  async function readGasPrice(fetchImpl) {
    const fetcher = fetchImpl || (typeof fetch === 'function' ? fetch : null);
    if (!fetcher) throw new Error('Fetch unavailable');
    const response = await fetcher(RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_gasPrice', params: [] })
    });
    const data = await response.json();
    let result = data && data.result;
    if (result && typeof result === 'object' && typeof result.result === 'string') {
      result = result.result;
    }
    if (typeof result !== 'string') throw new Error('Invalid RPC response');
    lastGasPrice = result;
    return result;
  }

  async function refreshGas() {
    const status = document.getElementById('gas-status');
    setText('gas-value', 'Loading...');
    if (status) status.textContent = 'Loading Sepolia gas price...';
    try {
      let value = await readGasPrice();
      setText('gas-value', value + ' wei');
      if (status) status.textContent = 'Live Sepolia gas price loaded.';
    } catch (error) {
      setText('gas-value', lastGasPrice + ' wei');
      if (status) status.textContent = 'Offline: showing last known Sepolia gas price.';
    }
  }

  function init() {
    const convertButton = document.getElementById('convert-button');
    if (convertButton) convertButton.addEventListener('click', function () {
      try {
        const value = document.getElementById('convert-value').value;
        const fromUnit = document.getElementById('convert-from').value;
        const toUnit = document.getElementById('convert-to').value;
        setText('convert-result', convertWei(value, fromUnit, toUnit));
      } catch (error) {
        setText('convert-result', 'Invalid input');
      }
    });

    const encodeButton = document.getElementById('encode-button');
    if (encodeButton) encodeButton.addEventListener('click', function () {
      const text = document.getElementById('encode-input').value;
      let hex = utf8ToHex(text);
      setText('encode-result', hex);
      setText('encode-bytes', String(new TextEncoder().encode(text).length));
    });

    const decodeButton = document.getElementById('decode-button');
    if (decodeButton) decodeButton.addEventListener('click', function () {
      try {
        let hex = document.getElementById('decode-input').value;
        setText('decode-result', hexToUtf8(hex));
      } catch (error) {
        setText('decode-result', 'Invalid hex');
      }
    });

    const splitButton = document.getElementById('split-button');
    if (splitButton) splitButton.addEventListener('click', function () {
      const hex = document.getElementById('split-input').value;
      const chunks = splitCalldata(hex);
      const list = document.getElementById('split-result');
      if (list) {
        list.innerHTML = '';
        chunks.forEach(function (chunk) {
          const item = document.createElement('li');
          item.textContent = chunk;
          list.appendChild(item);
        });
      }
    });

    const retryButton = document.getElementById('gas-retry');
    if (retryButton) retryButton.addEventListener('click', refreshGas);
    refreshGas();
  }

  const api = { init: init, convertWei: convertWei, utf8ToHex: utf8ToHex, hexToUtf8: hexToUtf8, splitCalldata: splitCalldata, readGasPrice: readGasPrice };
  window.SigHashWorkbench = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
