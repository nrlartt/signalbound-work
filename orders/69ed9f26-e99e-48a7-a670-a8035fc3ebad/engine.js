(function () {
  'use strict';

  function stripHex(value) {
    return String(value || '').replace(/^0x/i, '');
  }

  function word(value) {
    return BigInt(value).toString(16).padStart(64, '0');
  }

  function normalizeWord(value) {
    var hex = stripHex(value);
    if (hex.length < 64) hex = hex.padStart(64, '0');
    return hex.slice(-64);
  }

  function decodeUint(value) {
    return BigInt('0x' + normalizeWord(value));
  }

  function decodeBool(value) {
    return decodeUint(value) !== 0n;
  }

  function decodeAddress(value) {
    var hex = normalizeWord(value);
    return '0x' + hex.slice(24);
  }

  function decodeDynamicString(result) {
    var h = stripHex(result);
    if (h.length < 128) return '';
    var off = Number(BigInt('0x' + h.slice(64, 128))) * 2;
    if (off + 64 > h.length) return '';
    var len = Number(BigInt('0x' + h.slice(off, off + 64)));
    if (len < 0 || off + 64 + len * 2 > h.length) return '';
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = parseInt(h.slice(off + 64 + i * 2, off + 66 + i * 2), 16);
    }
    return new TextDecoder().decode(bytes);
  }

  var engine = {
    word: word,
    decodeUint: decodeUint,
    decodeBool: decodeBool,
    decodeAddress: decodeAddress,
    decodeDynamicString: decodeDynamicString
  };

  if (typeof window !== 'undefined') {
    window.MuonVetoTelemetryEngine = engine;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = engine;
  }
})();
