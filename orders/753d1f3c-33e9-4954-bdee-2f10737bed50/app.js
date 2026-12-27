(function () {
  'use strict';

  var STORAGE_KEYS = {
    wheel: 'millrace.wheel',
    gaps: 'millrace.gaps',
    batches: 'millrace.batches'
  };

  var defaultData = {
    wheels: [
      { id: 'w1', name: 'Breast Wheel', type: 'Breast', diameterM: 4.2, buckets: 48 },
      { id: 'w2', name: 'High Overshot Wheel', type: 'Overshot', diameterM: 3.6, buckets: 36 },
      { id: 'w3', name: 'Millrace Undershot', type: 'Undershot', diameterM: 2.8, buckets: 24 }
    ],
    stones: [
      { id: 's1', name: 'French Burr Runner', pair: 'Runner', diameterCm: 122, dress: 'Harrow Pattern' },
      { id: 's2', name: 'French Burr Bed', pair: 'Bed', diameterCm: 122, dress: 'Harrow Pattern' },
      { id: 's3', name: 'Derbyshire Peak Runner', pair: 'Runner', diameterCm: 107, dress: 'Sickle Dress' },
      { id: 's4', name: 'Derbyshire Peak Bed', pair: 'Bed', diameterCm: 107, dress: 'Sickle Dress' }
    ],
    batches: [
      { id: 'b1', stoneId: 's1', grain: 'Wheat', kgIn: 50, kgOut: 38.5, date: '2026-03-02' },
      { id: 'b2', stoneId: 's3', grain: 'Rye', kgIn: 40, kgOut: 29.2, date: '2026-03-05' },
      { id: 'b3', stoneId: 's1', grain: 'Wheat', kgIn: 60, kgOut: 46.8, date: '2026-03-09' },
      { id: 'b4', stoneId: 's3', grain: 'Barley', kgIn: 35, kgOut: 24.5, date: '2026-03-12' },
      { id: 'b5', stoneId: 's1', grain: 'Rye', kgIn: 45, kgOut: 33.3, date: '2026-03-16' },
      { id: 'b6', stoneId: 's3', grain: 'Wheat', kgIn: 55, kgOut: 42.9, date: '2026-03-20' },
      { id: 'b7', stoneId: 's1', grain: 'Barley', kgIn: 30, kgOut: 21.6, date: '2026-03-24' },
      { id: 'b8', stoneId: 's3', grain: 'Rye', kgIn: 48, kgOut: 35.5, date: '2026-03-28' }
    ]
  };

  var source = (typeof window !== 'undefined' && window.MillData && typeof window.MillData === 'object') ? window.MillData : null;
  var data = {
    wheels: Array.isArray(source && source.wheels) ? source.wheels.slice() : defaultData.wheels.slice(),
    stones: Array.isArray(source && source.stones) ? source.stones.slice() : defaultData.stones.slice(),
    batches: Array.isArray(source && source.batches) ? source.batches.slice() : defaultData.batches.slice()
  };

  function hasStorage() {
    try {
      var testKey = '__millrace_test__';
      localStorage.setItem(testKey, '1');
      localStorage.removeItem(testKey);
      return true;
    } catch (e) {
      return false;
    }
  }

  var storage = {
    available: function () {
      return hasStorage();
    },
    load: function (key, fallback) {
      try {
        var raw = localStorage.getItem(key);
        if (raw === null || raw === '') {
          return fallback;
        }
        var parsed = JSON.parse(raw);
        return parsed === null ? fallback : parsed;
      } catch (e) {
        return fallback;
      }
    },
    save: function (key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (e) {
        return false;
      }
    },
    remove: function (key) {
      try {
        localStorage.removeItem(key);
        return true;
      } catch (e) {
        return false;
      }
    }
  };

  function toNumber(value) {
    if (value === null || value === undefined || value === '') {
      return NaN;
    }
    var n = Number(value);
    return isFinite(n) ? n : NaN;
  }

  function round(value, decimals) {
    var factor = Math.pow(10, decimals);
    return Math.round(value * factor) / factor;
  }

  function tipSpeedMps(rpm, diameterM) {
    var r = toNumber(rpm);
    var d = toNumber(diameterM);
    if (!isFinite(r) || !isFinite(d) || d < 0) {
      return 0;
    }
    return (r * Math.PI * d) / 60;
  }

  function yieldPercent(kgOut, kgIn) {
    var out = toNumber(kgOut);
    var inp = toNumber(kgIn);
    if (!isFinite(out) || !isFinite(inp) || inp === 0) {
      return 0;
    }
    return (out / inp) * 100;
  }

  function gapLabel(gapMm) {
    var g = toNumber(gapMm);
    if (g < 0.5) {
      return 'Fine';
    }
    if (g > 2) {
      return 'Coarse';
    }
    return 'Standard';
  }

  function validateRpm(value) {
    var n = toNumber(value);
    if (!isFinite(n) || n < 0 || n > 40) {
      return { ok: false, error: 'Enter 0 to 40 rpm.' };
    }
    return { ok: true, value: n };
  }

  function validateGapMm(value) {
    var n = toNumber(value);
    if (!isFinite(n) || n < 0.1 || n > 5) {
      return { ok: false, error: 'Enter 0.1 to 5 mm.' };
    }
    return { ok: true, value: n };
  }

  function validateKg(value) {
    var n = toNumber(value);
    if (!isFinite(n) || n < 0.1 || n > 500) {
      return { ok: false, error: 'Enter 0.1 to 500 kg.' };
    }
    return { ok: true, value: n };
  }

  var calc = {
    tipSpeedMps: tipSpeedMps,
    yieldPercent: yieldPercent,
    gapLabel: gapLabel,
    validateRpm: validateRpm,
    validateGapMm: validateGapMm,
    validateKg: validateKg
  };

  function byId(doc, id) {
    return doc.getElementById(id);
  }

  function qsa(doc, selector) {
    return Array.prototype.slice.call(doc.querySelectorAll(selector));
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function getWheelById(id) {
    for (var i = 0; i < data.wheels.length; i++) {
      if (data.wheels[i].id === id) {
        return data.wheels[i];
      }
    }
    return null;
  }

  function getStoneById(id) {
    for (var i = 0; i < data.stones.length; i++) {
      if (data.stones[i].id === id) {
        return data.stones[i];
      }
    }
    return null;
  }

  function loadReadings() {
    var list = storage.load(STORAGE_KEYS.wheel, []);
    return Array.isArray(list) ? list : [];
  }

  function saveReadings(list) {
    return storage.save(STORAGE_KEYS.wheel, list);
  }

  function loadGaps() {
    var list = storage.load(STORAGE_KEYS.gaps, []);
    return Array.isArray(list) ? list : [];
  }

  function saveGaps(list) {
    return storage.save(STORAGE_KEYS.gaps, list);
  }

  function loadUserBatches() {
    var list = storage.load(STORAGE_KEYS.batches, []);
    return Array.isArray(list) ? list : [];
  }

  function saveUserBatches(list) {
    return storage.save(STORAGE_KEYS.batches, list);
  }

  function allBatches() {
    return data.batches.concat(loadUserBatches());
  }

  function setStatus(doc, id, message, isError) {
    var el = byId(doc, id);
    if (!el) {
      return;
    }
    el.textContent = message || '';
    el.className = isError ? 'mr-status mr-status-error' : 'mr-status mr-status-ok';
  }

  function clearStatus(doc, id) {
    var el = byId(doc, id);
    if (!el) {
      return;
    }
    el.textContent = '';
    el.className = 'mr-status';
  }

  function showStorageNotice(doc, id) {
    if (!storage.available()) {
      setStatus(doc, id, 'Browser storage is unavailable. Entries will not persist after reload.', true);
    }
  }

  function formatNumber(value, decimals) {
    var n = toNumber(value);
    if (!isFinite(n)) {
      return '0';
    }
    return String(round(n, decimals));
  }

  function formatPercent(value) {
    return formatNumber(value, 1) + '%';
  }

  function renderOverview(doc) {
    var wheelsStat = byId(doc, 'stat-wheels');
    var batchesStat = byId(doc, 'stat-batches');
    var yieldStat = byId(doc, 'stat-yield');
    var readings = loadReadings();
    var batches = allBatches();
    var totalOut = 0;
    var totalIn = 0;
    for (var i = 0; i < batches.length; i++) {
      totalIn += toNumber(batches[i].kgIn);
      totalOut += toNumber(batches[i].kgOut);
    }
    var avgYield = totalIn > 0 ? calc.yieldPercent(totalOut, totalIn) : 0;
    if (wheelsStat) {
      wheelsStat.textContent = String(readings.length);
    }
    if (batchesStat) {
      batchesStat.textContent = String(batches.length);
    }
    if (yieldStat) {
      yieldStat.textContent = formatPercent(avgYield);
    }
  }

  function ensureWheelSelect(doc) {
    var select = byId(doc, 'wheel-select');
    if (!select || select.tagName.toLowerCase() !== 'select') {
      return;
    }
    if (select.options && select.options.length > 0) {
      return;
    }
    var html = '';
    for (var i = 0; i < data.wheels.length; i++) {
      var w = data.wheels[i];
      html += '<option value="' + escapeHtml(w.id) + '">' + escapeHtml(w.name) + '</option>';
    }
    select.innerHTML = html;
  }

  function renderWheelCards(doc, filterType) {
    var container = byId(doc, 'wheel-cards');
    if (!container) {
      return;
    }
    var items = [];
    for (var i = 0; i < data.wheels.length; i++) {
      if (!filterType || filterType === 'All' || data.wheels[i].type === filterType) {
        items.push(data.wheels[i]);
      }
    }
    if (items.length === 0) {
      container.innerHTML = '<p class="mr-empty">No wheels match this filter.</p>';
      return;
    }
    var html = '';
    for (var j = 0; j < items.length; j++) {
      var w = items[j];
      html += '<article class="mr-card mr-wheel-card" data-wheel-id="' + escapeHtml(w.id) + '">';
      html += '<h3 class="mr-card-title">' + escapeHtml(w.name) + '</h3>';
      html += '<p class="mr-card-meta"><span class="mr-badge">' + escapeHtml(w.type) + '</span></p>';
      html += '<dl class="mr-dl">';
      html += '<div><dt>Diameter</dt><dd>' + escapeHtml(formatNumber(w.diameterM, 2)) + ' m</dd></div>';
      html += '<div><dt>Buckets</dt><dd>' + escapeHtml(String(w.buckets)) + '</dd></div>';
      html += '</dl></article>';
    }
    container.innerHTML = html;
  }

  function renderReadings(doc) {
    var listEl = byId(doc, 'wheel-readings');
    if (!listEl) {
      return;
    }
    var readings = loadReadings();
    if (!readings.length) {
      listEl.innerHTML = '<p class="mr-empty">No readings recorded yet. Add the first wheel reading to track tip speed.</p>';
      return;
    }
    var html = '<ul class="mr-reading-list">';
    for (var i = readings.length - 1; i >= 0; i--) {
      var r = readings[i];
      var wheel = getWheelById(r.wheelId);
      var name = wheel ? wheel.name : 'Unknown wheel';
      var diameter = wheel ? wheel.diameterM : 0;
      var speed = calc.tipSpeedMps(r.rpm, diameter);
      html += '<li class="mr-reading-item">';
      html += '<div class="mr-reading-main">';
      html += '<strong class="mr-reading-name">' + escapeHtml(name) + '</strong>';
      html += '<span class="mr-reading-meta">' + escapeHtml(formatNumber(r.rpm, 2)) + ' rpm · Water level: ' + escapeHtml(String(r.waterLevel || 'Not set')) + '</span>';
      html += '</div>';
      html += '<div class="mr-reading-speed"><span class="mr-speed-label">Tip speed</span><span class="mr-speed-value">' + escapeHtml(formatNumber(speed, 2)) + ' m/s</span></div>';
      html += '</li>';
    }
    html += '</ul>';
    listEl.innerHTML = html;
  }

  function renderWheels(doc, filterType) {
    ensureWheelSelect(doc);
    renderWheelCards(doc, filterType || 'All');
    renderReadings(doc);
    showStorageNotice(doc, 'wheel-status');
  }

  function ensureStoneSelect(doc, selectId) {
    var select = byId(doc, selectId);
    if (!select || select.tagName.toLowerCase() !== 'select') {
      return;
    }
    if (select.options && select.options.length > 0) {
      return;
    }
    var html = '';
    for (var i = 0; i < data.stones.length; i++) {
      var s = data.stones[i];
      html += '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + ' (' + escapeHtml(s.pair) + ')</option>';
    }
    select.innerHTML = html;
  }

  function renderStoneCards(doc) {
    var container = byId(doc, 'stone-cards');
    if (!container) {
      return;
    }
    if (!data.stones.length) {
      container.innerHTML = '<p class="mr-empty">No stones available.</p>';
      return;
    }
    var html = '';
    for (var i = 0; i < data.stones.length; i++) {
      var s = data.stones[i];
      html += '<article class="mr-card mr-stone-card">';
      html += '<h3 class="mr-card-title">' + escapeHtml(s.name) + '</h3>';
      html += '<p class="mr-card-meta"><span class="mr-badge">' + escapeHtml(s.pair) + '</span></p>';
      html += '<dl class="mr-dl">';
      html += '<div><dt>Diameter</dt><dd>' + escapeHtml(formatNumber(s.diameterCm, 0)) + ' cm</dd></div>';
      html += '<div><dt>Dress</dt><dd>' + escapeHtml(s.dress) + '</dd></div>';
      html += '</dl></article>';
    }
    container.innerHTML = html;
  }

  function renderGaps(doc) {
    var listEl = byId(doc, 'stone-gaps');
    if (!listEl) {
      return;
    }
    var gaps = loadGaps();
    if (!gaps.length) {
      listEl.innerHTML = '<p class="mr-empty">No gap settings saved yet. Record a stone gap to guide the next grind.</p>';
      return;
    }
    var html = '<ul class="mr-gap-list">';
    for (var i = gaps.length - 1; i >= 0; i--) {
      var g = gaps[i];
      var stone = getStoneById(g.stoneId);
      var stoneName = stone ? stone.name : 'Unknown stone';
      var label = calc.gapLabel(g.gapMm);
      var labelClass = label === 'Fine' ? 'mr-label-fine' : (label === 'Coarse' ? 'mr-label-coarse' : 'mr-label-standard');
      html += '<li class="mr-gap-item" data-gap-id="' + escapeHtml(String(g.id)) + '">';
      html += '<div class="mr-gap-main">';
      html += '<strong class="mr-gap-name">' + escapeHtml(stoneName) + '</strong>';
      html += '<span class="mr-gap-meta">' + escapeHtml(formatNumber(g.gapMm, 2)) + ' mm · ' + escapeHtml(g.date || 'No date') + '</span>';
      html += '</div>';
      html += '<div class="mr-gap-actions">';
      html += '<span class="mr-gap-label ' + labelClass + '">' + escapeHtml(label) + '</span>';
      html += '<button type="button" class="mr-btn mr-btn-secondary mr-btn-small" data-action="delete-gap" data-id="' + escapeHtml(String(g.id)) + '">Delete</button>';
      html += '</div>';
      html += '</li>';
    }
    html += '</ul>';
    listEl.innerHTML = html;
  }

  function renderStones(doc) {
    ensureStoneSelect(doc, 'stone-select');
    ensureStoneSelect(doc, 'batch-stone-select');
    renderStoneCards(doc);
    renderGaps(doc);
    showStorageNotice(doc, 'stone-status');
  }

  function renderBatchTable(doc) {
    var container = byId(doc, 'batch-list');
    if (!container) {
      return;
    }
    var batches = allBatches();
    if (!batches.length) {
      container.innerHTML = '<p class="mr-empty">No flour batches yet. Add a batch to see yield and the grain chart.</p>';
      return;
    }
    var html = '<div class="mr-table-wrap">';
    html += '<table class="mr-table"><thead><tr>';
    html += '<th scope="col">Date</th><th scope="col">Stone</th><th scope="col">Grain</th><th scope="col">Kg in</th><th scope="col">Kg out</th><th scope="col">Yield</th>';
    html += '</tr></thead><tbody>';
    for (var i = batches.length - 1; i >= 0; i--) {
      var b = batches[i];
      var stone = getStoneById(b.stoneId);
      var stoneName = stone ? stone.name : 'Stone';
      var y = calc.yieldPercent(b.kgOut, b.kgIn);
      html += '<tr>';
      html += '<td>' + escapeHtml(b.date || '') + '</td>';
      html += '<td>' + escapeHtml(stoneName) + '</td>';
      html += '<td>' + escapeHtml(b.grain || '') + '</td>';
      html += '<td>' + escapeHtml(formatNumber(b.kgIn, 2)) + '</td>';
      html += '<td>' + escapeHtml(formatNumber(b.kgOut, 2)) + '</td>';
      html += '<td>' + escapeHtml(formatPercent(y)) + '</td>';
      html += '</tr>';
    }
    html += '</tbody></table></div>';
    container.innerHTML = html;
  }

  function computeYieldByGrain(batches) {
    var grains = ['Wheat', 'Rye', 'Barley'];
    var result = [];
    for (var i = 0; i < grains.length; i++) {
      var grain = grains[i];
      var totalIn = 0;
      var totalOut = 0;
      for (var j = 0; j < batches.length; j++) {
        if (batches[j].grain === grain) {
          totalIn += toNumber(batches[j].kgIn);
          totalOut += toNumber(batches[j].kgOut);
        }
      }
      var pct = totalIn > 0 ? calc.yieldPercent(totalOut, totalIn) : 0;
      result.push({ grain: grain, yieldPct: pct, countIn: totalIn });
    }
    return result;
  }

  function renderYieldChart(doc) {
    var svg = byId(doc, 'grain-yield-chart');
    if (!svg) {
      return;
    }
    var batches = allBatches();
    var stats = computeYieldByGrain(batches);
    var width = 520;
    var height = 280;
    var padding = { top: 20, right: 20, bottom: 40, left: 48 };
    var chartW = width - padding.left - padding.right;
    var chartH = height - padding.top - padding.bottom;
    var maxY = 100;
    for (var m = 0; m < stats.length; m++) {
      if (stats[m].yieldPct > maxY) {
        maxY = Math.ceil(stats[m].yieldPct / 10) * 10;
      }
    }
    if (maxY < 100) {
      maxY = 100;
    }
    var barGap = 28;
    var barWidth = (chartW - barGap * (stats.length + 1)) / stats.length;
    if (barWidth < 30) {
      barWidth = 30;
    }
    var colors = { Wheat: '#8B5E3C', Rye: '#6B7280', Barley: '#3F6212' };
    var svgParts = [];
    svgParts.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-labelledby="grain-yield-title grain-yield-desc">');
    svgParts.push('<title id="grain-yield-title">Flour yield by grain</title>');
    svgParts.push('<desc id="grain-yield-desc">Bar chart showing average yield percent for Wheat, Rye, and Barley batches.</desc>');
    svgParts.push('<rect x="0" y="0" width="' + width + '" height="' + height + '" fill="#F8FAFC" rx="8" />');
    // grid lines
    for (var g = 0; g <= 4; g++) {
      var gv = (maxY / 4) * g;
      var gy = padding.top + chartH - (gv / maxY) * chartH;
      svgParts.push('<line x1="' + padding.left + '" y1="' + gy.toFixed(1) + '" x2="' + (width - padding.right) + '" y2="' + gy.toFixed(1) + '" stroke="#D1D5DB" stroke-width="1" />');
      svgParts.push('<text x="' + (padding.left - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#1F2937">' + Math.round(gv) + '%</text>');
    }
    // bars
    for (var i = 0; i < stats.length; i++) {
      var s = stats[i];
      var x = padding.left + barGap + i * (barWidth + barGap);
      var barH = (s.yieldPct / maxY) * chartH;
      var y = padding.top + chartH - barH;
      var color = colors[s.grain] || '#1D4ED8';
      svgParts.push('<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barWidth.toFixed(1) + '" height="' + Math.max(0, barH).toFixed(1) + '" fill="' + color + '" rx="4">');
      svgParts.push('<title>' + escapeHtml(s.grain) + ': ' + escapeHtml(formatPercent(s.yieldPct)) + '</title>');
      svgParts.push('</rect>');
      svgParts.push('<text x="' + (x + barWidth / 2).toFixed(1) + '" y="' + (height - 12) + '" text-anchor="middle" font-size="12" fill="#1F2937">' + escapeHtml(s.grain) + '</text>');
      var labelY = y - 6;
      if (labelY < padding.top + 12) {
        labelY = y + 14;
      }
      svgParts.push('<text x="' + (x + barWidth / 2).toFixed(1) + '" y="' + labelY.toFixed(1) + '" text-anchor="middle" font-size="11" fill="#1F2937">' + escapeHtml(formatPercent(s.yieldPct)) + '</text>');
    }
    svgParts.push('</svg>');
    svg.innerHTML = svgParts.join('');
  }

  function renderBatches(doc) {
    ensureStoneSelect(doc, 'batch-stone-select');
    renderBatchTable(doc);
    renderYieldChart(doc);
    showStorageNotice(doc, 'batch-status');
  }

  function csvEscape(value) {
    var s = String(value == null ? '' : value);
    if (s.indexOf(',') !== -1 || s.indexOf('"') !== -1 || s.indexOf('\n') !== -1) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function buildBatchesCsv(doc) {
    var batches = allBatches();
    var lines = ['Date,Stone,Grain,Kg In,Kg Out,Yield Percent'];
    for (var i = 0; i < batches.length; i++) {
      var b = batches[i];
      var stone = getStoneById(b.stoneId);
      var stoneName = stone ? stone.name : 'Stone';
      var y = calc.yieldPercent(b.kgOut, b.kgIn);
      lines.push([
        csvEscape(b.date || ''),
        csvEscape(stoneName),
        csvEscape(b.grain || ''),
        csvEscape(formatNumber(b.kgIn, 2)),
        csvEscape(formatNumber(b.kgOut, 2)),
        csvEscape(formatNumber(y, 2))
      ].join(','));
    }
    return lines.join('\n');
  }

  function exportBatchesCsv(doc) {
    var csv = buildBatchesCsv(doc);
    var filename = 'millrace-batches.csv';
    try {
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      var url = '';
      if (typeof URL !== 'undefined' && URL.createObjectURL) {
        url = URL.createObjectURL(blob);
      }
      if (url) {
        var link = doc.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.display = 'none';
        var body = doc.body || doc.documentElement;
        if (body) {
          body.appendChild(link);
        }
        link.click();
        if (link.parentNode) {
          link.parentNode.removeChild(link);
        }
        if (URL.revokeObjectURL) {
          URL.revokeObjectURL(url);
        }
        setStatus(doc, 'batch-status', 'CSV export ready: ' + filename + '.', false);
        return csv;
      }
    } catch (e) {
      // fall through to data URL attempt
    }
    try {
      var dataUrl = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
      var link2 = doc.createElement('a');
      link2.setAttribute('href', dataUrl);
      link2.setAttribute('download', filename);
      link2.style.display = 'none';
      var body2 = doc.body || doc.documentElement;
      if (body2) {
        body2.appendChild(link2);
      }
      link2.click();
      if (link2.parentNode) {
        link2.parentNode.removeChild(link2);
      }
      setStatus(doc, 'batch-status', 'CSV export ready: ' + filename + '.', false);
      return csv;
    } catch (e2) {
      setStatus(doc, 'batch-status', 'CSV export could not start in this browser. You can copy the table data instead.', true);
      return csv;
    }
  }

  function getActiveFilter(doc) {
    var active = doc.querySelector('[data-filter-type].is-active');
    if (active) {
      return active.getAttribute('data-filter-type') || 'All';
    }
    return 'All';
  }

  function setActiveFilter(doc, type) {
    var chips = qsa(doc, '[data-filter-type]');
    for (var i = 0; i < chips.length; i++) {
      var chip = chips[i];
      var chipType = chip.getAttribute('data-filter-type') || 'All';
      var isActive = chipType === type;
      if (chip.classList && chip.classList.toggle) {
        chip.classList.toggle('is-active', isActive);
      } else if (isActive) {
        chip.className = (chip.className || '') + ' is-active';
      }
      chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    }
  }

  function showSection(doc, name) {
    var sections = qsa(doc, '[data-section]');
    if (!sections.length) {
      return;
    }
    var found = false;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].getAttribute('data-section') === name) {
        found = true;
        break;
      }
    }
    var target = found ? name : (sections[0].getAttribute('data-section') || 'overview');
    for (var j = 0; j < sections.length; j++) {
      var sec = sections[j];
      var isTarget = sec.getAttribute('data-section') === target;
      sec.hidden = !isTarget;
      sec.setAttribute('aria-hidden', isTarget ? 'false' : 'true');
    }
    var navItems = qsa(doc, '[data-nav]');
    for (var k = 0; k < navItems.length; k++) {
      var nav = navItems[k];
      var isNav = nav.getAttribute('data-nav') === target;
      if (nav.classList && nav.classList.toggle) {
        nav.classList.toggle('is-active', isNav);
      }
      if (isNav) {
        nav.setAttribute('aria-current', 'page');
      } else {
        nav.removeAttribute('aria-current');
      }
    }
  }

  function handleNavClick(doc, event) {
    var target = event.target;
    if (!target || !target.closest) {
      return;
    }
    var nav = target.closest('[data-nav]');
    if (!nav) {
      return;
    }
    var name = nav.getAttribute('data-nav');
    if (!name) {
      return;
    }
    event.preventDefault();
    showSection(doc, name);
    // refresh section content when shown
    if (name === 'overview') { renderOverview(doc); }
    if (name === 'wheels') { renderWheels(doc, getActiveFilter(doc)); }
    if (name === 'stones') { renderStones(doc); }
    if (name === 'batches') { renderBatches(doc); }
  }

  function handleWheelFormSubmit(doc, event) {
    event.preventDefault();
    var form = byId(doc, 'wheel-form');
    if (!form) {
      return;
    }
    var wheelSelect = byId(doc, 'wheel-select');
    var rpmInput = byId(doc, 'rpm-input');
    var waterInput = byId(doc, 'water-level-input');
    var wheelId = wheelSelect ? wheelSelect.value : '';
    var rpmRaw = rpmInput ? rpmInput.value : '';
    var waterLevel = waterInput ? waterInput.value : '';
    var rpmCheck = calc.validateRpm(rpmRaw);
    if (!wheelId || !getWheelById(wheelId)) {
      setStatus(doc, 'wheel-status', 'Select a wheel before saving a reading.', true);
      if (wheelSelect && wheelSelect.focus) { wheelSelect.focus(); }
      return;
    }
    if (!rpmCheck.ok) {
      setStatus(doc, 'wheel-status', rpmCheck.error, true);
      if (rpmInput && rpmInput.focus) { rpmInput.focus(); }
      return;
    }
    var readings = loadReadings();
    readings.push({
      id: uid('reading'),
      wheelId: wheelId,
      rpm: rpmCheck.value,
      waterLevel: waterLevel || 'Not recorded',
      createdAt: new Date().toISOString()
    });
    var saved = saveReadings(readings);
    renderReadings(doc);
    renderOverview(doc);
    if (rpmInput) { rpmInput.value = ''; }
    if (waterInput) { waterInput.value = ''; }
    if (saved) {
      setStatus(doc, 'wheel-status', 'Wheel reading saved.', false);
    } else {
      setStatus(doc, 'wheel-status', 'Reading added for this session, but browser storage is unavailable so it will not persist.', true);
    }
  }

  function handleStoneFormSubmit(doc, event) {
    event.preventDefault();
    var stoneSelect = byId(doc, 'stone-select');
    var gapInput = byId(doc, 'gap-input');
    var dateInput = byId(doc, 'gap-date-input');
    var stoneId = stoneSelect ? stoneSelect.value : '';
    var gapRaw = gapInput ? gapInput.value : '';
    var dateValue = dateInput ? dateInput.value : '';
    var gapCheck = calc.validateGapMm(gapRaw);
    if (!stoneId || !getStoneById(stoneId)) {
      setStatus(doc, 'stone-status', 'Select a stone before saving a gap setting.', true);
      if (stoneSelect && stoneSelect.focus) { stoneSelect.focus(); }
      return;
    }
    if (!gapCheck.ok) {
      setStatus(doc, 'stone-status', gapCheck.error, true);
      if (gapInput && gapInput.focus) { gapInput.focus(); }
      return;
    }
    if (!dateValue) {
      setStatus(doc, 'stone-status', 'Choose a date for the gap setting.', true);
      if (dateInput && dateInput.focus) { dateInput.focus(); }
      return;
    }
    var gaps = loadGaps();
    gaps.push({
      id: uid('gap'),
      stoneId: stoneId,
      gapMm: gapCheck.value,
      date: dateValue
    });
    var saved = saveGaps(gaps);
    renderGaps(doc);
    if (gapInput) { gapInput.value = ''; }
    if (dateInput) { dateInput.value = ''; }
    if (saved) {
      setStatus(doc, 'stone-status', 'Stone gap saved.', false);
    } else {
      setStatus(doc, 'stone-status', 'Gap added for this session, but browser storage is unavailable so it will not persist.', true);
    }
  }

  function handleGapListClick(doc, event) {
    var target = event.target;
    if (!target || !target.closest) {
      return;
    }
    var btn = target.closest('[data-action="delete-gap"]');
    if (!btn) {
      return;
    }
    var id = btn.getAttribute('data-id');
    if (!id) {
      return;
    }
    var gaps = loadGaps();
    var next = [];
    var removed = false;
    for (var i = 0; i < gaps.length; i++) {
      if (String(gaps[i].id) === String(id)) {
        removed = true;
      } else {
        next.push(gaps[i]);
      }
    }
    if (!removed) {
      setStatus(doc, 'stone-status', 'That gap setting could not be found.', true);
      return;
    }
    var saved = saveGaps(next);
    renderGaps(doc);
    if (saved) {
      setStatus(doc, 'stone-status', 'Gap setting deleted.', false);
    } else {
      setStatus(doc, 'stone-status', 'Gap removed for this session, but browser storage is unavailable so the change will not persist.', true);
    }
  }

  function handleBatchFormSubmit(doc, event) {
    event.preventDefault();
    var stoneSelect = byId(doc, 'batch-stone-select');
    var grainSelect = byId(doc, 'grain-select');
    var kgInInput = byId(doc, 'kg-in-input');
    var kgOutInput = byId(doc, 'kg-out-input');
    var stoneId = stoneSelect ? stoneSelect.value : '';
    var grain = grainSelect ? grainSelect.value : '';
    var kgInRaw = kgInInput ? kgInInput.value : '';
    var kgOutRaw = kgOutInput ? kgOutInput.value : '';
    var kgInCheck = calc.validateKg(kgInRaw);
    var kgOutCheck = calc.validateKg(kgOutRaw);

    if (!stoneId || !getStoneById(stoneId)) {
      setStatus(doc, 'batch-status', 'Select a stone for the batch.', true);
      if (stoneSelect && stoneSelect.focus) { stoneSelect.focus(); }
      return;
    }
    if (grain !== 'Wheat' && grain !== 'Rye' && grain !== 'Barley') {
      setStatus(doc, 'batch-status', 'Choose Wheat, Rye, or Barley.', true);
      if (grainSelect && grainSelect.focus) { grainSelect.focus(); }
      return;
    }
    if (!kgInCheck.ok) {
      setStatus(doc, 'batch-status', 'Kg in: ' + kgInCheck.error, true);
      if (kgInInput && kgInInput.focus) { kgInInput.focus(); }
      return;
    }
    if (!kgOutCheck.ok) {
      setStatus(doc, 'batch-status', 'Kg out: ' + kgOutCheck.error, true);
      if (kgOutInput && kgOutInput.focus) { kgOutInput.focus(); }
      return;
    }
    if (kgOutCheck.value > kgInCheck.value) {
      setStatus(doc, 'batch-status', 'Kg out cannot be greater than kg in.', true);
      if (kgOutInput && kgOutInput.focus) { kgOutInput.focus(); }
      return;
    }
    var batches = loadUserBatches();
    var today = new Date();
    var dateStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    batches.push({
      id: uid('batch'),
      stoneId: stoneId,
      grain: grain,
      kgIn: kgInCheck.value,
      kgOut: kgOutCheck.value,
      date: dateStr
    });
    var saved = saveUserBatches(batches);
    renderBatches(doc);
    renderOverview(doc);
    if (kgInInput) { kgInInput.value = ''; }
    if (kgOutInput) { kgOutInput.value = ''; }
    if (saved) {
      setStatus(doc, 'batch-status', 'Batch saved. Yield: ' + formatPercent(calc.yieldPercent(kgOutCheck.value, kgInCheck.value)) + '.', false);
    } else {
      setStatus(doc, 'batch-status', 'Batch added for this session, but browser storage is unavailable so it will not persist.', true);
    }
  }

  function bindNav(doc) {
    var navItems = qsa(doc, '[data-nav]');
    for (var i = 0; i < navItems.length; i++) {
      navItems[i].addEventListener('click', function (event) {
        handleNavClick(doc, event);
      });
    }
  }

  function bindWheelSection(doc) {
    var form = byId(doc, 'wheel-form');
    if (form) {
      form.addEventListener('submit', function (event) {
        handleWheelFormSubmit(doc, event);
      });
    }
    var filterWrap = byId(doc, 'wheel-filters');
    if (filterWrap) {
      filterWrap.addEventListener('click', function (event) {
        var target = event.target;
        if (!target || !target.closest) {
          return;
        }
        var chip = target.closest('[data-filter-type]');
        if (!chip) {
          return;
        }
        var type = chip.getAttribute('data-filter-type') || 'All';
        setActiveFilter(doc, type);
        renderWheelCards(doc, type);
      });
    } else {
      // fallback: bind chips directly
      var chips = qsa(doc, '[data-filter-type]');
      for (var i = 0; i < chips.length; i++) {
        chips[i].addEventListener('click', function (event) {
          var chip = event.currentTarget;
          var type = chip.getAttribute('data-filter-type') || 'All';
          setActiveFilter(doc, type);
          renderWheelCards(doc, type);
        });
      }
    }
  }

  function bindStoneSection(doc) {
    var form = byId(doc, 'stone-form');
    if (form) {
      form.addEventListener('submit', function (event) {
        handleStoneFormSubmit(doc, event);
      });
    }
    var list = byId(doc, 'stone-gaps');
    if (list) {
      list.addEventListener('click', function (event) {
        handleGapListClick(doc, event);
      });
    }
  }

  function bindBatchSection(doc) {
    var form = byId(doc, 'batch-form');
    if (form) {
      form.addEventListener('submit', function (event) {
        handleBatchFormSubmit(doc, event);
      });
    }
    var exportBtn = byId(doc, 'export-csv');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        exportBatchesCsv(doc);
      });
    }
  }

  function init(doc) {
    var d = doc || document;
    if (!d || !d.getElementById) {
      return;
    }

    bindNav(d);
    bindWheelSection(d);
    bindStoneSection(d);
    bindBatchSection(d);

    ensureWheelSelect(d);
    ensureStoneSelect(d, 'stone-select');
    ensureStoneSelect(d, 'batch-stone-select');

    renderOverview(d);
    renderWheels(d, getActiveFilter(d));
    renderStones(d);
    renderBatches(d);

    var sections = qsa(d, '[data-section]');
    if (sections.length) {
      // Show overview by default, or the one marked active, or first.
      var activeNav = d.querySelector('[data-nav].is-active');
      var initial = activeNav ? activeNav.getAttribute('data-nav') : 'overview';
      showSection(d, initial || 'overview');
    }

    // If body has data-page, render relevant section context (multi-page compatibility).
    var page = d.body && d.body.getAttribute ? d.body.getAttribute('data-page') : '';
    if (page === 'overview' || page === 'index') {
      renderOverview(d);
      showSection(d, 'overview');
    } else if (page === 'wheel' || page === 'wheels') {
      renderWheels(d, getActiveFilter(d));
      showSection(d, 'wheels');
    } else if (page === 'stones') {
      renderStones(d);
      showSection(d, 'stones');
    } else if (page === 'batches') {
      renderBatches(d);
      showSection(d, 'batches');
    }
  }

  window.Millrace = {
    data: data,
    storage: storage,
    calc: calc,
    ui: {
      init: init,
      renderOverview: renderOverview,
      renderWheels: renderWheels,
      renderStones: renderStones,
      renderBatches: renderBatches,
      exportBatchesCsv: exportBatchesCsv
    }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      init(document);
    });
  }
})();
