(function (global) {
  'use strict';

  const ADDRESS = '0x6431509f93795Bfe032c305b6EfB0b20a2B039E9';
  const RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  const SELECTORS = {
    barrierChief: '0x74095ecb',
    closureCount: '0xece527e2',
    getClosure: '0x3cf7d92c'
  };

  function word(value) {
    return BigInt(value).toString(16).padStart(64, '0');
  }

  function stripHex(value) {
    return String(value || '').replace(/^0x/i, '');
  }

  async function ethCall(data) {
    const response = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_call',
        params: [{ to: ADDRESS, data: data }, 'latest']
      })
    });
    if (!response.ok) {
      throw new Error('RPC request failed with status ' + response.status);
    }
    const json = await response.json();
    if (json.error) {
      throw new Error(json.error.message || 'RPC error');
    }
    return json.result;
  }

  function decodeAddress(hexWord) {
    return '0x' + hexWord.slice(24, 64);
  }

  function decodeInt16(hexWord) {
    const value = BigInt('0x' + hexWord);
    const limit = 1n << 255n;
    const full = 1n << 256n;
    const signed = value >= limit ? value - full : value;
    return Number(signed);
  }

  function decodeClosure(hex) {
    const h = stripHex(hex);
    if (h.length < 320) {
      throw new Error('Invalid closure result');
    }
    return {
      sectorId: Number(BigInt('0x' + h.slice(0, 64))),
      waterLevelCmNap: decodeInt16(h.slice(64, 128)),
      windKnots: Number(BigInt('0x' + h.slice(128, 192))),
      recorder: decodeAddress(h.slice(192, 256)),
      closedAt: Number(BigInt('0x' + h.slice(256, 320)))
    };
  }

  async function readBarrierChief() {
    let result = await ethCall(SELECTORS.barrierChief);
    return decodeAddress(stripHex(result).slice(-64));
  }

  async function readClosureCount() {
    let result = await ethCall(SELECTORS.closureCount);
    return BigInt('0x' + stripHex(result).slice(-64));
  }

  async function readClosure(idx) {
    const data = SELECTORS.getClosure + word(idx);
    const result = await ethCall(data);
    return decodeClosure(result);
  }

  const api = {
    address: ADDRESS,
    rpcUrl: RPC_URL,
    selectors: SELECTORS,
    readBarrierChief: readBarrierChief,
    readClosureCount: readClosureCount,
    readClosure: readClosure,
    decodeClosure: decodeClosure
  };

  global.StormSurgeGateLog = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
