(function () {
  'use strict';

  var L = window.MeridianLogic;
  var FAVORITES_KEY = 'meridian_favorites';
  var SCENARIOS_KEY = 'meridian_scenarios';

  function $(id) { return document.getElementById(id); }

  function readFavorites() {
    try {
      var raw = localStorage.getItem(FAVORITES_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writeFavorites(list) {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.isArray(list) ? list : []));
  }

  function readScenarios() {
    try {
      var raw = localStorage.getItem(SCENARIOS_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writeScenarios(list) {
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify(Array.isArray(list) ? list : []));
  }

  // ---------------- Explorer ----------------
  function initExplorer() {
    var listEl = $('list');
    var statusEl = $('status');
    var errorEl = $('error');
    var skeletonEl = $('skeleton');
    var offlineEl = $('offline');
    var searchEl = $('search');
    var categoryEl = $('category');
    var chainEl = $('chain');
    var sortEl = $('sort');
    var retryEl = $('retry');
    if (!listEl || !searchEl) { return; }

    var allProtocols = [];

    function setStatus(msg) { statusEl.textContent = msg; }
    function showError(msg) {
      errorEl.textContent = msg;
      errorEl.classList.remove('hidden');
    }
    function clearError() {
      errorEl.textContent = '';
      errorEl.classList.add('hidden');
    }
    function showSkeleton(show) {
      if (show) { skeletonEl.classList.remove('hidden'); }
      else { skeletonEl.classList.add('hidden'); }
    }
    function updateOffline() {
      var offline = typeof navigator !== 'undefined' && navigator.onLine === false;
      if (offline) { offlineEl.classList.remove('hidden'); }
      else { offlineEl.classList.add('hidden'); }
    }

    function normalizeCategory(cat) {
      if (!cat) { return ''; }
      var c = String(cat).toLowerCase();
      if (c === 'liquid staking') { return 'Liquid Staking'; }
      if (c === 'lending') { return 'Lending'; }
      if (c === 'dexes' || c === 'dex') { return 'DEX'; }
      if (c === 'restaking') { return 'Restaking'; }
      return cat;
    }

    function matchesCategory(p, selected) {
      if (selected === 'all') { return true; }
      return normalizeCategory(p.category) === selected;
    }

    function matchesChain(p, selected) {
      if (selected === 'all') { return true; }
      var chains = Array.isArray(p.chains) ? p.chains : [];
      for (var i = 0; i < chains.length; i++) {
        if (String(chains[i]).toLowerCase() === selected.toLowerCase()) { return true; }
      }
      return false;
    }

    function getTvl(p) {
      var v = p && typeof p.tvl === 'number' ? p.tvl : 0;
      return Number.isFinite(v) ? v : 0;
    }

    function getChange(p) {
      var v = p && typeof p.change_1d === 'number' ? p.change_1d : null;
      if (v === null && p && typeof p.change_7d === 'number') { v = p.change_7d; }
      return typeof v === 'number' && Number.isFinite(v) ? v : -999999;
    }

    function formatTvl(n) {
      var v = Number(n) || 0;
      if (v >= 1e9) { return '$' + (v / 1e9).toFixed(2) + 'B'; }
      if (v >= 1e6) { return '$' + (v / 1e6).toFixed(2) + 'M'; }
      if (v >= 1e3) { return '$' + (v / 1e3).toFixed(2) + 'K'; }
      return '$' + v.toFixed(0);
    }

    function formatChange(n) {
      if (typeof n !== 'number' || !Number.isFinite(n) || n === -999999) { return 'N/A'; }
      var sign = n > 0 ? '+' : '';
      return sign + n.toFixed(2) + '%';
    }

    function render() {
      var favs = readFavorites();
      var q = (searchEl.value || '').trim().toLowerCase();
      var cat = categoryEl.value;
      var chain = chainEl.value;
      var sort = sortEl.value;

      var filtered = [];
      for (var i = 0; i < allProtocols.length; i++) {
        var p = allProtocols[i];
        if (!p || !p.name) { continue; }
        if (q && String(p.name).toLowerCase().indexOf(q) === -1) { continue; }
        if (!matchesCategory(p, cat)) { continue; }
        if (!matchesChain(p, chain)) { continue; }
        filtered.push(p);
      }

      filtered.sort(function (a, b) {
        if (sort === 'name') {
          return String(a.name).localeCompare(String(b.name));
        }
        if (sort === 'change') {
          return getChange(b) - getChange(a);
        }
        return getTvl(b) - getTvl(a);
      });

      var limit = Math.min(filtered.length, 50);
      listEl.innerHTML = '';
      for (var j = 0; j < limit; j++) {
        var proto = filtered[j];
        var id = String(proto.slug || proto.name);
        var li = document.createElement('li');

        var left = document.createElement('div');
        var nameEl = document.createElement('strong');
        nameEl.textContent = proto.name;
        var meta = document.createElement('div');
        meta.className = 'meta';
        var catLabel = normalizeCategory(proto.category) || 'Other';
        var changeVal = (typeof proto.change_1d === 'number' && Number.isFinite(proto.change_1d)) ? proto.change_1d : null;
        meta.textContent = catLabel + ' · TVL ' + formatTvl(getTvl(proto)) + ' · 24h ' + formatChange(changeVal);
        left.appendChild(nameEl);
        left.appendChild(meta);

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fav';
        var isFav = favs.indexOf(id) !== -1;
        btn.setAttribute('aria-pressed', isFav ? 'true' : 'false');
        btn.setAttribute('aria-label', (isFav ? 'Remove ' : 'Add ') + proto.name + ' to favorites');
        btn.textContent = isFav ? '★' : '☆';
        btn.setAttribute('data-id', id);
        btn.addEventListener('click', function (e) {
          var target = e.currentTarget;
          var favId = target.getAttribute('data-id');
          var current = readFavorites();
          var idx = current.indexOf(favId);
          if (idx >= 0) { current.splice(idx, 1); } else { current.push(favId); }
          writeFavorites(current);
          render();
        });

        li.appendChild(left);
        li.appendChild(btn);
        listEl.appendChild(li);
      }

      if (limit === 0) {
        var empty = document.createElement('li');
        empty.textContent = allProtocols.length === 0 ? 'No protocol data loaded yet.' : 'No protocols match your filters.';
        listEl.appendChild(empty);
      }
      setStatus('Showing ' + limit + ' of ' + filtered.length + ' protocols. Favorites saved locally.');
    }

    async function load() {
      updateOffline();
      clearError();
      showSkeleton(true);
      setStatus('Loading live protocol data from DeFiLlama...');
      try {
        var res = await fetch('https://api.llama.fi/protocols');
        if (!res || !res.ok) {
          throw new Error('Data request failed.');
        }
        var data = await res.json();
        allProtocols = Array.isArray(data) ? data : [];
        showSkeleton(false);
        clearError();
        render();
      } catch (err) {
        showSkeleton(false);
        allProtocols = [];
        render();
        showError('Could not load live protocol data. Check your connection and try again.');
        setStatus('Data unavailable.');
      }
    }

    searchEl.addEventListener('input', render);
    categoryEl.addEventListener('change', render);
    chainEl.addEventListener('change', render);
    sortEl.addEventListener('change', render);
    retryEl.addEventListener('click', function () { load(); });
    window.addEventListener('online', updateOffline);
    window.addEventListener('offline', updateOffline);

    // Ensure favorites key is readable/writable via direct localStorage calls on this page.
    writeFavorites(readFavorites());
    updateOffline();
    load();
  }

  // ---------------- Calculator ----------------
  function initCalculator() {
    var principalEl = $('principal');
    var apyEl = $('apy');
    var freqEl = $('freq');
    var yearsEl = $('years');
    var resultEl = $('result');
    var chartEl = $('chart');
    var saveBtn = $('save-scenario');
    var scenariosEl = $('scenarios');
    if (!principalEl || !resultEl) { return; }

    function readInputs() {
      return {
        principal: L.toNumber(principalEl.value, 0),
        apy: L.toNumber(apyEl.value, 0),
        freq: L.toNumber(freqEl.value, 1),
        years: L.toNumber(yearsEl.value, 0)
      };
    }

    function renderChart(inputs) {
      var width = 400;
      var height = 200;
      var padding = 28;
      var curve = L.buildCurvePoints(inputs.principal, inputs.apy, inputs.freq, inputs.years, width, height, padding);
      var baseY = (height - padding).toFixed(2);
      var startX = padding.toFixed(2);
      var endX = (width - padding).toFixed(2);
      var areaPoints = startX + ',' + baseY + ' ' + curve.points + ' ' + endX + ',' + baseY;
      chartEl.innerHTML = '';
      var ns = 'http://www.w3.org/2000/svg';

      var bg = document.createElementNS(ns, 'rect');
      bg.setAttribute('x', '0');
      bg.setAttribute('y', '0');
      bg.setAttribute('width', String(width));
      bg.setAttribute('height', String(height));
      bg.setAttribute('fill', '#fbf8f2');
      chartEl.appendChild(bg);

      var axis = document.createElementNS(ns, 'line');
      axis.setAttribute('x1', String(padding));
      axis.setAttribute('y1', String(height - padding));
      axis.setAttribute('x2', String(width - padding));
      axis.setAttribute('y2', String(height - padding));
      axis.setAttribute('stroke', '#8a7f72');
      axis.setAttribute('stroke-width', '1');
      chartEl.appendChild(axis);

      var area = document.createElementNS(ns, 'polygon');
      area.setAttribute('points', areaPoints);
      area.setAttribute('fill', '#dbe7d8');
      area.setAttribute('stroke', 'none');
      chartEl.appendChild(area);

      var line = document.createElementNS(ns, 'polyline');
      line.setAttribute('points', curve.points);
      line.setAttribute('fill', 'none');
      line.setAttribute('stroke', '#2f6b4f');
      line.setAttribute('stroke-width', '2.5');
      chartEl.appendChild(line);

      var label = document.createElementNS(ns, 'text');
      label.setAttribute('x', String(padding));
      label.setAttribute('y', '16');
      label.setAttribute('fill', '#1f1a14');
      label.setAttribute('font-size', '12');
      label.textContent = 'Projected growth';
      chartEl.appendChild(label);
    }

    function renderResult() {
      var inputs = readInputs();
      var out = L.calcYield(inputs.principal, inputs.apy, inputs.freq, inputs.years);
      resultEl.textContent = 'Projected total: $' + L.formatMoney(out.total) + ' (Yield: $' + L.formatMoney(out.yield) + ') over ' + inputs.years + ' year(s) at ' + inputs.apy + '% APY.';
      renderChart(inputs);
    }

    function renderScenarios() {
      var list = readScenarios();
      scenariosEl.innerHTML = '';
      if (list.length === 0) {
        var empty = document.createElement('li');
        empty.textContent = 'No saved scenarios yet.';
        scenariosEl.appendChild(empty);
        return;
      }
      for (var i = 0; i < list.length; i++) {
        var s = list[i];
        var li = document.createElement('li');
        var label = '$' + L.formatMoney(s.principal) + ' at ' + s.apy + '% APY, ' + s.freq + 'x/year, ' + s.years + 'y → $' + L.formatMoney(s.total);
        var text = document.createElement('span');
        text.textContent = label + ' ';
        var loadBtn = document.createElement('button');
        loadBtn.type = 'button';
        loadBtn.textContent = 'Load';
        loadBtn.setAttribute('data-index', String(i));
        loadBtn.addEventListener('click', function (e) {
          var idx = Number(e.currentTarget.getAttribute('data-index'));
          var items = readScenarios();
          var item = items[idx];
          if (!item) { return; }
          principalEl.value = String(item.principal);
          apyEl.value = String(item.apy);
          freqEl.value = String(item.freq);
          yearsEl.value = String(item.years);
          renderResult();
        });
        li.appendChild(text);
        li.appendChild(loadBtn);
        scenariosEl.appendChild(li);
      }
    }

    function saveCurrentScenario() {
      var inputs = readInputs();
      var out = L.calcYield(inputs.principal, inputs.apy, inputs.freq, inputs.years);
      var scenario = {
        principal: inputs.principal,
        apy: inputs.apy,
        freq: inputs.freq,
        years: inputs.years,
        total: out.total,
        savedAt: new Date().toISOString()
      };
      var list = readScenarios();
      list.unshift(scenario);
      writeScenarios(list);
      renderScenarios();
      resultEl.textContent = 'Saved scenario. Projected total: $' + L.formatMoney(out.total) + ' (Yield: $' + L.formatMoney(out.yield) + ').';
      renderChart(inputs);
    }

    principalEl.addEventListener('input', renderResult);
    apyEl.addEventListener('input', renderResult);
    freqEl.addEventListener('change', renderResult);
    yearsEl.addEventListener('input', renderResult);
    saveBtn.addEventListener('click', saveCurrentScenario);

    // Direct localStorage read/write on this page for the required key.
    writeScenarios(readScenarios());
    renderResult();
    renderScenarios();
  }

  // ---------------- Risk Matrix ----------------
  function initRisk() {
    var w1 = $('w1');
    var w2 = $('w2');
    var w3 = $('w3');
    var scoreEl = $('score');
    if (!w1 || !w2 || !w3 || !scoreEl) { return; }

    function render() {
      var a = L.toNumber(w1.value, 0);
      var b = L.toNumber(w2.value, 0);
      var c = L.toNumber(w3.value, 0);
      var score = L.compositeScore(a, b, c);
      var total = a + b + c;
      var maturityShare = total > 0 ? Math.round((a / total) * 100) : 0;
      var oracleShare = total > 0 ? Math.round((b / total) * 100) : 0;
      var exposureShare = total > 0 ? Math.round((c / total) * 100) : 0;
      var band = score >= 70 ? 'Lower risk profile' : (score >= 40 ? 'Moderate risk profile' : 'Higher risk profile');
      scoreEl.textContent = 'Composite score: ' + score.toFixed(1) + ' / 100 (' + band + '). Weights — maturity ' + maturityShare + '%, oracle ' + oracleShare + '%, slashing/peg exposure ' + exposureShare + '%.';
    }

    w1.addEventListener('input', render);
    w2.addEventListener('input', render);
    w3.addEventListener('input', render);
    render();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initExplorer();
    initCalculator();
    initRisk();
  });
})();
