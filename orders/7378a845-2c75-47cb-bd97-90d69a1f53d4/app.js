(function () {
  'use strict';

  var CONTRACT_ADDRESS = '0xb84ab08e7119636D7109EB2c006807bEC29AA677';
  var CHAIN_ID = 11155111;
  var RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  var SELECTORS = {
    calibrationCount: '0x980363b9',
    chiefConservator: '0xb03aadc2',
    getCalibration: '0xb29e4acd',
    latestForPlanet: '0x0d0d4e15'
  };

  var PLANET_NAMES = {
    1: 'Mercury',
    2: 'Venus',
    3: 'Earth',
    4: 'Mars',
    5: 'Jupiter',
    6: 'Saturn',
    7: 'Uranus',
    8: 'Neptune'
  };

  var state = {
    count: 0,
    chief: '',
    planetRows: [],
    sessions: []
  };

  var initialized = false;

  function word(value) {
    var v = BigInt(value);
    var mask = (BigInt(1) << BigInt(256)) - BigInt(1);
    var hex = (v & mask).toString(16);
    while (hex.length < 64) {
      hex = '0' + hex;
    }
    return hex;
  }

  function encodeUint256(v) {
    return word(v);
  }

  function encodeUint8(v) {
    return word(v);
  }

  function stripHex(h) {
    if (!h) return '';
    var s = String(h);
    if (s.indexOf('0x') === 0 || s.indexOf('0X') === 0) {
      return s.slice(2);
    }
    return s;
  }

  function decodeUint256(wordHex) {
    var h = stripHex(wordHex);
    var part = h.slice(0, 64);
    if (part.length === 0) return BigInt(0);
    return BigInt('0x' + part);
  }

  function decodeInt32(wordHex) {
    var h = stripHex(wordHex).slice(0, 64);
    while (h.length < 64) {
      h = '0' + h;
    }
    var low = h.slice(56, 64);
    var val = parseInt(low, 16);
    if (val >= 0x80000000) {
      return val - 0x100000000;
    }
    return val;
  }

  function decodeUint16(wordHex) {
    var h = stripHex(wordHex).slice(0, 64);
    while (h.length < 64) {
      h = '0' + h;
    }
    return parseInt(h.slice(60, 64), 16);
  }

  function decodeUint8(wordHex) {
    var h = stripHex(wordHex).slice(0, 64);
    while (h.length < 64) {
      h = '0' + h;
    }
    return parseInt(h.slice(62, 64), 16);
  }

  function decodeUint64(wordHex) {
    var h = stripHex(wordHex).slice(0, 64);
    while (h.length < 64) {
      h = '0' + h;
    }
    return BigInt('0x' + h.slice(48, 64));
  }

  function decodeAddress(wordHex) {
    var h = stripHex(wordHex).slice(0, 64);
    while (h.length < 64) {
      h = '0' + h;
    }
    return ('0x' + h.slice(24, 64)).toLowerCase();
  }

  function decodeCalibration(returnHex) {
    var h = stripHex(returnHex);
    if (h.length === 0) {
      return null;
    }
    var off = Number(BigInt('0x' + h.slice(0, 64))) * 2;
    if (off < 0 || off + 384 > h.length) {
      off = 0;
    }
    function w(i) {
      return h.slice(off + i * 64, off + (i + 1) * 64);
    }
    return {
      planetId: decodeUint8(w(0)),
      periodErrorPpm: decodeInt32(w(1)),
      gearRatioNum: decodeUint16(w(2)),
      gearRatioDen: decodeUint16(w(3)),
      conservator: decodeAddress(w(4)),
      calibratedAt: decodeUint64(w(5))
    };
  }

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) {
      el.textContent = value;
    }
  }

  function showEmpty(show) {
    var el = document.getElementById('emptyState');
    if (el) {
      el.hidden = !show;
    }
  }

  function setRetryVisible(show) {
    var el = document.getElementById('retryBtn');
    if (el) {
      el.style.display = show ? '' : '';
    }
  }

  function planetName(id) {
    return PLANET_NAMES[id] || ('Planet ' + String(id));
  }

  function formatPpm(v) {
    var n = Number(v);
    if (n > 0) {
      return '+' + String(n);
    }
    return String(n);
  }

  function cell(text) {
    var td = document.createElement('td');
    td.textContent = text;
    return td;
  }

  function cellMuted(text) {
    var td = document.createElement('td');
    td.textContent = text;
    td.className = 'muted-value';
    return td;
  }

  function renderStatus(message, tone) {
    var el = document.getElementById('status');
    if (!el) {
      return;
    }
    el.textContent = message;
    el.className = 'status-message';
    if (tone) {
      el.setAttribute('data-tone', tone);
      el.classList.add('is-' + tone);
    } else {
      el.removeAttribute('data-tone');
    }
  }

  function getSelectedPlanet() {
    var sel = document.getElementById('planetSelect');
    if (!sel) {
      return 'all';
    }
    return sel.value || 'all';
  }

  function renderPlanetSelect(planetRows) {
    var sel = document.getElementById('planetSelect');
    if (!sel) {
      return;
    }
    var current = sel.value || 'all';
    sel.innerHTML = '';

    var allOpt = document.createElement('option');
    allOpt.value = 'all';
    allOpt.textContent = 'All planets';
    sel.appendChild(allOpt);

    for (var i = 0; i < planetRows.length; i++) {
      var row = planetRows[i];
      var opt = document.createElement('option');
      opt.value = String(row.planetId);
      opt.textContent = String(row.planetId) + ' — ' + planetName(row.planetId);
      sel.appendChild(opt);
    }

    var hasCurrent = false;
    for (var j = 0; j < sel.options.length; j++) {
      if (sel.options[j].value === current) {
        hasCurrent = true;
        break;
      }
    }
    sel.value = hasCurrent ? current : 'all';
  }

  function renderPlanetTable() {
    var tbody = document.getElementById('planetTableBody');
    if (!tbody) {
      return;
    }
    var filter = getSelectedPlanet();
    var rows = [];
    for (var i = 0; i < state.planetRows.length; i++) {
      var row = state.planetRows[i];
      if (filter === 'all' || String(row.planetId) === filter) {
        rows.push(row);
      }
    }

    tbody.innerHTML = '';
    if (rows.length === 0) {
      var emptyTr = document.createElement('tr');
      emptyTr.className = 'empty-row';
      var emptyTd = document.createElement('td');
      emptyTd.colSpan = 6;
      emptyTd.textContent = 'No planet records match the selected filter.';
      emptyTr.appendChild(emptyTd);
      tbody.appendChild(emptyTr);
      return;
    }

    for (var k = 0; k < rows.length; k++) {
      var item = rows[k];
      var tr = document.createElement('tr');
      tr.setAttribute('data-planet-id', String(item.planetId));
      tr.appendChild(cell(String(item.planetId) + ' — ' + planetName(item.planetId)));
      if (item.record) {
        tr.appendChild(cell('Session #' + String(item.record.idx)));
        tr.appendChild(cell(formatPpm(item.record.periodErrorPpm)));
        tr.appendChild(cell(String(item.record.gearRatioNum) + ' / ' + String(item.record.gearRatioDen)));
        tr.appendChild(cell(String(item.record.conservator)));
        tr.appendChild(cell(String(item.record.calibratedAt)));
      } else {
        tr.appendChild(cellMuted('No calibration yet'));
        tr.appendChild(cellMuted('—'));
        tr.appendChild(cellMuted('—'));
        tr.appendChild(cellMuted('—'));
        tr.appendChild(cellMuted('—'));
      }
      tbody.appendChild(tr);
    }
  }

  function renderPlanetTableError() {
    var tbody = document.getElementById('planetTableBody');
    if (!tbody) {
      return;
    }
    tbody.innerHTML = '';
    var tr = document.createElement('tr');
    tr.className = 'empty-row';
    var td = document.createElement('td');
    td.colSpan = 6;
    td.textContent = 'Planet records could not be loaded.';
    tr.appendChild(td);
    tbody.appendChild(tr);
  }

  function renderSessions() {
    var tbody = document.getElementById('sessionsTableBody');
    if (!tbody) {
      return;
    }
    tbody.innerHTML = '';

    if (state.sessions.length === 0) {
      var emptyTr = document.createElement('tr');
      emptyTr.className = 'empty-row';
      var emptyTd = document.createElement('td');
      emptyTd.colSpan = 6;
      emptyTd.textContent = 'No calibration sessions recorded.';
      emptyTr.appendChild(emptyTd);
      tbody.appendChild(emptyTr);
      return;
    }

    for (var i = 0; i < state.sessions.length; i++) {
      var rec = state.sessions[i];
      var tr = document.createElement('tr');
      tr.setAttribute('data-session-idx', String(rec.idx));
      tr.appendChild(cell(String(rec.idx)));
      tr.appendChild(cell(String(rec.planetId) + ' — ' + planetName(rec.planetId)));
      tr.appendChild(cell(formatPpm(rec.periodErrorPpm)));
      tr.appendChild(cell(String(rec.gearRatioNum) + ' / ' + String(rec.gearRatioDen)));
      tr.appendChild(cell(String(rec.conservator)));
      tr.appendChild(cell(String(rec.calibratedAt)));
      tbody.appendChild(tr);
    }
  }

  function renderSessionsError() {
    var tbody = document.getElementById('sessionsTableBody');
    if (!tbody) {
      return;
    }
    tbody.innerHTML = '';
    var tr = document.createElement('tr');
    tr.className = 'empty-row';
    var td = document.createElement('td');
    td.colSpan = 6;
    td.textContent = 'Session records could not be loaded.';
    tr.appendChild(td);
    tbody.appendChild(tr);
  }

  function rpcCall(method, params) {
    var body = {
      jsonrpc: '2.0',
      id: 1,
      method: method,
      params: params
    };
    return fetch(RPC_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json'
      },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (!res.ok) {
        throw new Error('RPC HTTP ' + String(res.status));
      }
      return res.json();
    }).then(function (json) {
      if (!json || typeof json !== 'object') {
        throw new Error('Invalid RPC response');
      }
      if (json.error) {
        var msg = (json.error && json.error.message) ? json.error.message : 'RPC error';
        throw new Error(msg);
      }
      return json.result;
    });
  }

  function ethCall(data) {
    return rpcCall('eth_call', [{ to: CONTRACT_ADDRESS, data: data }, 'latest']);
  }

  function loadCalibration(index) {
    var idx = index;
    var data = SELECTORS.getCalibration + encodeUint256(idx);
    return ethCall(data).then(function (hex) {
      var rec = decodeCalibration(hex);
      if (rec) {
        rec.idx = idx;
      }
      return rec;
    });
  }

  function loadRegistry() {
    renderStatus('Loading registry data from Sepolia…', 'loading');
    showEmpty(false);
    setRetryVisible(true);

    return ethCall(SELECTORS.calibrationCount).then(function (countHex) {
      var count = Number(decodeUint256(countHex));
      return ethCall(SELECTORS.chiefConservator).then(function (chiefHex) {
        var chief = decodeAddress(chiefHex);

        var planetIds = [1, 2, 3, 4, 5, 6, 7, 8];
        var planetPromises = [];
        for (var p = 0; p < planetIds.length; p++) {
          (function (planetId) {
            var pid = planetId;
            var callData = SELECTORS.latestForPlanet + encodeUint8(pid);
            var promise = ethCall(callData).then(function (latestHex) {
              var latestPlusOne = Number(decodeUint256(latestHex));
              if (latestPlusOne > 0) {
                var idx = latestPlusOne - 1;
                return loadCalibration(idx).then(function (record) {
                  return { planetId: pid, latestPlusOne: latestPlusOne, record: record };
                });
              }
              return { planetId: pid, latestPlusOne: 0, record: null };
            });
            planetPromises.push(promise);
          })(planetIds[p]);
        }

        return Promise.all(planetPromises).then(function (planetRows) {
          var sessionPromises = [];
          for (var i = count - 1; i >= 0; i--) {
            (function (sessionIndex) {
              var idx = sessionIndex;
              sessionPromises.push(loadCalibration(idx));
            })(i);
          }

          return Promise.all(sessionPromises).then(function (sessions) {
            state.count = count;
            state.chief = chief;
            state.planetRows = planetRows;
            state.sessions = sessions;

            setText('contractAddressValue', CONTRACT_ADDRESS);
            setText('networkStatusValue', 'Ethereum Sepolia (chain ' + String(CHAIN_ID) + ')');
            setText('chiefConservatorValue', chief);
            setText('calibrationCountValue', String(count));

            renderPlanetSelect(planetRows);
            renderPlanetTable();
            renderSessions();

            if (count === 0) {
              showEmpty(true);
              renderStatus('0 calibrations recorded. The registry is ready and empty.', 'ready');
            } else {
              showEmpty(false);
              var label = count === 1 ? 'calibration' : 'calibrations';
              renderStatus('Loaded ' + String(count) + ' ' + label + ' from the registry.', 'ready');
            }
          });
        });
      });
    }).catch(function () {
      setText('chiefConservatorValue', 'Unavailable');
      setText('calibrationCountValue', 'Unavailable');
      renderPlanetTableError();
      renderSessionsError();
      showEmpty(false);
      renderStatus('Could not load registry data from Sepolia. Check your connection and try again.', 'error');
      setRetryVisible(true);
    });
  }

  function refresh() {
    return loadRegistry();
  }

  function connectWallet() {
    var statusEl = document.getElementById('walletStatus');
    if (typeof window === 'undefined' || !window.ethereum || typeof window.ethereum.request !== 'function') {
      if (statusEl) {
        statusEl.textContent = 'No Ethereum wallet detected. Install a wallet to connect.';
      }
      renderStatus('No Ethereum wallet detected in this browser.', 'error');
      return Promise.resolve();
    }

    return window.ethereum.request({ method: 'eth_requestAccounts', params: [] }).then(function (accounts) {
      var account = '';
      if (Array.isArray(accounts) && accounts.length > 0 && accounts[0]) {
        account = String(accounts[0]);
      }
      if (statusEl) {
        statusEl.textContent = account ? ('Connected: ' + account) : 'No account returned.';
      }
      return account;
    }).catch(function () {
      if (statusEl) {
        statusEl.textContent = 'Wallet connection cancelled or failed.';
      }
      renderStatus('Wallet connection was not completed.', 'error');
      return '';
    });
  }

  function init() {
    setText('contractAddressValue', CONTRACT_ADDRESS);
    setText('networkStatusValue', 'Ethereum Sepolia (chain ' + String(CHAIN_ID) + ')');

    var connectBtn = document.getElementById('connectWalletBtn');
    if (connectBtn) {
      connectBtn.addEventListener('click', function () {
        connectWallet();
      });
    }

    var retryBtn = document.getElementById('retryBtn');
    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        refresh();
      });
    }

    var planetSelect = document.getElementById('planetSelect');
    if (planetSelect) {
      planetSelect.addEventListener('change', function () {
        renderPlanetTable();
      });
    }

    return loadRegistry();
  }

  function safeInit() {
    if (initialized) {
      return;
    }
    initialized = true;
    init();
  }

  function boot() {
    if (typeof document === 'undefined') {
      return;
    }
    document.addEventListener('DOMContentLoaded', function () {
      safeInit();
    });
    if (document.readyState !== 'loading') {
      safeInit();
    }
  }

  var api = {
    init: init,
    connectWallet: connectWallet,
    loadRegistry: loadRegistry,
    refresh: refresh,
    renderStatus: renderStatus,
    _decodeCalibration: decodeCalibration,
    _decodeUint256: decodeUint256,
    _decodeInt32: decodeInt32,
    _decodeUint16: decodeUint16,
    _decodeUint8: decodeUint8,
    _decodeAddress: decodeAddress,
    _encodeUint256: encodeUint256,
    _encodeUint8: encodeUint8,
    _word: word,
    config: {
      CONTRACT_ADDRESS: CONTRACT_ADDRESS,
      CHAIN_ID: CHAIN_ID,
      RPC_URL: RPC_URL,
      SELECTORS: SELECTORS
    }
  };

  var root = (typeof window !== 'undefined') ? window : globalThis;
  root.OrreryDashboard = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  boot();
})();
