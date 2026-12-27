(function () {
  'use strict';

  var RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  var CONTRACT_ADDRESS = '0x1cfeA63521BEBb383E2694bc8d1329d17E4AAf62';
  var CHAIN_ID = 11155111;

  var SEL = {
    supervisor: '0x4c6a27f9',
    runCount: '0x9196b700',
    getRun: '0x236d50b2',
    runsForModel: '0x6668e53f'
  };

  function byId(id) {
    if (typeof document === 'undefined') return null;
    return document.getElementById(id);
  }

  function setText(id, text) {
    var el = byId(id);
    if (el) el.textContent = text;
  }

  function setStatus(text, kind) {
    var el = byId('status');
    if (!el) return;
    el.textContent = text;
    el.className = 'status-message' + (kind ? ' ' + kind : '');
  }

  function setFilterStatus(text, kind) {
    var el = byId('model-filter-status');
    if (!el) return;
    el.textContent = text;
    el.className = 'status-message status-message-inline' + (kind ? ' ' + kind : '');
  }

  function cleanHex(hex) {
    if (hex === null || hex === undefined) return '';
    var h = String(hex);
    if (h.indexOf('0x') === 0 || h.indexOf('0X') === 0) h = h.slice(2);
    return h;
  }

  function encodeUint256(value) {
    var n = BigInt(value);
    if (n < 0n) {
      n = (1n << 256n) + n;
    }
    return n.toString(16).padStart(64, '0');
  }

  function encodeBytes8Ascii(text) {
    var s = String(text || '');
    var hex = '';
    for (var i = 0; i < 8; i++) {
      var code = i < s.length ? s.charCodeAt(i) : 0;
      if (code < 0 || code > 255) code = 0;
      var part = code.toString(16);
      if (part.length < 2) part = '0' + part;
      hex += part;
    }
    while (hex.length < 64) {
      hex += '0';
    }
    return hex;
  }

  function decodeUint256Word(wordHex) {
    var h = cleanHex(wordHex);
    if (!h) return 0;
    var n = BigInt('0x' + h);
    if (n <= BigInt(Number.MAX_SAFE_INTEGER)) return Number(n);
    return n;
  }

  function decodeAddressWord(wordHex) {
    var h = cleanHex(wordHex);
    while (h.length < 64) h = '0' + h;
    return '0x' + h.slice(24, 64);
  }

  function decodeBytes8Word(wordHex) {
    var h = cleanHex(wordHex);
    while (h.length < 16) h = h + '0';
    var len = 0;
    for (var i = 0; i < 16; i += 2) {
      var byte = parseInt(h.slice(i, i + 2), 16);
      if (!byte) break;
      len += 1;
    }
    var bytes = new Uint8Array(len);
    for (var j = 0; j < len; j++) {
      bytes[j] = parseInt(h.slice(j * 2, j * 2 + 2), 16);
    }
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder().decode(bytes);
    }
    var out = '';
    for (var k = 0; k < bytes.length; k++) {
      out += String.fromCharCode(bytes[k]);
    }
    return out;
  }

  function decodeInt16Word(wordHex) {
    var h = cleanHex(wordHex);
    while (h.length < 64) h = '0' + h;
    var v = parseInt(h.slice(60, 64), 16);
    if (v >= 32768) v = v - 65536;
    return v;
  }

  function decodeRunTuple(resultHex) {
    var h = cleanHex(resultHex);
    while (h.length < 384) h = h + '0';
    return {
      modelCode: decodeBytes8Word(h.slice(0, 64)),
      airspeedDmS: Number(decodeUint256Word(h.slice(64, 128))),
      angleOfAttackX10: decodeInt16Word(h.slice(128, 192)),
      dragCoefficientX10000: Number(decodeUint256Word(h.slice(192, 256))),
      engineer: decodeAddressWord(h.slice(256, 320)),
      runAt: Number(decodeUint256Word(h.slice(320, 384)))
    };
  }

  function decodeUint256Array(resultHex) {
    var h = cleanHex(resultHex);
    if (h.length < 64) return [];
    var off = Number(BigInt('0x' + h.slice(0, 64))) * 2;
    if (h.length < off + 64) return [];
    var len = Number(BigInt('0x' + h.slice(off, off + 64)));
    var out = [];
    for (var i = 0; i < len; i++) {
      var start = off + 64 + i * 64;
      if (h.length < start + 64) break;
      out.push(decodeUint256Word(h.slice(start, start + 64)));
    }
    return out;
  }

  function formatAirspeed(dmS) {
    var n = Number(dmS);
    var mps = (n / 10).toFixed(1);
    return String(n) + ' dm/s (' + mps + ' m/s)';
  }

  function formatAngle(x10) {
    var n = Number(x10);
    var deg = (n / 10).toFixed(1);
    var sign = n > 0 ? '+' : '';
    return sign + deg + '°';
  }

  function formatDrag(x10000) {
    var n = Number(x10000);
    var cd = (n / 10000).toFixed(4);
    return String(n) + ' (Cd ' + cd + ')';
  }

  function formatTimestamp(ts) {
    var n = Number(ts);
    if (!n) return '—';
    var d = new Date(n * 1000);
    if (isNaN(d.getTime())) return String(ts);
    return d.toUTCString().replace('GMT', 'UTC');
  }

  function showEmpty(isEmpty) {
    var el = byId('runs-empty');
    if (el) el.hidden = !isEmpty;
  }

  function clearTable() {
    var tbody = byId('runs-table-body');
    if (tbody) tbody.innerHTML = '';
  }

  function addCell(tr, text) {
    var td = document.createElement('td');
    td.textContent = text;
    tr.appendChild(td);
  }

  function renderRuns(runs) {
    var tbody = byId('runs-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    for (var i = 0; i < runs.length; i++) {
      var r = runs[i];
      var tr = document.createElement('tr');
      addCell(tr, String(r.idx));
      addCell(tr, r.modelCode || '—');
      addCell(tr, formatAirspeed(r.airspeedDmS));
      addCell(tr, formatAngle(r.angleOfAttackX10));
      addCell(tr, formatDrag(r.dragCoefficientX10000));
      addCell(tr, r.engineer || '—');
      addCell(tr, formatTimestamp(r.runAt));
      tbody.appendChild(tr);
    }
  }

  function showLoadingTable() {
    var tbody = byId('runs-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    var tr = document.createElement('tr');
    tr.className = 'loading-row';
    var td = document.createElement('td');
    td.colSpan = 7;
    td.textContent = 'Loading run records…';
    tr.appendChild(td);
    tbody.appendChild(tr);
  }

  function showError(err) {
    var message = 'Could not load ledger data from Sepolia RPC. ';
    var detail = err && err.message ? err.message : 'Unknown error';
    message += detail + '. Check your connection and try again.';
    setStatus(message, 'is-error');
    var tbody = byId('runs-table-body');
    if (tbody) {
      tbody.innerHTML = '';
      var tr = document.createElement('tr');
      tr.className = 'loading-row';
      var td = document.createElement('td');
      td.colSpan = 7;
      td.textContent = 'Run records could not be loaded.';
      tr.appendChild(td);
      tbody.appendChild(tr);
    }
    showEmpty(false);
  }

  function rpcEthCall(dataHex) {
    var body = {
      jsonrpc: '2.0',
      id: 1,
      method: 'eth_call',
      params: [{ to: CONTRACT_ADDRESS, data: dataHex }, 'latest']
    };
    return fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (!res.ok) {
        throw new Error('RPC HTTP ' + res.status);
      }
      return res.json();
    }).then(function (json) {
      if (json && json.error) {
        var msg = json.error && json.error.message ? json.error.message : 'RPC error';
        throw new Error(msg);
      }
      if (!json || typeof json.result !== 'string') {
        throw new Error('Missing RPC result');
      }
      return json.result;
    });
  }

  function fetchOneRun(idx) {
    var index = idx;
    var data = SEL.getRun + encodeUint256(index);
    return rpcEthCall(data).then(function (result) {
      var run = decodeRunTuple(result);
      run.idx = index;
      return run;
    });
  }

  function fetchRunsByIndices(indices) {
    var promises = [];
    for (var i = 0; i < indices.length; i++) {
      var index = indices[i];
      promises.push(fetchOneRun(index));
    }
    return Promise.all(promises);
  }

  function clearFilterInput() {
    var input = byId('model-filter');
    if (input) input.value = '';
  }

  function loadLedger() {
    setStatus('Loading ledger data from Sepolia…', '');
    setFilterStatus('Showing latest ledger runs.', '');
    clearFilterInput();
    showEmpty(false);
    showLoadingTable();

    return rpcEthCall(SEL.supervisor)
      .then(function (supervisorResult) {
        var supervisor = decodeAddressWord(supervisorResult);
        setText('supervisor-address', supervisor);
        return rpcEthCall(SEL.runCount);
      })
      .then(function (countResult) {
        var count = Number(decodeUint256Word(countResult));
        setText('run-count', String(count));

        if (count === 0) {
          clearTable();
          showEmpty(true);
          setStatus('Ledger is ready. 0 runs recorded yet.', 'is-ready');
          return [];
        }

        var maxToShow = 20;
        var start = count > maxToShow ? count - maxToShow : 0;
        var indices = [];
        for (var i = count - 1; i >= start; i--) {
          indices.push(i);
        }
        return fetchRunsByIndices(indices).then(function (runs) {
          return { runs: runs, count: count };
        });
      })
      .then(function (payload) {
        if (!payload || Array.isArray(payload)) {
          return;
        }
        var runs = payload.runs || [];
        var count = payload.count || 0;
        renderRuns(runs);
        showEmpty(runs.length === 0);
        var msg = 'Ledger loaded. Showing ' + runs.length + ' of ' + count + ' run' + (count === 1 ? '' : 's') + '.';
        setStatus(msg, 'is-ready');
      })
      .catch(function (err) {
        showError(err);
      });
  }

  function refresh() {
    return loadLedger();
  }

  function filterByModel() {
    var input = byId('model-filter');
    var raw = input ? input.value : '';
    var code = String(raw || '').trim();
    if (!code) {
      setFilterStatus('Enter a model code to filter, or use Refresh to show latest runs.', 'is-error');
      return Promise.resolve();
    }

    setFilterStatus('Looking up runs for model "' + code + '"…', '');
    setStatus('Loading model runs from Sepolia…', '');
    showEmpty(false);
    showLoadingTable();

    var data = SEL.runsForModel + encodeBytes8Ascii(code);
    return rpcEthCall(data)
      .then(function (result) {
        var indices = decodeUint256Array(result);
        var normalized = [];
        for (var i = 0; i < indices.length; i++) {
          normalized.push(Number(indices[i]));
        }
        if (normalized.length === 0) {
          clearTable();
          showEmpty(true);
          setStatus('No runs found for model "' + code + '".', 'is-ready');
          setFilterStatus('No on-chain runs found for "' + code + '".', 'is-ready');
          return null;
        }
        var ordered = normalized.slice().reverse();
        return fetchRunsByIndices(ordered).then(function (runs) {
          return { runs: runs, code: code };
        });
      })
      .then(function (payload) {
        if (!payload) return;
        var runs = payload.runs || [];
        var modelCode = payload.code || code;
        renderRuns(runs);
        showEmpty(runs.length === 0);
        var suffix = runs.length === 1 ? '' : 's';
        setStatus('Found ' + runs.length + ' run' + suffix + ' for model "' + modelCode + '".', 'is-ready');
        setFilterStatus('Showing ' + runs.length + ' run' + suffix + ' for "' + modelCode + '".', 'is-ready');
      })
      .catch(function (err) {
        var message = err && err.message ? err.message : 'Unknown error';
        setStatus('Could not load model runs. ' + message, 'is-error');
        setFilterStatus('Lookup failed. Check the model code and try again.', 'is-error');
        var tbody = byId('runs-table-body');
        if (tbody) {
          tbody.innerHTML = '';
          var tr = document.createElement('tr');
          tr.className = 'loading-row';
          var td = document.createElement('td');
          td.colSpan = 7;
          td.textContent = 'Run records could not be loaded.';
          tr.appendChild(td);
          tbody.appendChild(tr);
        }
        showEmpty(false);
      });
  }

  function connectWallet() {
    var statusEl = byId('wallet-status');
    if (typeof window === 'undefined' || !window.ethereum || typeof window.ethereum.request !== 'function') {
      if (statusEl) statusEl.textContent = 'No Ethereum wallet detected. Install a wallet like MetaMask to connect.';
      return Promise.resolve();
    }
    if (statusEl) statusEl.textContent = 'Requesting wallet connection…';
    return window.ethereum.request({ method: 'eth_requestAccounts', params: [] })
      .then(function (accounts) {
        var account = accounts && accounts.length ? accounts[0] : null;
        if (account) {
          if (statusEl) statusEl.textContent = 'Connected: ' + account;
        } else {
          if (statusEl) statusEl.textContent = 'No account returned. Please unlock your wallet and try again.';
        }
      })
      .catch(function (err) {
        var msg = err && err.message ? err.message : 'Connection request failed.';
        if (statusEl) statusEl.textContent = 'Wallet connection failed: ' + msg;
      });
  }

  function init() {
    setText('contract-address', CONTRACT_ADDRESS);

    var connectBtn = byId('connect-wallet');
    if (connectBtn) {
      connectBtn.addEventListener('click', function (e) {
        if (e && e.preventDefault) e.preventDefault();
        connectWallet();
      });
    }

    var refreshBtn = byId('refresh-button');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', function (e) {
        if (e && e.preventDefault) e.preventDefault();
        refresh();
      });
    }

    var filterBtn = byId('model-filter-button');
    if (filterBtn) {
      filterBtn.addEventListener('click', function (e) {
        if (e && e.preventDefault) e.preventDefault();
        filterByModel();
      });
    }

    var filterInput = byId('model-filter');
    if (filterInput) {
      filterInput.addEventListener('keydown', function (e) {
        if (e && e.key === 'Enter') {
          if (e.preventDefault) e.preventDefault();
          filterByModel();
        }
      });
    }

    return loadLedger();
  }

  var api = {
    init: init,
    connectWallet: connectWallet,
    loadLedger: loadLedger,
    refresh: refresh,
    filterByModel: filterByModel,
    rpcEthCall: rpcEthCall,
    encodeUint256: encodeUint256,
    encodeBytes8Ascii: encodeBytes8Ascii,
    decodeUint256Word: decodeUint256Word,
    decodeAddressWord: decodeAddressWord,
    decodeBytes8Word: decodeBytes8Word,
    decodeInt16Word: decodeInt16Word,
    decodeRunTuple: decodeRunTuple,
    decodeUint256Array: decodeUint256Array
  };

  if (typeof window !== 'undefined') {
    window.WindTunnelApp = api;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      init();
    });
  }
})();
