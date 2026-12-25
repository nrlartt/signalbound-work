(function () {
  'use strict';

  function stripHex(hex) {
    return String(hex || '').replace(/^0x/i, '');
  }

  function word(value) {
    return BigInt(value).toString(16).padStart(64, '0');
  }

  function decodeUint256(hex) {
    var h = stripHex(hex);
    if (h.length < 64) h = h.padStart(64, '0');
    return BigInt('0x' + h.slice(0, 64));
  }

  function decodeAddress(hex) {
    var h = stripHex(hex);
    if (h.length < 64) h = h.padStart(64, '0');
    // Address is the low 20 bytes of its own 32-byte head word.
    return '0x' + h.slice(24, 64);
  }

  function decodeString(hex, offset) {
    var h = stripHex(hex);
    var byteOffset;
    if (typeof offset !== 'undefined' && offset !== null) {
      byteOffset = Number(offset);
    } else {
      var first = h.length >= 64 ? Number(BigInt('0x' + h.slice(0, 64))) : 0;
      var second = h.length >= 128 ? Number(BigInt('0x' + h.slice(64, 128))) : 0;
      // Plain dynamic string return: first word is offset (usually 32).
      // Multi-output like (address,string): second word is string offset.
      if (first === 32) {
        byteOffset = first;
      } else if (second >= 0 && second * 2 + 64 <= h.length) {
        byteOffset = second;
      } else {
        byteOffset = first;
      }
    }
    var off = byteOffset * 2;
    var length = Number(BigInt('0x' + h.slice(off, off + 64)));
    var bytes = new Uint8Array(length);
    for (var i = 0; i < length; i++) {
      bytes[i] = parseInt(h.slice(off + 64 + i * 2, off + 66 + i * 2), 16);
    }
    return new TextDecoder().decode(bytes);
  }

  function decodeDynamicArray(hex, offset) {
    var h = stripHex(hex);
    var byteOffset;
    if (typeof offset === 'undefined' || offset === null) {
      byteOffset = 0;
    } else {
      byteOffset = Number(offset);
    }
    var off = byteOffset * 2;
    var length = Number(BigInt('0x' + h.slice(off, off + 64)));
    var result = [];
    for (var i = 0; i < length; i++) {
      result.push(BigInt('0x' + h.slice(off + 64 + i * 64, off + 128 + i * 64)));
    }
    return result;
  }

  var api = {
    word: word,
    decodeUint256: decodeUint256,
    decodeAddress: decodeAddress,
    decodeString: decodeString,
    decodeDynamicArray: decodeDynamicArray
  };

  if (typeof window !== 'undefined') {
    window.ChainBeastsEngine = api;
    window.ChainBeastsApp = window.ChainBeastsApp || {};
    window.ChainBeastsApp.engine = api;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
