(function () {
  'use strict';

  var config = {
    contractAddress: '0x140f111923d17C06F799e1FCBD5Ef11b396CDa04',
    rpcUrl: 'https://ethereum-sepolia-rpc.publicnode.com',
    chainId: 11155111
  };

  var abi = {
    opCount: '0xcb58065f',
    getOp: '0xd71db1a9',
    opsForSluice: '0x6cdb61fc',
    millKeeper: '0x523e88e0',
    MAX_POND_LEVEL_CM: '0xd7364321',
    MAX_TIDE_LEVEL_CM: '0x3c53dc3f',
    MIN_SLUICE_ID: '0x84f2120a',
    MAX_SLUICE_ID: '0xc1bf805e',
    OP_FILLING: '0xf2d203e6',
    OP_HOLDING: '0x82fb06e9',
    OP_MILLING: '0x494ed665'
  };

  var state = {
    loaded: false,
    total: 0,
    keeper: '',
    bySluice: { 1: [], 2: [], 3: [], 4: [] }
  };

  function word(value) {
    var v = BigInt(value);
    if (v < 0n) {
      v = (1n << 256n) + v;
    }
    return v.toString(16).padStart(64, '0');
  }

  function strip0x(hex) {
    if (!hex) return '';
    var s = String(hex);
    return s.indexOf('0x') === 0 ? s.slice(2) : s;
  }

  function wordAt(hex, index) {
    var h = strip0x(hex);
    var start = index * 64;
    return h.slice(start, start + 64);
  }

  function decodeUint(hexWord) {
    var h = strip0x(hexWord);
    if (!h) return 0n;
    return BigInt('0x' + h);
  }

  function decodeUintNumber(hexWord) {
    return Number(decodeUint(hexWord));
  }

  function decodeAddress(hexWord) {
    var h = strip0x(hexWord).padStart(64, '0');
    return '0x' + h.slice(24, 64);
  }

  function decodeSluiceOp(hex, wordOffset) {
    var h = strip0x(hex);
    return {
      sluiceId: decodeUintNumber(wordAt(h, wordOffset + 0)),
      pondLevelCm: decodeUintNumber(wordAt(h, wordOffset + 1)),
      tideLevelCm: decodeUintNumber(wordAt(h, wordOffset + 2)),
      operationCode: decodeUintNumber(wordAt(h, wordOffset + 3)),
      keeper: decodeAddress(wordAt(h, wordOffset + 4)),
      operatedAt: decodeUintNumber(wordAt(h, wordOffset + 5))
    };
  }

  function decodeSluiceOpArray(hex) {
    var h = strip0x(hex);
    if (!h) return [];
    var offsetBytes = Number(decodeUint(wordAt(h, 0)));
    var offsetWord = Math.floor(offsetBytes / 32);
    var len = decodeUintNumber(wordAt(h, offsetWord));
    var items = [];
    for (var i = 0; i < len; i++) {
      var itemWordOffset = offsetWord + 1 + (i * 6);
      items.push(decodeSluiceOp(h, itemWordOffset));
    }
    return items;
  }

  var decode = {
    word: word,
    strip0x: strip0x,
    wordAt: wordAt,
    decodeUint: decodeUint,
    decodeUintNumber: decodeUintNumber,
    decodeAddress: decodeAddress,
    decodeSluiceOp: decodeSluiceOp,
    decodeSluiceOpArray: decodeSluiceOpArray
  };

  async function ethCall(dataHex) {
    var res = await fetch(config.rpcUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_call',
        params: [{ to: config.contractAddress, data: dataHex }, 'latest']
      })
    });
    if (!res.ok) {
      throw new Error('RPC HTTP ' + res.status);
    }
    var body = await res.json();
    if (body && body.error) {
      var errMsg = body.error.message || 'RPC error';
      throw new Error(errMsg);
    }
    if (!body || typeof body.result !== 'string') {
      throw new Error('Missing RPC result');
    }
    return body.result;
  }

  function call(selector, encodedArgsHex) {
    return ethCall(selector + (encodedArgsHex || ''));
  }

  var rpc = {
    ethCall: ethCall,
    call: call
  };

  function setStatus(message, kind) {
    var el = document.getElementById('status');
    if (!el) return;
    el.textContent = message;
    el.className = 'status-message' + (kind ? ' is-' + kind : '');
  }

  function opLabel(code) {
    if (code === 1) return 'Filling';
    if (code === 2) return 'Holding';
    if (code === 3) return 'Milling';
    return 'Unknown (' + code + ')';
  }

  function formatTime(ts) {
    if (!ts) return '—';
    var d = new Date(ts * 1000);
    if (isNaN(d.getTime())) return String(ts);
    var iso = d.toISOString();
    return iso.replace('T', ' ').replace('.000Z', ' UTC');
  }

  function makeCell(className, text, col) {
    var span = document.createElement('span');
    span.className = className;
    span.setAttribute('data-col', col);
    span.textContent = text;
    return span;
  }

  function makeOpCell(code) {
    var span = document.createElement('span');
    span.className = 'col-op';
    span.setAttribute('data-col', 'operation');
    var badge = document.createElement('span');
    badge.className = 'op-badge op-code-' + code;
    badge.textContent = code + ' ' + opLabel(code);
    span.appendChild(badge);
    return span;
  }

  function getSelectedSluice() {
    var sel = document.getElementById('sluice-filter');
    return sel ? sel.value : 'all';
  }

  function getFilteredOps() {
    var sel = getSelectedSluice();
    if (sel === 'all') {
      var all = [];
      for (var s = 1; s <= 4; s++) {
        var list = state.bySluice[s] || [];
        for (var i = 0; i < list.length; i++) {
          all.push(list[i]);
        }
      }
      all.sort(function (a, b) {
        if (a.operatedAt !== b.operatedAt) return a.operatedAt - b.operatedAt;
        return a.sluiceId - b.sluiceId;
      });
      return all;
    }
    var id = Number(sel);
    var chosen = state.bySluice[id] || [];
    return chosen.slice();
  }

  function renderOps() {
    var listEl = document.getElementById('ops-list');
    var emptyEl = document.getElementById('ops-empty');
    if (!listEl) return;
    listEl.innerHTML = '';
    var ops = state.loaded ? getFilteredOps() : [];
    if (!state.loaded || ops.length === 0) {
      if (emptyEl) emptyEl.hidden = false;
      return;
    }
    if (emptyEl) emptyEl.hidden = true;
    for (var i = 0; i < ops.length; i++) {
      var op = ops[i];
      var row = document.createElement('div');
      row.className = 'op-item';
      row.setAttribute('data-sluice', String(op.sluiceId));
      row.setAttribute('data-op-code', String(op.operationCode));
      row.setAttribute('data-pond-cm', String(op.pondLevelCm));
      row.setAttribute('data-tide-cm', String(op.tideLevelCm));
      row.setAttribute('data-keeper', op.keeper);
      row.setAttribute('data-operated-at', String(op.operatedAt));
      row.appendChild(makeCell('col-idx op-idx', String(i + 1), 'idx'));
      row.appendChild(makeCell('col-sluice op-sluice', 'Sluice ' + op.sluiceId, 'sluice'));
      row.appendChild(makeOpCell(op.operationCode));
      row.appendChild(makeCell('col-pond', op.pondLevelCm + ' cm', 'pond'));
      row.appendChild(makeCell('col-tide', op.tideLevelCm + ' cm', 'tide'));
      row.appendChild(makeCell('col-keeper op-keeper', op.keeper, 'keeper'));
      row.appendChild(makeCell('col-time op-time', formatTime(op.operatedAt), 'time'));
      listEl.appendChild(row);
    }
  }

  function render() {
    var addrEl = document.getElementById('contract-address');
    if (addrEl) addrEl.textContent = config.contractAddress;

    var countEl = document.getElementById('op-count');
    if (countEl) countEl.textContent = state.loaded ? String(state.total) : '\u2014';

    var keeperEl = document.getElementById('mill-keeper');
    if (keeperEl) keeperEl.textContent = state.loaded ? state.keeper : '\u2014';

    for (var s = 1; s <= 4; s++) {
      var el = document.getElementById('sluice-count-' + s);
      if (el) {
        var list = state.bySluice[s] || [];
        el.textContent = state.loaded ? String(list.length) : '\u2014';
      }
    }

    renderOps();
  }

  function showError(err) {
    var detail = err && err.message ? String(err.message) : 'Unknown error';
    var message = 'Could not read on-chain data. ';
    if (detail.indexOf('Failed to fetch') !== -1 || detail.indexOf('NetworkError') !== -1 || detail.indexOf('Load failed') !== -1) {
      message += 'The public Sepolia RPC endpoint is unavailable. Check your connection and try again.';
    } else {
      message += detail + '.';
    }
    setStatus(message, 'error');
    if (!state.loaded) {
      var countEl = document.getElementById('op-count');
      if (countEl) countEl.textContent = '\u2014';
      var keeperEl = document.getElementById('mill-keeper');
      if (keeperEl) keeperEl.textContent = '\u2014';
      for (var s = 1; s <= 4; s++) {
        var el = document.getElementById('sluice-count-' + s);
        if (el) el.textContent = '\u2014';
      }
      renderOps();
    }
  }

  async function load() {
    setStatus('Loading on-chain data...', 'loading');
    try {
      var results = await Promise.all([
        rpc.call(abi.opCount),
        rpc.call(abi.millKeeper),
        rpc.call(abi.opsForSluice, word(1)),
        rpc.call(abi.opsForSluice, word(2)),
        rpc.call(abi.opsForSluice, word(3)),
        rpc.call(abi.opsForSluice, word(4))
      ]);

      var total = decode.decodeUintNumber(decode.wordAt(results[0], 0));
      var keeper = decode.decodeAddress(decode.wordAt(results[1], 0));
      var bySluice = {
        1: decode.decodeSluiceOpArray(results[2]),
        2: decode.decodeSluiceOpArray(results[3]),
        3: decode.decodeSluiceOpArray(results[4]),
        4: decode.decodeSluiceOpArray(results[5])
      };

      state.total = total;
      state.keeper = keeper;
      state.bySluice = bySluice;
      state.loaded = true;

      render();

      if (total === 0) {
        setStatus('No operations recorded yet.', 'ready');
      } else {
        var label = total === 1 ? 'operation' : 'operations';
        setStatus('Loaded ' + total + ' ' + label + ' from the on-chain log.', 'ready');
      }
    } catch (err) {
      showError(err);
    }
  }

  async function connectWallet() {
    var statusEl = document.getElementById('wallet-status');
    if (!window.ethereum || typeof window.ethereum.request !== 'function') {
      if (statusEl) statusEl.textContent = 'No wallet provider found. Install a browser wallet to connect.';
      return;
    }
    try {
      var accounts = await window.ethereum.request({ method: 'eth_requestAccounts', params: [] });
      var account = Array.isArray(accounts) && accounts.length > 0 ? accounts[0] : '';
      if (statusEl) {
        statusEl.textContent = account ? 'Connected: ' + account : 'No account returned.';
      }
    } catch (err) {
      if (statusEl) {
        var msg = err && err.message ? String(err.message) : 'Wallet connection failed.';
        statusEl.textContent = 'Connection failed: ' + msg;
      }
    }
  }

  function bind() {
    var connectBtn = document.getElementById('connect-wallet');
    if (connectBtn) {
      connectBtn.addEventListener('click', function () {
        connectWallet();
      });
    }

    var refreshBtn = document.getElementById('refresh-data');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', function () {
        load();
      });
    }

    var filter = document.getElementById('sluice-filter');
    if (filter) {
      filter.addEventListener('change', function () {
        renderOps();
      });
    }
  }

  function init() {
    var addrEl = document.getElementById('contract-address');
    if (addrEl) addrEl.textContent = config.contractAddress;
    bind();
    load();
  }

  document.addEventListener('DOMContentLoaded', init);

  var api = {
    config: config,
    abi: abi,
    rpc: rpc,
    decode: decode,
    render: render,
    load: load,
    refresh: load,
    connectWallet: connectWallet
  };

  window.TideMillApp = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
