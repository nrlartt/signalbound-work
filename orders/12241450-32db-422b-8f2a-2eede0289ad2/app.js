var Meridian = (function () {
  'use strict';

  var data = {
    charts: [
      { id: 'C1', title: 'Harbour Mouth 1894', scale: '1:25000', region: 'Coast', year: 1894, condition: 'Good' },
      { id: 'C2', title: 'Lower Fen Reach', scale: '1:50000', region: 'River', year: 1912, condition: 'Faded' },
      { id: 'C3', title: 'Market Town Plan', scale: '1:10000', region: 'Town', year: 1928, condition: 'Good' },
      { id: 'C4', title: 'Granite Pass', scale: '1:75000', region: 'Mountain', year: 1901, condition: 'Torn' },
      { id: 'C5', title: 'Saltmarsh Inlet', scale: '1:25000', region: 'Coast', year: 1888, condition: 'Good' },
      { id: 'C6', title: 'Upper Wye Bend', scale: '1:50000', region: 'River', year: 1934, condition: 'Good' },
      { id: 'C7', title: 'North Quay Survey', scale: '1:12500', region: 'Coast', year: 1947, condition: 'Faded' },
      { id: 'C8', title: 'Millford Streets', scale: '1:5000', region: 'Town', year: 1952, condition: 'Good' },
      { id: 'C9', title: 'Red Ridge Traverse', scale: '1:100000', region: 'Mountain', year: 1876, condition: 'Faded' },
      { id: 'C10', title: 'Otterford Crossing', scale: '1:20000', region: 'River', year: 1909, condition: 'Torn' }
    ],
    surveys: [
      { id: 'S1', chartId: 'C1', surveyor: 'Eleanor Marsh', points: 42, date: '2025-01-14' },
      { id: 'S2', chartId: 'C3', surveyor: 'Thomas Hale', points: 18, date: '2025-02-03' },
      { id: 'S3', chartId: 'C5', surveyor: 'Ada Penn', points: 65, date: '2025-03-22' },
      { id: 'S4', chartId: 'C6', surveyor: 'Jonah Reed', points: 31, date: '2025-04-10' },
      { id: 'S5', chartId: 'C8', surveyor: 'Miriam Cole', points: 12, date: '2025-05-01' },
      { id: 'S6', chartId: 'C2', surveyor: 'Eleanor Marsh', points: 27, date: '2025-05-18' }
    ],
    loans: [
      { id: 'L1', chartId: 'C2', borrower: 'Harriet Lowe', dueDate: '2025-06-01', returned: false },
      { id: 'L2', chartId: 'C5', borrower: 'Peter Vane', dueDate: '2026-07-15', returned: false },
      { id: 'L3', chartId: 'C7', borrower: 'Samuel Briggs', dueDate: '2025-04-20', returned: true },
      { id: 'L4', chartId: 'C9', borrower: 'Clara Finch', dueDate: '2026-09-01', returned: false },
      { id: 'L5', chartId: 'C3', borrower: 'Owen Pike', dueDate: '2025-05-30', returned: false },
      { id: 'L6', chartId: 'C8', borrower: 'Nora Bell', dueDate: '2025-03-10', returned: true }
    ]
  };

  var CONDITIONS = ['Good', 'Faded', 'Torn'];
  var REGIONS = ['Coast', 'River', 'Town', 'Mountain'];

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var storage = {
    get: function (key, fallback) {
      try {
        var raw = localStorage.getItem(key);
        if (raw === null) return fallback;
        return JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set: function (key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (e) {
        return false;
      }
    }
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function mergeConditions(charts, savedMap) {
    var map = savedMap && typeof savedMap === 'object' && !Array.isArray(savedMap) ? savedMap : {};
    return (charts || []).map(function (chart) {
      var next = clone(chart);
      var saved = map[chart.id];
      if (CONDITIONS.indexOf(saved) !== -1) next.condition = saved;
      return next;
    });
  }

  function mergeSurveys(defaults, saved) {
    if (Array.isArray(saved)) return clone(saved);
    return clone(defaults || []);
  }

  function mergeLoans(defaults, saved) {
    if (Array.isArray(saved)) return clone(saved);
    return clone(defaults || []);
  }

  function findChart(charts, chartId) {
    for (var i = 0; i < (charts || []).length; i++) {
      if (charts[i].id === chartId) return charts[i];
    }
    return null;
  }

  function validateSurvey(input, charts) {
    var inp = input || {};
    var surveyor = String(inp.surveyor == null ? '' : inp.surveyor).trim();
    if (surveyor.length < 2 || surveyor.length > 40) {
      return { ok: false, error: 'Enter a surveyor name.' };
    }
    var chartId = String(inp.chartId || '');
    var chart = findChart(charts, chartId);
    if (!chart) {
      return { ok: false, error: 'Choose a chart.' };
    }
    var points = Number(inp.points);
    if (!Number.isFinite(points) || Math.floor(points) !== points || points < 1 || points > 200) {
      return { ok: false, error: 'Enter survey points from 1 to 200.' };
    }
    var date = String(inp.date || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return { ok: false, error: 'Enter a survey date.' };
    }
    return {
      ok: true,
      value: {
        id: String(inp.id || ('S' + Date.now())),
        chartId: chartId,
        surveyor: surveyor,
        points: points,
        date: date
      }
    };
  }

  function isOverdue(loan, todayISO) {
    if (!loan || loan.returned) return false;
    var due = String(loan.dueDate || '');
    var today = String(todayISO || '');
    if (!due || !today) return false;
    return due < today;
  }

  function validateLoan(input, charts, loans) {
    var inp = input || {};
    var borrower = String(inp.borrower == null ? '' : inp.borrower).trim();
    if (borrower.length < 2 || borrower.length > 40) {
      return { ok: false, error: 'Enter a borrower name.' };
    }
    var chartId = String(inp.chartId || '');
    var chart = findChart(charts, chartId);
    if (!chart) {
      return { ok: false, error: 'Choose a chart.' };
    }
    if (chart.condition === 'Torn') {
      return { ok: false, error: 'Torn charts cannot be lent.' };
    }
    var active = (loans || []).some(function (loan) {
      return loan.chartId === chartId && !loan.returned;
    });
    if (active) {
      return { ok: false, error: 'Chart already on loan.' };
    }
    var dueDate = String(inp.dueDate || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      return { ok: false, error: 'Enter a due date.' };
    }
    return {
      ok: true,
      value: {
        id: String(inp.id || ('L' + Date.now())),
        chartId: chartId,
        borrower: borrower,
        dueDate: dueDate,
        returned: false
      }
    };
  }

  function totalPointsByChart(surveys) {
    var map = {};
    (surveys || []).forEach(function (s) {
      var id = s.chartId;
      var pts = Number(s.points);
      if (!id || !Number.isFinite(pts)) return;
      map[id] = (map[id] || 0) + pts;
    });
    return map;
  }

  function loanCountsByRegion(charts, activeLoans) {
    var map = { Coast: 0, River: 0, Town: 0, Mountain: 0 };
    var chartById = {};
    (charts || []).forEach(function (c) { chartById[c.id] = c; });
    (activeLoans || []).forEach(function (loan) {
      if (loan.returned) return;
      var chart = chartById[loan.chartId];
      if (chart && Object.prototype.hasOwnProperty.call(map, chart.region)) {
        map[chart.region] += 1;
      }
    });
    return map;
  }

  function csvCell(value) {
    var s = String(value == null ? '' : value);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function loansToCsv(loans, charts) {
    var chartById = {};
    (charts || []).forEach(function (c) { chartById[c.id] = c; });
    var lines = [['Loan ID', 'Chart ID', 'Chart Title', 'Region', 'Borrower', 'Due Date', 'Returned', 'Overdue'].join(',')];
    (loans || []).forEach(function (loan) {
      var chart = chartById[loan.chartId] || {};
      var overdue = isOverdue(loan, todayISO()) ? 'Yes' : 'No';
      lines.push([
        csvCell(loan.id),
        csvCell(loan.chartId),
        csvCell(chart.title || ''),
        csvCell(chart.region || ''),
        csvCell(loan.borrower),
        csvCell(loan.dueDate),
        csvCell(loan.returned ? 'Yes' : 'No'),
        csvCell(overdue)
      ].join(','));
    });
    return lines.join('\n');
  }

  function todayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function uid(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function byId(id) { return document.getElementById(id); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function setStatus(id, msg, isError) {
    var el = byId(id);
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'meridian-status' + (msg ? (isError ? ' is-error' : ' is-ok') : '');
  }

  function showPanel(name) {
    var panels = qsa('[data-panel]');
    var navs = qsa('[data-section]');
    panels.forEach(function (p) {
      var active = p.getAttribute('data-panel') === name;
      p.hidden = !active;
      p.classList.toggle('is-active', active);
    });
    navs.forEach(function (n) {
      var active = n.getAttribute('data-section') === name;
      n.classList.toggle('is-active', active);
      if (n.tagName === 'BUTTON' || n.tagName === 'A') {
        n.setAttribute('aria-current', active ? 'page' : 'false');
      }
      n.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function getActiveLoans(state) {
    return (state.loans || []).filter(function (l) { return !l.returned; });
  }

  function renderOverview(state) {
    var statsEl = byId('overview-stats');
    var svgEl = byId('overview-svg');
    var activeLoans = getActiveLoans(state);
    var torn = (state.charts || []).filter(function (c) { return c.condition === 'Torn'; }).length;
    if (statsEl) {
      statsEl.innerHTML =
        '<div class="meridian-stat"><p class="meridian-stat-label">Charts catalogued</p><p class="meridian-stat-value">' + (state.charts || []).length + '</p></div>' +
        '<div class="meridian-stat"><p class="meridian-stat-label">Charts on loan</p><p class="meridian-stat-value">' + activeLoans.length + '</p></div>' +
        '<div class="meridian-stat"><p class="meridian-stat-label">Torn charts</p><p class="meridian-stat-value">' + torn + '</p></div>' +
        '<div class="meridian-stat"><p class="meridian-stat-label">Survey sheets</p><p class="meridian-stat-value">' + (state.surveys || []).length + '</p></div>';
    }
    if (svgEl) {
      svgEl.innerHTML = buildCompassSvg();
    }
  }

  function buildCompassSvg() {
    return '<svg class="meridian-svg" viewBox="0 0 420 260" role="img" aria-labelledby="compassTitle compassDesc" xmlns="http://www.w3.org/2000/svg">' +
      '<title id="compassTitle">Map room overview chart</title>' +
      '<desc id="compassDesc">A compass rose beside a stylised coastline showing the map room orientation.</desc>' +
      '<rect x="0" y="0" width="420" height="260" rx="12" fill="#F8F4EA"/>' +
      '<rect x="10" y="10" width="400" height="240" rx="8" fill="none" stroke="#1F2937" stroke-width="1.5"/>' +
      '<path d="M150 30 C190 50 210 40 250 60 C290 80 320 70 360 90 L360 230 L150 230 Z" fill="#BAE6FD" opacity="0.9"/>' +
      '<path d="M150 30 C190 50 210 40 250 60 C290 80 320 70 360 90" fill="none" stroke="#1E40AF" stroke-width="2.5"/>' +
      '<path d="M170 120 C200 110 230 130 260 115 C290 100 320 120 350 110" fill="none" stroke="#CA8A04" stroke-width="2" stroke-dasharray="5 4"/>' +
      '<path d="M180 170 C220 160 250 180 290 165 C320 155 340 170 355 160" fill="none" stroke="#1F2937" stroke-width="1.2" opacity="0.5"/>' +
      '<circle cx="82" cy="130" r="52" fill="#F8F4EA" stroke="#1F2937" stroke-width="1.5"/>' +
      '<circle cx="82" cy="130" r="38" fill="none" stroke="#1E40AF" stroke-width="1"/>' +
      '<polygon points="82,82 88,126 82,118 76,126" fill="#B91C1C"/>' +
      '<polygon points="82,178 88,134 82,142 76,134" fill="#1F2937" opacity="0.7"/>' +
      '<polygon points="34,130 78,124 70,130 78,136" fill="#1F2937" opacity="0.7"/>' +
      '<polygon points="130,130 86,124 94,130 86,136" fill="#1F2937" opacity="0.7"/>' +
      '<circle cx="82" cy="130" r="4" fill="#CA8A04" stroke="#1F2937" stroke-width="1"/>' +
      '<text x="82" y="74" text-anchor="middle" font-size="12" font-family="Georgia,serif" fill="#B91C1C" font-weight="bold">N</text>' +
      '<text x="82" y="198" text-anchor="middle" font-size="11" font-family="Georgia,serif" fill="#1F2937">S</text>' +
      '<text x="22" y="134" text-anchor="middle" font-size="11" font-family="Georgia,serif" fill="#1F2937">W</text>' +
      '<text x="142" y="134" text-anchor="middle" font-size="11" font-family="Georgia,serif" fill="#1F2937">E</text>' +
      '<text x="285" y="210" text-anchor="middle" font-size="11" font-family="Georgia,serif" fill="#1E40AF">Coastal shelf</text>' +
      '<text x="285" y="105" text-anchor="middle" font-size="10" font-family="Georgia,serif" fill="#CA8A04">Survey traverse</text>' +
      '</svg>';
  }

  function buildRegionChartSvg(charts, loans) {
    var counts = loanCountsByRegion(charts, getActiveLoans({ loans: loans }));
    var regions = REGIONS;
    var max = 1;
    regions.forEach(function (r) { if (counts[r] > max) max = counts[r]; });
    var barW = 56;
    var gap = 28;
    var left = 50;
    var base = 180;
    var chartH = 120;
    var bars = '';
    regions.forEach(function (r, i) {
      var val = counts[r] || 0;
      var h = Math.round((val / max) * chartH);
      if (val === 0) h = 2;
      var x = left + i * (barW + gap);
      var y = base - h;
      var color = r === 'Coast' ? '#1E40AF' : r === 'River' ? '#0E7490' : r === 'Town' ? '#CA8A04' : '#7C5A2B';
      bars += '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + h + '" rx="4" fill="' + color + '">' +
        '<title>' + escapeHtml(r) + ': ' + val + ' active loan' + (val === 1 ? '' : 's') + '</title></rect>' +
        '<text x="' + (x + barW / 2) + '" y="' + (y - 6) + '" text-anchor="middle" font-size="12" font-family="Georgia,serif" fill="#1F2937">' + val + '</text>' +
        '<text x="' + (x + barW / 2) + '" y="' + (base + 20) + '" text-anchor="middle" font-size="11" font-family="Georgia,serif" fill="#1F2937">' + escapeHtml(r) + '</text>';
    });
    return '<svg class="meridian-svg" viewBox="0 0 420 230" role="img" aria-labelledby="loanChartTitle loanChartDesc" xmlns="http://www.w3.org/2000/svg">' +
      '<title id="loanChartTitle">Loans by region</title>' +
      '<desc id="loanChartDesc">Bar chart showing the number of active loans for each chart region.</desc>' +
      '<rect x="0" y="0" width="420" height="230" rx="12" fill="#F8F4EA"/>' +
      '<line x1="40" y1="30" x2="40" y2="180" stroke="#1F2937" stroke-width="1"/>' +
      '<line x1="40" y1="180" x2="390" y2="180" stroke="#1F2937" stroke-width="1"/>' +
      '<text x="14" y="110" font-size="10" font-family="Georgia,serif" fill="#1F2937" transform="rotate(-90 14 110)">Active loans</text>' +
      bars +
      '</svg>';
  }

  function renderRegionChips(state) {
    var el = byId('region-chips');
    if (!el) return;
    var regions = ['All'].concat(REGIONS);
    el.innerHTML = regions.map(function (r) {
      var active = state.region === r;
      return '<button type="button" class="meridian-chip' + (active ? ' is-active' : '') + '" data-region="' + escapeHtml(r) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + escapeHtml(r) + '</button>';
    }).join('');
  }

  function chartMatches(state, chart) {
    var q = String(state.search || '').toLowerCase().trim();
    var regionOk = state.region === 'All' || chart.region === state.region;
    var searchOk = !q || String(chart.title || '').toLowerCase().indexOf(q) !== -1;
    return regionOk && searchOk;
  }

  function renderCharts(state) {
    var list = byId('chart-list');
    if (!list) return;
    var items = (state.charts || []).filter(function (c) { return chartMatches(state, c); });
    if (items.length === 0) {
      list.innerHTML = '<p class="meridian-empty">No charts match the current region or search.</p>';
      return;
    }
    list.innerHTML = items.map(function (chart) {
      var opts = CONDITIONS.map(function (cond) {
        return '<option value="' + cond + '"' + (chart.condition === cond ? ' selected' : '') + '>' + cond + '</option>';
      }).join('');
      var tornNote = chart.condition === 'Torn' ? '<p class="meridian-note meridian-note-warn">Torn charts cannot be lent.</p>' : '';
      return '<article class="meridian-card" data-chart-id="' + escapeHtml(chart.id) + '">' +
        '<div class="meridian-card-head">' +
          '<p class="meridian-card-id">' + escapeHtml(chart.id) + '</p>' +
          '<span class="meridian-badge meridian-badge-region">' + escapeHtml(chart.region) + '</span>' +
        '</div>' +
        '<h3 class="meridian-card-title">' + escapeHtml(chart.title) + '</h3>' +
        '<dl class="meridian-meta">' +
          '<div><dt>Scale</dt><dd>' + escapeHtml(chart.scale) + '</dd></div>' +
          '<div><dt>Year</dt><dd>' + escapeHtml(String(chart.year)) + '</dd></div>' +
          '<div><dt>Condition</dt><dd><span class="meridian-condition meridian-condition-' + escapeHtml(chart.condition.toLowerCase()) + '">' + escapeHtml(chart.condition) + '</span></dd></div>' +
        '</dl>' +
        tornNote +
        '<div class="meridian-card-actions">' +
          '<label class="meridian-label" for="cond-' + escapeHtml(chart.id) + '">Condition for ' + escapeHtml(chart.id) + '</label>' +
          '<div class="meridian-inline-controls">' +
            '<select id="cond-' + escapeHtml(chart.id) + '" class="meridian-select" data-condition-select="' + escapeHtml(chart.id) + '">' + opts + '</select>' +
            '<button type="button" class="meridian-btn meridian-btn-secondary" data-action="update-condition" data-chart-id="' + escapeHtml(chart.id) + '">Update condition</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function renderChartOptions(state) {
    var selects = qsa('[data-chart-select]');
    selects.forEach(function (sel) {
      var current = sel.value;
      var options = '<option value="">Select a chart</option>' + (state.charts || []).map(function (c) {
        return '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.id + ' — ' + c.title) + '</option>';
      }).join('');
      sel.innerHTML = options;
      if (current && findChart(state.charts, current)) sel.value = current;
    });
  }

  function renderSurveyTotals(state) {
    var el = byId('survey-totals');
    if (!el) return;
    var totals = totalPointsByChart(state.surveys);
    var charts = state.charts || [];
    if (charts.length === 0) {
      el.innerHTML = '<p class="meridian-empty">No charts available.</p>';
      return;
    }
    el.innerHTML = '<ul class="meridian-totals-list">' + charts.map(function (c) {
      var pts = totals[c.id] || 0;
      return '<li class="meridian-totals-item"><span class="meridian-totals-name">' + escapeHtml(c.title) + '</span><span class="meridian-totals-value">' + pts + ' pts</span></li>';
    }).join('') + '</ul>';
  }

  function renderSurveys(state) {
    var list = byId('survey-list');
    if (!list) return;
    var surveys = state.surveys || [];
    if (surveys.length === 0) {
      list.innerHTML = '<p class="meridian-empty">No survey sheets recorded yet. Add a sheet to begin the field record.</p>';
      renderSurveyTotals(state);
      return;
    }
    list.innerHTML = surveys.map(function (s) {
      var chart = findChart(state.charts, s.chartId);
      var chartLabel = chart ? (chart.id + ' — ' + chart.title) : s.chartId;
      return '<article class="meridian-list-item" data-survey-id="' + escapeHtml(s.id) + '">' +
        '<div class="meridian-list-main">' +
          '<p class="meridian-list-title">' + escapeHtml(s.surveyor) + '</p>' +
          '<p class="meridian-list-meta">' + escapeHtml(chartLabel) + ' · ' + escapeHtml(String(s.points)) + ' points · ' + escapeHtml(s.date) + '</p>' +
        '</div>' +
        '<button type="button" class="meridian-btn meridian-btn-danger" data-action="delete-survey" data-survey-id="' + escapeHtml(s.id) + '">Delete</button>' +
      '</article>';
    }).join('');
    renderSurveyTotals(state);
  }

  function renderLoans(state) {
    var list = byId('loan-list');
    var svgEl = byId('loan-chart-svg');
    if (svgEl) svgEl.innerHTML = buildRegionChartSvg(state.charts, state.loans);
    if (!list) return;
    var loans = state.loans || [];
    if (loans.length === 0) {
      list.innerHTML = '<p class="meridian-empty">No loans recorded. Lend a chart to track its return.</p>';
      return;
    }
    var today = todayISO();
    list.innerHTML = loans.map(function (loan) {
      var chart = findChart(state.charts, loan.chartId);
      var chartLabel = chart ? (chart.id + ' — ' + chart.title) : loan.chartId;
      var overdue = isOverdue(loan, today);
      var statusBadge = loan.returned
        ? '<span class="meridian-badge meridian-badge-returned">Returned</span>'
        : (overdue ? '<span class="meridian-badge meridian-badge-overdue">Overdue</span>' : '<span class="meridian-badge meridian-badge-active">On loan</span>');
      var action = loan.returned
        ? '<span class="meridian-muted">Closed</span>'
        : '<button type="button" class="meridian-btn meridian-btn-secondary" data-action="return-loan" data-loan-id="' + escapeHtml(loan.id) + '">Mark returned</button>';
      return '<article class="meridian-list-item' + (overdue ? ' is-overdue' : '') + '" data-loan-id="' + escapeHtml(loan.id) + '">' +
        '<div class="meridian-list-main">' +
          '<p class="meridian-list-title">' + escapeHtml(loan.borrower) + ' ' + statusBadge + '</p>' +
          '<p class="meridian-list-meta">' + escapeHtml(chartLabel) + ' · Due ' + escapeHtml(loan.dueDate) + '</p>' +
        '</div>' +
        '<div class="meridian-list-action">' + action + '</div>' +
      '</article>';
    }).join('');
  }

  function renderAll(state) {
    renderOverview(state);
    renderRegionChips(state);
    renderCharts(state);
    renderChartOptions(state);
    renderSurveys(state);
    renderLoans(state);
  }

  function persistConditions(state) {
    var map = {};
    (state.charts || []).forEach(function (c) { map[c.id] = c.condition; });
    storage.set('meridian.conditions', map);
  }

  function persistSurveys(state) {
    storage.set('meridian.surveys', state.surveys || []);
  }

  function persistLoans(state) {
    storage.set('meridian.loans', state.loans || []);
  }

  function downloadCsv(filename, text) {
    var blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function initDom() {
    if (typeof document === 'undefined') return;
    var body = document.body;
    if (!body || body.getAttribute('data-page') !== 'desk') return;

    var state = {
      charts: mergeConditions(data.charts, storage.get('meridian.conditions', null)),
      surveys: mergeSurveys(data.surveys, storage.get('meridian.surveys', null)),
      loans: mergeLoans(data.loans, storage.get('meridian.loans', null)),
      region: 'All',
      search: ''
    };

    qsa('[data-section]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        var target = e.currentTarget.getAttribute('data-section');
        if (target) showPanel(target);
      });
    });

    qsa('.meridian-nav-btn').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        var target = e.currentTarget.getAttribute('data-section');
        if (target) showPanel(target);
      });
    });

    var first = qsa('[data-section]')[0];
    var initial = first ? first.getAttribute('data-section') : 'overview';
    var activeNav = qsa('[data-section].is-active')[0];
    if (activeNav) initial = activeNav.getAttribute('data-section') || initial;
    showPanel(initial);

    var searchInput = byId('chart-search');
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        state.search = e.target.value || '';
        renderCharts(state);
      });
    }

    var chips = byId('region-chips');
    if (chips) {
      chips.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-region]');
        if (!btn) return;
        state.region = btn.getAttribute('data-region') || 'All';
        renderRegionChips(state);
        renderCharts(state);
      });
    }

    var chartList = byId('chart-list');
    if (chartList) {
      chartList.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-action="update-condition"]');
        if (!btn) return;
        var chartId = btn.getAttribute('data-chart-id');
        var sel = chartList.querySelector('[data-condition-select="' + CSS.escape(chartId) + '"]');
        if (!sel) return;
        var value = sel.value;
        if (CONDITIONS.indexOf(value) === -1) return;
        var chart = findChart(state.charts, chartId);
        if (!chart) return;
        chart.condition = value;
        persistConditions(state);
        renderAll(state);
        setStatus('chart-status', 'Condition updated for ' + chart.id + '.', false);
      });
    }

    var surveyForm = byId('survey-form');
    if (surveyForm) {
      surveyForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = {
          id: uid('S'),
          chartId: (byId('survey-chart') || {}).value || '',
          surveyor: (byId('survey-surveyor') || {}).value || '',
          points: (byId('survey-points') || {}).value || '',
          date: (byId('survey-date') || {}).value || ''
        };
        var pointsNum = Number(input.points);
        var result = validateSurvey({
          id: input.id,
          chartId: input.chartId,
          surveyor: input.surveyor,
          points: input.points === '' ? NaN : pointsNum,
          date: input.date
        }, state.charts);
        if (!result.ok) {
          setStatus('survey-status', result.error, true);
          return;
        }
        state.surveys.push(result.value);
        persistSurveys(state);
        renderSurveys(state);
        renderOverview(state);
        surveyForm.reset();
        setStatus('survey-status', 'Survey sheet added for ' + result.value.chartId + '.', false);
      });
    }

    var surveyList = byId('survey-list');
    if (surveyList) {
      surveyList.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-action="delete-survey"]');
        if (!btn) return;
        var id = btn.getAttribute('data-survey-id');
        var before = state.surveys.length;
        state.surveys = state.surveys.filter(function (s) { return s.id !== id; });
        if (state.surveys.length !== before) {
          persistSurveys(state);
          renderSurveys(state);
          renderOverview(state);
          setStatus('survey-status', 'Survey sheet removed.', false);
        }
      });
    }

    var loanForm = byId('loan-form');
    if (loanForm) {
      loanForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = {
          id: uid('L'),
          chartId: (byId('loan-chart') || {}).value || '',
          borrower: (byId('loan-borrower') || {}).value || '',
          dueDate: (byId('loan-due') || {}).value || ''
        };
        var result = validateLoan(input, state.charts, state.loans);
        if (!result.ok) {
          setStatus('loan-status', result.error, true);
          return;
        }
        state.loans.push(result.value);
        persistLoans(state);
        renderLoans(state);
        renderOverview(state);
        loanForm.reset();
        setStatus('loan-status', 'Loan recorded for ' + result.value.chartId + '.', false);
      });
    }

    var loanList = byId('loan-list');
    if (loanList) {
      loanList.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-action="return-loan"]');
        if (!btn) return;
        var id = btn.getAttribute('data-loan-id');
        var loan = null;
        for (var i = 0; i < state.loans.length; i++) {
          if (state.loans[i].id === id) { loan = state.loans[i]; break; }
        }
        if (!loan || loan.returned) return;
        loan.returned = true;
        persistLoans(state);
        renderLoans(state);
        renderOverview(state);
        setStatus('loan-status', 'Chart marked as returned.', false);
      });
    }

    var exportBtn = byId('export-csv');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var csv = loansToCsv(state.loans, state.charts);
        downloadCsv('meridian-loans.csv', csv);
        setStatus('loan-status', 'CSV export ready: meridian-loans.csv.', false);
      });
    }

    renderAll(state);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initDom);
    } else {
      initDom();
    }
  }

  var api = {
    data: data,
    storage: storage,
    mergeConditions: mergeConditions,
    mergeSurveys: mergeSurveys,
    mergeLoans: mergeLoans,
    validateSurvey: validateSurvey,
    validateLoan: validateLoan,
    isOverdue: isOverdue,
    totalPointsByChart: totalPointsByChart,
    loanCountsByRegion: loanCountsByRegion,
    loansToCsv: loansToCsv,
    escapeHtml: escapeHtml
  };

  return api;
})();

if (typeof window !== 'undefined') {
  window.Meridian = Meridian;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Meridian;
}
