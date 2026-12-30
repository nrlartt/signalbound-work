(function () {
  'use strict';

  var CONTRACT_ADDRESS = '0x7372B450b078Da2ddB3A38781e144405Fe4eb4de';
  var RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';

  var READ_ABI = {
    archiveCurator: { selector: '0x29cd3347', inputs: [], outputs: ['address'] },
    patternCount: { selector: '0x75810496', inputs: [], outputs: ['uint256'] },
    getPattern: { selector: '0x366c0dac', inputs: ['bytes8'], outputs: ['bytes8', 'bytes', 'uint16', 'bool', 'uint256'] },
    cardCount: { selector: '0x2ccd1b7c', inputs: ['bytes8'], outputs: ['uint256'] },
    getCard: { selector: '0x5d7e6ebd', inputs: ['bytes8', 'uint256'], outputs: ['uint32'] },
    liftedHooks: { selector: '0x924fd074', inputs: ['bytes8', 'uint256'], outputs: ['uint256'] }
  };

  function word(value) {
    return BigInt(value).toString(16).padStart(64, '0');
  }

  function encodeUint256(n) {
    return word(n);
  }

  function normalizeHex(hex) {
    if (!hex) return '';
    var h = String(hex).toLowerCase();
    if (h.indexOf('0x') === 0) h = h.slice(2);
    return h;
  }

  function hexToBytes(hex) {
    var h = normalizeHex(hex);
    if (h.length % 2 !== 0) h = '0' + h;
    var out = new Uint8Array(h.length / 2);
    for (var i = 0; i < out.length; i++) {
      out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  function bytesToUtf8(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8').decode(bytes);
    }
    var s = '';
    for (var i = 0; i < bytes.length; i++) {
      s += String.fromCharCode(bytes[i]);
    }
    return s;
  }

  function utf8ToBytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    var arr = [];
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code < 128) {
        arr.push(code);
      } else if (code < 2048) {
        arr.push(192 | (code >> 6));
        arr.push(128 | (code & 63));
      } else if (code >= 55296 && code <= 56319 && i + 1 < str.length) {
        var next = str.charCodeAt(i + 1);
        if (next >= 56320 && next <= 57343) {
          var cp = 65536 + (((code - 55296) << 10) | (next - 56320));
          arr.push(240 | (cp >> 18));
          arr.push(128 | ((cp >> 12) & 63));
          arr.push(128 | ((cp >> 6) & 63));
          arr.push(128 | (cp & 63));
          i++;
        } else {
          arr.push(239, 191, 189);
        }
      } else if (code >= 56320 && code <= 57343) {
        arr.push(239, 191, 189);
      } else {
        arr.push(224 | (code >> 12));
        arr.push(128 | ((code >> 6) & 63));
        arr.push(128 | (code & 63));
      }
    }
    return new Uint8Array(arr);
  }

  function bytesToHex(bytes) {
    var out = '';
    for (var i = 0; i < bytes.length; i++) {
      var b = bytes[i].toString(16);
      out += b.length === 1 ? '0' + b : b;
    }
    return out;
  }

  function encodeBytes8Code(code) {
    var input = String(code || '');
    var hex = normalizeHex(input);
    var bytes;
    if (hex.length > 0 && /^[0-9a-f]+$/.test(hex) && hex.length <= 16) {
      bytes = hexToBytes(hex);
    } else {
      bytes = utf8ToBytes(input);
    }
    if (bytes.length > 8) {
      bytes = bytes.slice(0, 8);
    }
    var padded = new Uint8Array(32);
    for (var i = 0; i < bytes.length; i++) {
      padded[i] = bytes[i];
    }
    return bytesToHex(padded);
  }

  function sliceWord(hex, index) {
    var h = normalizeHex(hex);
    var start = index * 64;
    var part = h.slice(start, start + 64);
    if (part.length < 64) {
      part = part + new Array(65 - part.length).join('0');
    }
    return part;
  }

  function decodeUint(hex, index) {
    var w = sliceWord(hex, index);
    if (!w) return 0;
    return Number(BigInt('0x' + w));
  }

  function decodeAddress(hex, index) {
    var w = sliceWord(hex, index);
    var addr = w.slice(24, 64);
    return '0x' + addr;
  }

  function decodeBool(hex, index) {
    var w = sliceWord(hex, index);
    return BigInt('0x' + (w || '0')) !== BigInt(0);
  }

  function decodeBytes8(hex, index) {
    var w = sliceWord(hex, index);
    return '0x' + w.slice(0, 16);
  }

  function decodeDynamicBytes(hex, headIndex) {
    var h = normalizeHex(hex);
    var offsetWord = sliceWord(h, headIndex);
    var offset = Number(BigInt('0x' + offsetWord));
    var byteStart = offset * 2;
    var lenWord = h.slice(byteStart, byteStart + 64);
    if (lenWord.length < 64) return '';
    var len = Number(BigInt('0x' + lenWord));
    var dataStart = byteStart + 64;
    var dataHex = h.slice(dataStart, dataStart + len * 2);
    return bytesToUtf8(hexToBytes(dataHex));
  }

  function decodeGetPattern(resultHex) {
    var h = normalizeHex(resultHex);
    return {
      code: decodeBytes8(h, 0),
      title: decodeDynamicBytes(h, 1),
      hookCount: decodeUint(h, 2),
      isSealed: decodeBool(h, 3),
      cardCount: decodeUint(h, 4)
    };
  }

  function buildCallData(fnName, args) {
    var entry = READ_ABI[fnName];
    if (!entry) throw new Error('Unknown function: ' + fnName);
    var data = entry.selector;
    var values = args || [];
    for (var i = 0; i < entry.inputs.length; i++) {
      var type = entry.inputs[i];
      var val = values[i];
      if (type === 'uint256') {
        data += encodeUint256(val);
      } else if (type === 'bytes8') {
        data += encodeBytes8Code(val);
      } else if (type === 'address') {
        var addr = normalizeHex(String(val || '')).padStart(64, '0');
        data += addr.slice(addr.length - 64);
      } else if (type === 'uint32') {
        data += word(val);
      } else if (type === 'bool') {
        data += word(val ? 1 : 0);
      } else {
        throw new Error('Unsupported input type: ' + type);
      }
    }
    return data;
  }

  function rpcCall(method, params) {
    return fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params })
    }).then(function (res) {
      if (!res || !res.ok) {
        throw new Error('RPC request failed.');
      }
      return res.json();
    }).then(function (json) {
      if (!json || json.error) {
        var msg = json && json.error && json.error.message ? json.error.message : 'RPC error.';
        throw new Error(msg);
      }
      return json.result;
    });
  }

  function ethCall(fnName, args) {
    var data = buildCallData(fnName, args);
    return rpcCall('eth_call', [{ to: CONTRACT_ADDRESS, data: data }, 'latest']);
  }

  function isBytes8Topic(topicHex) {
    var h = normalizeHex(topicHex);
    if (h.length !== 64) return false;
    for (var i = 16; i < 64; i++) {
      if (h.charAt(i) !== '0') return false;
    }
    var hasData = false;
    for (var j = 0; j < 16; j++) {
      if (h.charAt(j) !== '0') { hasData = true; break; }
    }
    return hasData;
  }

  function discoverPatternCodes() {
    return rpcCall('eth_getLogs', [{
      address: CONTRACT_ADDRESS,
      fromBlock: '0x0',
      toBlock: 'latest'
    }]).then(function (logs) {
      var codes = [];
      var seen = {};
      var list = Array.isArray(logs) ? logs : [];
      for (var i = 0; i < list.length; i++) {
        var log = list[i];
        var topics = log && log.topics;
        if (!topics || topics.length < 2) continue;
        var topic1 = topics[1];
        if (isBytes8Topic(topic1)) {
          var code = '0x' + normalizeHex(topic1).slice(0, 16);
          if (!seen[code]) {
            seen[code] = true;
            codes.push(code);
          }
        }
      }
      return codes;
    }).catch(function () {
      return [];
    });
  }

  function getEl(id) {
    return document.getElementById(id);
  }

  function setText(el, text) {
    if (el) el.textContent = text;
  }

  function show(el) {
    if (el) el.hidden = false;
  }

  function hide(el) {
    if (el) el.hidden = true;
  }

  function clearChildren(el) {
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function countLiftedBits(mask) {
    var value = Number(mask) >>> 0;
    var count = 0;
    for (var i = 0; i < 32; i++) {
      if ((value & (1 << i)) !== 0) count++;
    }
    return count;
  }

  function formatMask(mask) {
    var n = Number(mask) >>> 0;
    var hex = n.toString(16).toUpperCase();
    while (hex.length < 8) hex = '0' + hex;
    return '0x' + hex;
  }

  function displayCode(codeHex) {
    var h = normalizeHex(codeHex).slice(0, 16);
    var bytes = hexToBytes(h);
    var ascii = '';
    var printable = true;
    for (var i = 0; i < bytes.length; i++) {
      var b = bytes[i];
      if (b === 0) break;
      if (b >= 32 && b <= 126) {
        ascii += String.fromCharCode(b);
      } else {
        printable = false;
        break;
      }
    }
    if (printable && ascii.length > 0) {
      return ascii + ' (' + '0x' + h + ')';
    }
    return '0x' + h;
  }

  function shortAddress(addr) {
    var a = String(addr || '');
    if (a.length < 12) return a;
    return a;
  }

  function init() {
    var connectBtn = getEl('connect-wallet');
    var walletAccount = getEl('wallet-account');
    var contractAddressEl = getEl('contract-address');
    var curatorEl = getEl('curator-address');
    var patternCountEl = getEl('pattern-count');
    var patternSelect = getEl('pattern-select');
    var refreshBtn = getEl('refresh-btn');
    var retryBtn = getEl('retry-btn');
    var statusEl = getEl('status');
    var errorEl = getEl('error');
    var emptyStateEl = getEl('empty-state');
    var patternDetailsEl = getEl('pattern-details');
    var patternTitleEl = getEl('pattern-title');
    var patternMetaEl = getEl('pattern-meta');
    var cardsGrid = getEl('cards-grid');
    var cardsEmptyEl = getEl('cards-empty');

    var patterns = [];
    var selectedCode = '';
    var loadToken = 0;

    setText(contractAddressEl, CONTRACT_ADDRESS);

    function setStatus(message) {
      setText(statusEl, message);
    }

    function setError(message) {
      if (message) {
        setText(errorEl, message);
        show(errorEl);
        show(retryBtn);
      } else {
        setText(errorEl, '');
        hide(errorEl);
        hide(retryBtn);
      }
    }

    function setLoadingState(message) {
      setStatus(message || 'Loading archive data…');
      setError('');
    }

    function renderPatternDetails(pattern) {
      if (!pattern) {
        setText(patternTitleEl, '—');
        setText(patternMetaEl, '—');
        return;
      }
      setText(patternTitleEl, pattern.title || '(Untitled pattern)');
      var meta = 'Code: ' + displayCode(pattern.code) +
        ' | Hooks: ' + pattern.hookCount +
        ' | Cards: ' + pattern.cardCount +
        ' | Sealed: ' + (pattern.isSealed ? 'Yes' : 'No');
      setText(patternMetaEl, meta);
    }

    function renderCardsEmpty(message, visible) {
      if (cardsEmptyEl) {
        var p = cardsEmptyEl.querySelector('.empty-copy');
        if (p && message) p.textContent = message;
        if (visible) show(cardsEmptyEl); else hide(cardsEmptyEl);
      }
    }

    function renderCards(cards, hookCount) {
      clearChildren(cardsGrid);
      if (!cards || cards.length === 0) {
        renderCardsEmpty('No cards have been added to this pattern yet.', true);
        return;
      }
      renderCardsEmpty('', false);

      var header = document.createElement('div');
      header.className = 'card-row card-row-header';
      var hPos = document.createElement('div');
      hPos.className = 'card-pos';
      hPos.textContent = 'Card';
      var hHoles = document.createElement('div');
      hHoles.className = 'card-holes-label';
      hHoles.textContent = 'Hooks (1–32 mask)';
      var hInfo = document.createElement('div');
      hInfo.className = 'card-info';
      hInfo.textContent = 'Lifted / Mask';
      header.appendChild(hPos);
      header.appendChild(hHoles);
      header.appendChild(hInfo);
      cardsGrid.appendChild(header);

      for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        var row = document.createElement('div');
        row.className = 'card-row';
        row.setAttribute('data-position', String(card.position));

        var pos = document.createElement('div');
        pos.className = 'card-pos card-index';
        pos.textContent = 'Card ' + card.position;

        var holes = document.createElement('div');
        holes.className = 'card-holes';
        holes.setAttribute('aria-label', 'Card ' + card.position + ' hook holes');
        var maskValue = Number(card.mask) >>> 0;
        for (var bit = 0; bit < 32; bit++) {
          var hole = document.createElement('span');
          var lifted = ((maskValue >>> bit) & 1) === 1;
          hole.className = 'hole ' + (lifted ? 'lifted' : 'unpunched');
          hole.setAttribute('data-lifted', lifted ? 'true' : 'false');
          hole.setAttribute('title', 'Hook ' + (bit + 1) + (lifted ? ': lifted' : ': unpunched'));
          holes.appendChild(hole);
        }

        var info = document.createElement('div');
        info.className = 'card-info card-lifted';
        var liftedCount = countLiftedBits(maskValue);
        info.textContent = liftedCount + ' lifted · ' + formatMask(maskValue);

        row.appendChild(pos);
        row.appendChild(holes);
        row.appendChild(info);
        cardsGrid.appendChild(row);
      }
    }

    function populatePatternSelect(items) {
      clearChildren(patternSelect);
      if (!items || items.length === 0) {
        var emptyOpt = document.createElement('option');
        emptyOpt.value = '';
        emptyOpt.textContent = 'No patterns available';
        patternSelect.appendChild(emptyOpt);
        patternSelect.disabled = true;
        return;
      }
      patternSelect.disabled = false;
      for (var i = 0; i < items.length; i++) {
        var p = items[i];
        var opt = document.createElement('option');
        opt.value = p.code;
        var label = p.title ? p.title : displayCode(p.code);
        opt.textContent = label + ' (' + p.cardCount + ' cards)';
        patternSelect.appendChild(opt);
      }
    }

    function findPattern(code) {
      for (var i = 0; i < patterns.length; i++) {
        if (patterns[i].code === code) return patterns[i];
      }
      return null;
    }

    function loadCardsForPattern(pattern) {
      var code = pattern.code;
      var total = pattern.cardCount;
      if (!total || total < 1) {
        renderCards([], pattern.hookCount);
        return Promise.resolve();
      }
      var cards = new Array(total);
      var promises = [];
      for (var i = 0; i < total; i++) {
        (function (index) {
          var position = index + 1;
          var p = ethCall('getCard', [code, position]).then(function (result) {
            var mask = decodeUint(result, 0);
            cards[index] = { position: position, mask: mask };
          });
          promises.push(p);
        })(i);
      }
      return Promise.all(promises).then(function () {
        // Ensure order by position
        var ordered = [];
        for (var k = 0; k < cards.length; k++) {
          ordered.push(cards[k] || { position: k + 1, mask: 0 });
        }
        renderCards(ordered, pattern.hookCount);
      });
    }

    function selectPattern(code) {
      selectedCode = code;
      var pattern = findPattern(code);
      if (!pattern) {
        renderPatternDetails(null);
        clearChildren(cardsGrid);
        renderCardsEmpty('Select a pattern to view its cards.', true);
        return Promise.resolve();
      }
      renderPatternDetails(pattern);
      setStatus('Loading cards for "' + (pattern.title || displayCode(pattern.code)) + '"…');
      return loadCardsForPattern(pattern).then(function () {
        var count = pattern.cardCount;
        if (count === 0) {
          setStatus('Pattern "' + (pattern.title || displayCode(pattern.code)) + '" has no cards yet.');
        } else {
          setStatus('Showing ' + count + ' card' + (count === 1 ? '' : 's') + ' for "' + (pattern.title || displayCode(pattern.code)) + '".');
        }
      });
    }

    function loadArchive() {
      var token = ++loadToken;
      setLoadingState('Loading archive data from Sepolia…');
      hide(emptyStateEl);
      renderCardsEmpty('', false);
      clearChildren(cardsGrid);
      renderPatternDetails(null);

      return ethCall('archiveCurator', []).then(function (curatorHex) {
        if (token !== loadToken) return;
        var curator = decodeAddress(curatorHex, 0);
        setText(curatorEl, shortAddress(curator));
        return ethCall('patternCount', []);
      }).then(function (countHex) {
        if (token !== loadToken) return;
        var count = decodeUint(countHex, 0);
        setText(patternCountEl, String(count));

        if (count === 0) {
          patterns = [];
          populatePatternSelect([]);
          show(emptyStateEl);
          renderPatternDetails(null);
          clearChildren(cardsGrid);
          renderCardsEmpty('No cards to display.', false);
          setStatus('No patterns registered.');
          setError('');
          return;
        }

        return discoverPatternCodes().then(function (codes) {
          if (token !== loadToken) return;
          var uniqueCodes = [];
          var seen = {};
          for (var i = 0; i < codes.length; i++) {
            var c = codes[i];
            if (c && !seen[c]) { seen[c] = true; uniqueCodes.push(c); }
          }

          if (uniqueCodes.length === 0) {
            // Fallback: try to read patterns by probing common case where count is known but logs unavailable.
            // Without an indexer we cannot enumerate unknown codes; show a helpful message.
            patterns = [];
            populatePatternSelect([]);
            hide(emptyStateEl);
            setText(patternCountEl, String(count));
            setStatus('Found ' + count + ' pattern' + (count === 1 ? '' : 's') + ' but could not discover pattern codes from logs.');
            setError('Pattern codes could not be discovered. Refresh to try again.');
            return;
          }

          var detailPromises = [];
          var loaded = [];
          for (var j = 0; j < uniqueCodes.length; j++) {
            (function (code) {
              var p = ethCall('getPattern', [code]).then(function (result) {
                var info = decodeGetPattern(result);
                // Preserve the queried code if decoding yields empty
                if (!info.code || info.code === '0x0000000000000000') {
                  info.code = code;
                }
                loaded.push(info);
              }).catch(function () {
                // Skip patterns that fail to decode
              });
              detailPromises.push(p);
            })(uniqueCodes[j]);
          }

          return Promise.all(detailPromises).then(function () {
            if (token !== loadToken) return;
            // Keep stable order by code
            loaded.sort(function (a, b) {
              if (a.code < b.code) return -1;
              if (a.code > b.code) return 1;
              return 0;
            });
            patterns = loaded;
            setText(patternCountEl, String(count));

            if (patterns.length === 0) {
              populatePatternSelect([]);
              show(emptyStateEl);
              setStatus('No patterns registered.');
              setError('');
              return;
            }

            hide(emptyStateEl);
            populatePatternSelect(patterns);
            var initial = patterns[0].code;
            patternSelect.value = initial;
            return selectPattern(initial);
          });
        });
      }).catch(function (err) {
        if (token !== loadToken) return;
        var message = err && err.message ? err.message : 'Could not load archive data.';
        setStatus('Unable to load archive data.');
        setError(message + ' Check the connection and try again.');
        setText(patternCountEl, '—');
        setText(curatorEl, '—');
        populatePatternSelect([]);
        hide(emptyStateEl);
        renderPatternDetails(null);
        clearChildren(cardsGrid);
        renderCardsEmpty('', false);
      });
    }

    function onPatternChange() {
      var code = patternSelect.value;
      if (!code) {
        selectedCode = '';
        renderPatternDetails(null);
        clearChildren(cardsGrid);
        renderCardsEmpty('Select a pattern to view its cards.', true);
        setStatus('Select a pattern to view its cards.');
        return;
      }
      var token = ++loadToken;
      setError('');
      selectPattern(code).catch(function (err) {
        if (token !== loadToken) return;
        var message = err && err.message ? err.message : 'Could not load cards.';
        setStatus('Unable to load pattern cards.');
        setError(message + ' Check the connection and try again.');
      });
    }

    function connectWallet() {
      setError('');
      var eth = window.ethereum;
      if (!eth || typeof eth.request !== 'function') {
        setText(walletAccount, 'Not connected');
        setError('No Ethereum wallet was found. Install a wallet to connect.');
        setStatus('Wallet connection unavailable.');
        return;
      }
      setStatus('Requesting wallet connection…');
      eth.request({ method: 'eth_requestAccounts', params: [] }).then(function (accounts) {
        var list = Array.isArray(accounts) ? accounts : [];
        if (list.length > 0 && list[0]) {
          setText(walletAccount, String(list[0]));
          setStatus('Wallet connected.');
          setError('');
        } else {
          setText(walletAccount, 'Not connected');
          setStatus('No account was returned by the wallet.');
        }
      }).catch(function (err) {
        var message = err && err.message ? err.message : 'Wallet connection was rejected.';
        setText(walletAccount, 'Not connected');
        setStatus('Wallet connection failed.');
        setError(message);
      });
    }

    if (connectBtn) {
      connectBtn.addEventListener('click', function () {
        connectWallet();
      });
    }

    if (refreshBtn) {
      refreshBtn.addEventListener('click', function () {
        loadArchive();
      });
    }

    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        loadArchive();
      });
    }

    if (patternSelect) {
      patternSelect.addEventListener('change', function () {
        onPatternChange();
      });
    }

    loadArchive();
  }

  var api = {
    init: init,
    word: word,
    encodeUint256: encodeUint256,
    encodeBytes8Code: encodeBytes8Code,
    sliceWord: sliceWord,
    decodeUint: decodeUint,
    decodeAddress: decodeAddress,
    decodeBool: decodeBool,
    decodeBytes8: decodeBytes8,
    decodeDynamicBytes: decodeDynamicBytes,
    decodeGetPattern: decodeGetPattern,
    buildCallData: buildCallData,
    CONTRACT_ADDRESS: CONTRACT_ADDRESS,
    RPC_URL: RPC_URL,
    READ_ABI: READ_ABI
  };

  window.JacquardCardArchiveApp = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
