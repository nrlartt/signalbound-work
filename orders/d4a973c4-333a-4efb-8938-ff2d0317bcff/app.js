(function () {
  'use strict';

  var RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  var CONTRACT_ADDRESS = '0x03D9Fb60425be642af2F6234e74D044543415aC8';
  var CHAIN_ID = 11155111;
  var SEL = {
    chiefSurveyor: '0x90edd4ac',
    reportCount: '0x185c6f84',
    reportAt: '0x299c0d0d',
    latestReport: '0x9fa02136'
  };

  var state = {
    account: null,
    chief: null,
    count: null,
    reports: [],
    loading: false,
    error: null,
    didInit: false,
    lookupPending: false
  };

  function $(id) {
    return document.getElementById(id);
  }

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }

  function show(id, on) {
    var el = $(id);
    if (el) el.hidden = !on;
  }

  function setStatus(msg) {
    var el = $('status');
    if (el) el.textContent = msg;
  }

  function clearError() {
    show('error-box', false);
    var msg = $('error-message');
    if (msg) msg.textContent = '';
  }

  function showError(message) {
    setText('error-message', message || 'A network error occurred while reading contract data.');
    show('error-box', true);
    setStatus('Read failed. Check the connection and try again.');
  }

  // ABI helpers (runtime-built, no 0x-prefixed 64-hex-digit literals)
  function word(v) {
    return BigInt(v).toString(16).padStart(64, '0');
  }

  function u256(n) {
    return word(BigInt(n));
  }

  function addrWord(addr) {
    var clean = String(addr).toLowerCase().replace(/^0x/, '');
    return clean.padStart(64, '0');
  }

  function bytes8Word(ascii) {
    var bytes = [];
    for (var i = 0; i < 8; i++) {
      var code = i < ascii.length ? ascii.charCodeAt(i) & 255 : 0;
      var h = code.toString(16);
      bytes.push(h.length === 1 ? '0' + h : h);
    }
    var hex = bytes.join('');
    return hex.padEnd(64, '0');
  }

  function strip0x(h) {
    if (!h) return '';
    return h.indexOf('0x') === 0 ? h.slice(2) : h;
  }

  function wordAt(hex, index) {
    var h = strip0x(hex);
    var start = index * 64;
    return h.slice(start, start + 64);
  }

  function decodeUint(hexWord) {
    var h = strip0x(hexWord);
    if (!h) return BigInt(0);
    return BigInt('0x' + h);
  }

  function decodeAddress(hexWord) {
    var h = strip0x(hexWord).padStart(64, '0');
    return '0x' + h.slice(24).toLowerCase();
  }

  function decodeBytes8(hexWord) {
    var h = strip0x(hexWord).padStart(64, '0');
    var bytesHex = h.slice(0, 16);
    var bytes = [];
    for (var i = 0; i < 16; i += 2) {
      var b = parseInt(bytesHex.slice(i, i + 2), 16);
      if (b === 0) break;
      bytes.push(b);
    }
    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  function decodeReport(resultHex) {
    var h = strip0x(resultHex);
    var offsetWord = h.slice(0, 64);
    var offsetBytes = Number(BigInt('0x' + offsetWord));
    var off = offsetBytes * 2;
    function w(i) {
      return h.slice(off + i * 64, off + (i + 1) * 64);
    }
    return {
      code: decodeBytes8(w(0)),
      shaftNumber: decodeUint(w(1)),
      depth: decodeUint(w(2)),
      flow: decodeUint(w(3)),
      grade: Number(decodeUint(w(4))),
      reporter: decodeAddress(w(5)),
      timestamp: decodeUint(w(6))
    };
  }

  function ethCall(selector, argsHex) {
    var data = selector + (argsHex || '');
    var body = {
      jsonrpc: '2.0',
      id: 1,
      method: 'eth_call',
      params: [{ to: CONTRACT_ADDRESS, data: data }, 'latest']
    };
    return fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (!res.ok) throw new Error('RPC HTTP ' + res.status);
      return res.json();
    }).then(function (json) {
      if (json.error) {
        var msg = (json.error && json.error.message) ? json.error.message : 'RPC error';
        throw new Error(msg);
      }
      if (!json.result || json.result === '0x') {
        throw new Error('Empty RPC result');
      }
      return json.result;
    });
  }

  function fmtTime(ts) {
    var n = Number(ts);
    if (!n) return '—';
    var d = new Date(n * 1000);
    if (isNaN(d.getTime())) return String(ts);
    return d.toUTCString().replace('GMT', 'UTC');
  }

  function gradeLabel(g) {
    var names = { 1: 'Sound', 2: 'Fair', 3: 'Poor', 4: 'Collapsed' };
    return names[g] ? (String(g) + ' — ' + names[g]) : String(g);
  }

  function renderList() {
    var tbody = $('report-list');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!state.reports || state.reports.length === 0) {
      var trEmpty = document.createElement('tr');
      trEmpty.className = 'placeholder-row';
      var tdEmpty = document.createElement('td');
      tdEmpty.colSpan = 8;
      tdEmpty.className = 'placeholder-cell';
      tdEmpty.textContent = 'No reports on record.';
      trEmpty.appendChild(tdEmpty);
      tbody.appendChild(trEmpty);
      return;
    }
    state.reports.forEach(function (r, idx) {
      var tr = document.createElement('tr');
      var values = [
        String(idx + 1),
        r.code || '—',
        String(r.shaftNumber),
        String(r.depth),
        String(r.flow),
        gradeLabel(r.grade),
        r.reporter,
        fmtTime(r.timestamp)
      ];
      values.forEach(function (val, ci) {
        var td = document.createElement('td');
        if (ci === 0) td.className = 'col-num';
        if (ci === 5) {
          var span = document.createElement('span');
          span.className = 'grade-pill grade-pill-' + String(r.grade);
          span.textContent = val;
          td.appendChild(span);
        } else {
          if (ci === 6) td.className = 'mono';
          td.textContent = val;
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  function svgEl(name, attrs) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', name);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        n.setAttribute(k, attrs[k]);
      });
    }
    return n;
  }

  function svgText(x, y, text, attrs) {
    var n = svgEl('text', Object.assign({ x: String(x), y: String(y) }, attrs || {}));
    n.textContent = text;
    return n;
  }

  function renderDiagram() {
    var svg = $('diagram');
    if (!svg) return;
    var W = 800;
    var H = 360;
    var groundY = 60;
    var leftPad = 70;
    var rightPad = 40;
    var usableW = W - leftPad - rightPad;
    var maxDraw = H - groundY - 50;

    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var title = svgEl('title', { id: 'diagram-desc-title' });
    title.textContent = 'Side-view diagram of reported qanat shafts';
    svg.appendChild(title);
    var desc = svgEl('desc', { id: 'diagram-desc' });
    desc.textContent = 'Each shaft is drawn to its reported depth and coloured by condition grade.';
    svg.appendChild(desc);

    svg.appendChild(svgEl('rect', { x: '0', y: '0', width: String(W), height: String(H), fill: 'transparent' }));
    svg.appendChild(svgEl('line', { x1: '40', y1: String(groundY), x2: '760', y2: String(groundY), stroke: '#7a7a6a', 'stroke-width': '2', 'stroke-dasharray': '6 4' }));
    svg.appendChild(svgText(44, 48, 'Ground level', { fill: '#6a6a5e', 'font-size': '13', 'font-family': 'Segoe UI, Arial, sans-serif' }));

    if (!state.reports || state.reports.length === 0) {
      svg.appendChild(svgText(W / 2, 200, 'No inspection data to display.', { 'text-anchor': 'middle', fill: '#7a827f', 'font-size': '18', 'font-family': 'Segoe UI, Arial, sans-serif' }));
      return;
    }

    var maxDepth = 0;
    state.reports.forEach(function (r) {
      var d = Number(r.depth);
      if (d > maxDepth) maxDepth = d;
    });
    if (maxDepth <= 0) maxDepth = 1;
    var scale = maxDraw / maxDepth;

    var marks = [0, Math.round(maxDepth / 2), maxDepth];
    var seen = {};
    marks.forEach(function (m) {
      if (seen[m]) return;
      seen[m] = true;
      var y = groundY + m * scale;
      if (y > H - 8) return;
      svg.appendChild(svgEl('line', { x1: '60', y1: String(y), x2: '760', y2: String(y), stroke: '#d8d2c4', 'stroke-width': '1', 'stroke-dasharray': '3 4' }));
      svg.appendChild(svgText(42, y - 3, String(m) + ' m', { fill: '#7a7a6e', 'font-size': '11', 'font-family': 'Segoe UI, Arial, sans-serif', 'text-anchor': 'end' }));
    });

    var n = state.reports.length;
    var slot = usableW / n;
    var barW = Math.max(18, Math.min(70, slot * 0.45));
    var gradeColors = { 1: '#3f8a5a', 2: '#d39a2a', 3: '#d96a2b', 4: '#c23b3b' };
    var gradeStroke = { 1: '#2f6d46', 2: '#b07f1f', 3: '#b8561f', 4: '#9e2f2f' };

    state.reports.forEach(function (r, i) {
      var d = Number(r.depth);
      var barH = Math.max(2, d * scale);
      var x = leftPad + i * slot + (slot - barW) / 2;
      var y = groundY;
      var color = gradeColors[r.grade] || '#888888';
      var stroke = gradeStroke[r.grade] || '#666666';

      svg.appendChild(svgEl('line', { x1: String(x + barW / 2), y1: String(groundY), x2: String(x + barW / 2), y2: String(groundY + barH), stroke: '#8a8a7a', 'stroke-width': '2' }));

      var rect = svgEl('rect', { x: String(x), y: String(y), width: String(barW), height: String(barH), fill: color, stroke: stroke, 'stroke-width': '1.5', rx: '2' });
      var t = svgEl('title', {});
      t.textContent = (r.code || '') + ' shaft ' + String(r.shaftNumber) + ': depth ' + String(r.depth) + 'm, flow ' + String(r.flow) + ' L/s, grade ' + String(r.grade);
      rect.appendChild(t);
      svg.appendChild(rect);

      svg.appendChild(svgEl('rect', { x: String(x - 4), y: String(groundY - 5), width: String(barW + 8), height: '6', fill: '#7a7a6a', rx: '1' }));

      var labelY = groundY + barH + 16;
      var maxLabelY = H - 18;
      var ly = labelY > maxLabelY ? maxLabelY : labelY;
      var label = (r.code || '?') + ' #' + String(r.shaftNumber);
      svg.appendChild(svgText(x + barW / 2, ly, label, { 'text-anchor': 'middle', fill: '#3a4747', 'font-size': '11', 'font-family': 'Segoe UI, Arial, sans-serif' }));
      var ly2 = ly + 14;
      if (ly2 > H - 2) ly2 = H - 2;
      svg.appendChild(svgText(x + barW / 2, ly2, String(r.depth) + 'm g' + String(r.grade), { 'text-anchor': 'middle', fill: '#6a7575', 'font-size': '10', 'font-family': 'Segoe UI, Arial, sans-serif' }));
    });
  }

  function renderLookupDefaults() {
    var codeInput = $('lookup-code');
    var shaftInput = $('lookup-shaft');
    if (state.reports && state.reports.length > 0) {
      if (codeInput && !codeInput.value) codeInput.value = state.reports[0].code;
      if (shaftInput && !shaftInput.value) shaftInput.value = String(state.reports[0].shaftNumber);
    }
  }

  function render() {
    setText('contract-address', CONTRACT_ADDRESS);
    setText('chief-surveyor', state.chief ? state.chief : '—');
    setText('report-count', state.count === null || state.count === undefined ? '—' : String(state.count));
    renderList();
    renderDiagram();
    renderLookupDefaults();
  }

  function refresh() {
    if (state.loading) return Promise.resolve();
    state.loading = true;
    clearError();
    show('empty-state', false);
    setStatus('Loading archive data from Sepolia…');
    setText('report-count', '—');
    setText('chief-surveyor', '—');

    var tbody = $('report-list');
    if (tbody) {
      tbody.innerHTML = '';
      var tr = document.createElement('tr');
      tr.className = 'placeholder-row';
      var td = document.createElement('td');
      td.colSpan = 8;
      td.className = 'placeholder-cell';
      td.textContent = 'Loading reports…';
      tr.appendChild(td);
      tbody.appendChild(tr);
    }

    var chain = Promise.resolve();
    chain = chain.then(function () {
      return ethCall(SEL.chiefSurveyor, '');
    }).then(function (chiefHex) {
      state.chief = decodeAddress(wordAt(chiefHex, 0));
      return ethCall(SEL.reportCount, '');
    }).then(function (countHex) {
      var count = Number(decodeUint(wordAt(countHex, 0)));
      state.count = count;
      var reports = [];
      var seq = Promise.resolve();
      for (var i = 0; i < count; i++) {
        (function () {
          var index = i;
          seq = seq.then(function () {
            return ethCall(SEL.reportAt, u256(index));
          }).then(function (rHex) {
            reports.push(decodeReport(rHex));
          });
        })();
      }
      return seq.then(function () { return reports; });
    }).then(function (reports) {
      state.reports = reports;
      state.error = null;
      render();
      if (!reports || reports.length === 0) {
        show('empty-state', true);
        setStatus('Archive loaded. 0 reports on record.');
      } else {
        show('empty-state', false);
        var label = reports.length === 1 ? '1 report on record.' : String(reports.length) + ' reports on record.';
        setStatus('Archive loaded. ' + label);
      }
    }).catch(function (err) {
      state.error = err;
      state.reports = [];
      state.count = null;
      state.chief = null;
      render();
      show('empty-state', false);
      var message = (err && err.message) ? err.message : 'unable to read contract data.';
      showError('Network error: ' + message);
    }).then(function () {
      state.loading = false;
    });

    return chain;
  }

  function renderLookupResultMessage(className, message) {
    var resultEl = $('lookup-result');
    if (!resultEl) return;
    resultEl.innerHTML = '';
    var p = document.createElement('p');
    p.className = className;
    p.textContent = message;
    resultEl.appendChild(p);
  }

  function lookupLatest() {
    if (state.lookupPending) return Promise.resolve();
    var codeInput = $('lookup-code');
    var shaftInput = $('lookup-shaft');
    var resultEl = $('lookup-result');
    if (!resultEl) return Promise.resolve();

    var codeRaw = codeInput ? String(codeInput.value || '').trim() : '';
    var shaftRaw = shaftInput ? String(shaftInput.value || '').trim() : '';

    if (!codeRaw) {
      renderLookupResultMessage('result-error', 'Enter a qanat code (up to 8 ASCII characters).');
      if (codeInput) codeInput.focus();
      return Promise.resolve();
    }
    if (codeRaw.length > 8) {
      renderLookupResultMessage('result-error', 'Qanat code must be at most 8 ASCII characters.');
      if (codeInput) codeInput.focus();
      return Promise.resolve();
    }
    if (shaftRaw === '' || !/^[0-9]+$/.test(shaftRaw)) {
      renderLookupResultMessage('result-error', 'Enter a non-negative whole shaft number.');
      if (shaftInput) shaftInput.focus();
      return Promise.resolve();
    }

    state.lookupPending = true;
    resultEl.innerHTML = '';
    var loadingP = document.createElement('p');
    loadingP.className = 'lookup-placeholder';
    loadingP.textContent = 'Looking up latest report…';
    resultEl.appendChild(loadingP);

    var shaftNum;
    try {
      shaftNum = BigInt(shaftRaw);
    } catch (e) {
      state.lookupPending = false;
      renderLookupResultMessage('result-error', 'Enter a valid shaft number.');
      return Promise.resolve();
    }

    return ethCall(SEL.latestReport, bytes8Word(codeRaw) + u256(shaftNum)).then(function (data) {
      var r = decodeReport(data);
      resultEl.innerHTML = '';
      var title = document.createElement('p');
      title.className = 'result-title';
      title.textContent = 'Latest report for ' + r.code + ' shaft ' + String(r.shaftNumber);
      resultEl.appendChild(title);

      var grid = document.createElement('div');
      grid.className = 'result-grid';
      var items = [
        ['Qanat code', r.code],
        ['Shaft number', String(r.shaftNumber)],
        ['Depth (m)', String(r.depth)],
        ['Flow (L/s)', String(r.flow)],
        ['Condition grade', gradeLabel(r.grade)],
        ['Reporter', r.reporter],
        ['Timestamp', fmtTime(r.timestamp)]
      ];
      items.forEach(function (it) {
        var item = document.createElement('div');
        item.className = 'result-item';
        var label = document.createElement('span');
        label.className = 'result-label';
        label.textContent = it[0];
        var value = document.createElement('span');
        value.className = 'result-value' + (it[0] === 'Reporter' ? ' mono' : '');
        value.textContent = it[1];
        item.appendChild(label);
        item.appendChild(value);
        grid.appendChild(item);
      });
      resultEl.appendChild(grid);
    }).catch(function (err) {
      var msg = (err && err.message) ? String(err.message) : '';
      var isNotFound = /revert|NoReport|execution reverted/i.test(msg);
      resultEl.innerHTML = '';
      var p = document.createElement('p');
      p.className = isNotFound ? 'result-not-found' : 'result-error';
      p.textContent = isNotFound
        ? ('No report found for code "' + codeRaw + '" and shaft ' + shaftRaw + '.')
        : ('Lookup failed: ' + msg);
      resultEl.appendChild(p);
    }).then(function () {
      state.lookupPending = false;
    });
  }

  function connectWallet() {
    var btn = $('connect-btn');
    var display = $('account-display');
    if (!window.ethereum || typeof window.ethereum.request !== 'function') {
      if (display) display.textContent = 'No wallet provider found';
      setStatus('No Ethereum wallet detected. Install a wallet to connect, or continue reading the archive.');
      return Promise.resolve();
    }
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Connecting…';
    }
    return window.ethereum.request({ method: 'eth_requestAccounts', params: [] }).then(function (accounts) {
      var account = Array.isArray(accounts) && accounts.length > 0 ? String(accounts[0]) : null;
      state.account = account;
      if (display) display.textContent = account || 'Not connected';
      if (btn) btn.textContent = account ? 'Wallet connected' : 'Connect Wallet';
    }).catch(function () {
      if (display) display.textContent = 'Connection declined';
      if (btn) btn.textContent = 'Connect Wallet';
    }).then(function () {
      if (btn) {
        btn.disabled = false;
        if (state.account) btn.textContent = 'Wallet connected';
      }
    });
  }

  function init() {
    if (state.didInit) return;
    state.didInit = true;

    setText('contract-address', CONTRACT_ADDRESS);

    var connectBtn = $('connect-btn');
    if (connectBtn) {
      connectBtn.addEventListener('click', function (e) {
        e.preventDefault();
        connectWallet();
      });
    }

    var refreshBtn = $('refresh-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', function (e) {
        e.preventDefault();
        refresh();
      });
    }

    var retryBtn = $('retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', function (e) {
        e.preventDefault();
        refresh();
      });
    }

    var lookupBtn = $('lookup-btn');
    if (lookupBtn) {
      lookupBtn.addEventListener('click', function (e) {
        e.preventDefault();
        lookupLatest();
      });
    }

    var lookupForm = $('lookup-form');
    if (lookupForm) {
      lookupForm.addEventListener('submit', function (e) {
        e.preventDefault();
        lookupLatest();
      });
    }

    render();
    refresh();
  }

  var api = {
    init: init,
    connectWallet: connectWallet,
    refresh: refresh,
    lookupLatest: lookupLatest,
    render: render
  };

  window.QanatArchive = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  document.addEventListener('DOMContentLoaded', init);
})();
