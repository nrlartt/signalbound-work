(function () {
  'use strict';

  var CONTRACT_ADDRESS = '0xB3Cc029E488CA2Cc46d8B7e9f9402a6F341D2c5E';
  var RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  var SEL_DIRECTOR = '0x918d36fa';
  var SEL_SHOW_COUNT = '0x5f0b8444';
  var SEL_GET_SHOW = '0x590f9ece';

  function word(value) {
    return BigInt(value).toString(16).padStart(64, '0');
  }

  function encodeUint256(n) {
    return word(n);
  }

  function decodeUint256(hexWord) {
    var clean = String(hexWord || '').replace(/^0x/, '');
    if (!clean) return 0n;
    return BigInt('0x' + clean);
  }

  function decodeAddress(word64) {
    var clean = String(word64 || '').replace(/^0x/, '').padStart(64, '0');
    return '0x' + clean.slice(24).toLowerCase();
  }

  function decodeBytes8(word64) {
    var clean = String(word64 || '').replace(/^0x/, '').padStart(64, '0');
    var hex = clean.slice(0, 16);
    var bytes = [];
    for (var i = 0; i < 16; i += 2) {
      var b = parseInt(hex.slice(i, i + 2), 16);
      if (b === 0) {
        break;
      }
      bytes.push(b);
    }
    if (bytes.length === 0) {
      return '';
    }
    try {
      var text = new TextDecoder('utf-8').decode(new Uint8Array(bytes));
      var printable = true;
      for (var j = 0; j < text.length; j++) {
        var code = text.charCodeAt(j);
        if (code < 32 && code !== 9) {
          printable = false;
          break;
        }
      }
      if (printable && text.length > 0) {
        return text;
      }
    } catch (e) {
      // fall through to hex fallback
    }
    var trimmed = hex.replace(/(00)+$/, '');
    return '0x' + trimmed;
  }

  function decodeShow(resultHex) {
    var h = String(resultHex || '').replace(/^0x/, '');
    var w0 = h.slice(0, 64).padEnd(64, '0');
    var w1 = h.slice(64, 128).padEnd(64, '0');
    var w2 = h.slice(128, 192).padEnd(64, '0');
    var w3 = h.slice(192, 256).padEnd(64, '0');
    var w4 = h.slice(256, 320).padEnd(64, '0');
    return {
      showCode: decodeBytes8(w0),
      audienceCount: decodeUint256(w1),
      durationMin: decodeUint256(w2),
      presenter: decodeAddress(w3),
      startedAt: decodeUint256(w4)
    };
  }

  function lastWord(hex) {
    var h = String(hex || '').replace(/^0x/, '');
    if (h.length < 64) {
      h = h.padStart(64, '0');
    }
    return h.slice(h.length - 64);
  }

  async function ethCall(dataHex) {
    var body = {
      jsonrpc: '2.0',
      id: 1,
      method: 'eth_call',
      params: [{ to: CONTRACT_ADDRESS, data: dataHex }, 'latest']
    };
    var res = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res || !res.ok) {
      throw new Error('RPC request failed');
    }
    var json = await res.json();
    if (!json || typeof json.result !== 'string') {
      var msg = json && json.error && json.error.message ? json.error.message : 'Missing RPC result';
      throw new Error(msg);
    }
    return json.result;
  }

  function setStatus(message) {
    var el = document.getElementById('status');
    if (el) {
      el.textContent = message;
    }
  }

  function showError(message) {
    var box = document.getElementById('error-box');
    var msg = document.getElementById('error-message');
    if (msg) {
      msg.textContent = message;
    }
    if (box) {
      box.hidden = false;
    }
  }

  function hideError() {
    var box = document.getElementById('error-box');
    if (box) {
      box.hidden = true;
    }
  }

  function formatTimestamp(ts) {
    var n;
    try {
      n = Number(ts);
    } catch (e) {
      n = 0;
    }
    if (!n) {
      return String(ts);
    }
    var d = new Date(n * 1000);
    if (isNaN(d.getTime())) {
      return String(ts);
    }
    return d.toUTCString();
  }

  function renderShows(shows) {
    var tbody = document.getElementById('show-list');
    if (!tbody) {
      return;
    }
    tbody.innerHTML = '';
    for (var i = 0; i < shows.length; i++) {
      var show = shows[i];
      var tr = document.createElement('tr');
      tr.setAttribute('data-show-index', String(show.index));

      var tdIndex = document.createElement('td');
      tdIndex.textContent = String(show.index);
      tr.appendChild(tdIndex);

      var tdCode = document.createElement('td');
      tdCode.className = 'mono-cell';
      tdCode.textContent = show.showCode;
      tr.appendChild(tdCode);

      var tdAudience = document.createElement('td');
      tdAudience.textContent = String(show.audienceCount);
      tr.appendChild(tdAudience);

      var tdDuration = document.createElement('td');
      tdDuration.textContent = String(show.durationMin);
      tr.appendChild(tdDuration);

      var tdPresenter = document.createElement('td');
      tdPresenter.className = 'mono-cell';
      tdPresenter.textContent = show.presenter;
      tr.appendChild(tdPresenter);

      var tdStarted = document.createElement('td');
      tdStarted.textContent = formatTimestamp(show.startedAt);
      tr.appendChild(tdStarted);

      tbody.appendChild(tr);
    }
  }

  function populateFilter(shows) {
    var sel = document.getElementById('show-filter');
    if (!sel) {
      return;
    }
    sel.innerHTML = '';
    var allOpt = document.createElement('option');
    allOpt.value = 'all';
    allOpt.textContent = 'All shows';
    sel.appendChild(allOpt);
    for (var i = 0; i < shows.length; i++) {
      var show = shows[i];
      var opt = document.createElement('option');
      opt.value = String(show.index);
      opt.textContent = '#' + show.index + ' ' + show.showCode;
      sel.appendChild(opt);
    }
    sel.disabled = false;
  }

  function resetFilter() {
    var sel = document.getElementById('show-filter');
    if (!sel) {
      return;
    }
    sel.innerHTML = '';
    var allOpt = document.createElement('option');
    allOpt.value = 'all';
    allOpt.textContent = 'All shows';
    sel.appendChild(allOpt);
  }

  function applyFilter() {
    var sel = document.getElementById('show-filter');
    var tbody = document.getElementById('show-list');
    if (!sel || !tbody) {
      return;
    }
    var val = sel.value;
    var rows = tbody.querySelectorAll('tr');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      if (val === 'all') {
        row.hidden = false;
      } else {
        row.hidden = row.getAttribute('data-show-index') !== val;
      }
    }
  }

  async function connectWallet() {
    var accountEl = document.getElementById('wallet-account');
    try {
      if (!window.ethereum || typeof window.ethereum.request !== 'function') {
        if (accountEl) {
          accountEl.textContent = 'No Ethereum wallet found';
        }
        setStatus('No Ethereum wallet detected in this browser.');
        return;
      }
      var accounts = await window.ethereum.request({ method: 'eth_requestAccounts', params: [] });
      var account = accounts && accounts.length > 0 ? String(accounts[0]) : '';
      if (accountEl) {
        accountEl.textContent = account || 'No account returned';
      }
      if (account) {
        setStatus('Wallet connected.');
      }
    } catch (err) {
      if (accountEl) {
        accountEl.textContent = 'Connection failed';
      }
      setStatus('Wallet connection was not completed.');
    }
  }

  async function loadShows() {
    hideError();
    setStatus('Loading show records…');

    var emptyState = document.getElementById('empty-state');
    if (emptyState) {
      emptyState.hidden = true;
    }
    var list = document.getElementById('show-list');
    if (list) {
      list.innerHTML = '';
    }
    resetFilter();

    try {
      var directorHex = await ethCall(SEL_DIRECTOR);
      var countHex = await ethCall(SEL_SHOW_COUNT);

      var director = decodeAddress(lastWord(directorHex));
      var count = decodeUint256(lastWord(countHex));

      var directorEl = document.getElementById('director-address');
      if (directorEl) {
        directorEl.textContent = director;
      }
      var countEl = document.getElementById('show-count');
      if (countEl) {
        countEl.textContent = count.toString();
      }

      var shows = [];
      var total = Number(count);
      for (var i = 0; i < total; i++) {
        var idx = i;
        var data = encodeUint256(BigInt(idx));
        var showHex = await ethCall(SEL_GET_SHOW + data);
        var decoded = decodeShow(showHex);
        decoded.index = idx;
        shows.push(decoded);
      }

      renderShows(shows);
      populateFilter(shows);

      if (shows.length === 0) {
        if (emptyState) {
          emptyState.hidden = false;
        }
        setStatus('0 shows recorded');
      } else {
        if (emptyState) {
          emptyState.hidden = true;
        }
        setStatus(shows.length.toString() + ' shows recorded');
      }
    } catch (err) {
      if (emptyState) {
        emptyState.hidden = true;
      }
      var directorEl2 = document.getElementById('director-address');
      if (directorEl2 && directorEl2.textContent === 'Loading…') {
        directorEl2.textContent = 'Unavailable';
      }
      var countEl2 = document.getElementById('show-count');
      if (countEl2 && countEl2.textContent === 'Loading…') {
        countEl2.textContent = 'Unavailable';
      }
      showError('The public Sepolia RPC endpoint could not be reached or returned an error. Check your connection and try again.');
      setStatus('Could not load show records. Retry.');
    }
  }

  function refresh() {
    return loadShows();
  }

  function bindUi() {
    var connectBtn = document.getElementById('connect-wallet-btn');
    if (connectBtn) {
      connectBtn.addEventListener('click', function () {
        connectWallet();
      });
    }
    var retryBtn = document.getElementById('retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        refresh();
      });
    }
    var filter = document.getElementById('show-filter');
    if (filter) {
      filter.addEventListener('change', function () {
        applyFilter();
      });
    }
  }

  function init() {
    var addr = document.getElementById('contract-address');
    if (addr) {
      addr.textContent = CONTRACT_ADDRESS;
    }
    bindUi();
    loadShows();
  }

  document.addEventListener('DOMContentLoaded', init);

  var api = {
    init: init,
    connectWallet: connectWallet,
    loadShows: loadShows,
    refresh: refresh
  };

  window.DomeShowLedgerApp = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
