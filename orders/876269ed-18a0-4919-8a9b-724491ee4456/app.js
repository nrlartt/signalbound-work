(function () {
  'use strict';

  var root = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this);
  var Kelpline = root.Kelpline || {};

  Kelpline.STORAGE_KEY = 'kelpline.inspections';

  Kelpline.BUOYS = [
    { id: 'k1', label: 'Buoy K-1', depthM: 12, lineCount: 8, status: 'Growing' },
    { id: 'k2', label: 'Buoy K-2', depthM: 10, lineCount: 6, status: 'Seeded' },
    { id: 'k3', label: 'Buoy K-3', depthM: 15, lineCount: 10, status: 'Ready' },
    { id: 'k4', label: 'Buoy K-4', depthM: 9, lineCount: 5, status: 'Fallow' },
    { id: 'k5', label: 'Buoy K-5', depthM: 14, lineCount: 9, status: 'Growing' },
    { id: 'k6', label: 'Buoy K-6', depthM: 11, lineCount: 7, status: 'Ready' }
  ];

  function escapeHtml(str) {
    var s = String(str == null ? '' : str);
    return s
      .replace(/&/g, '&' + 'amp;')
      .replace(/</g, '&' + 'lt;')
      .replace(/>/g, '&' + 'gt;')
      .replace(/"/g, '&' + 'quot;')
      .replace(/'/g, '&#39;');
  }

  Kelpline.safeStorage = function () {
    try {
      if (typeof localStorage !== 'undefined') {
        return localStorage;
      }
    } catch (e) {
      return null;
    }
    return null;
  };

  Kelpline.loadInspections = function () {
    try {
      var raw = localStorage.getItem('kelpline.inspections');
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (r) {
        return r && typeof r === 'object' && typeof r.buoyId === 'string';
      }).map(function (r) {
        return {
          id: String(r.id || ''),
          buoyId: String(r.buoyId || ''),
          date: String(r.date || ''),
          bladeCm: Number(r.bladeCm),
          tempC: Number(r.tempC),
          notes: String(r.notes || '')
        };
      });
    } catch (e) {
      return [];
    }
  };

  Kelpline.saveInspections = function (list) {
    try {
      localStorage.setItem('kelpline.inspections', JSON.stringify(Array.isArray(list) ? list : []));
    } catch (e) {
      // no-throw no-op when storage unavailable
    }
  };

  Kelpline.validateBladeLength = function (value) {
    if (value === '' || value === null || value === undefined) {
      return { ok: false, message: 'Enter 0 to 300 cm.' };
    }
    var n = Number(value);
    if (!Number.isFinite(n) || n < 0 || n > 300) {
      return { ok: false, message: 'Enter 0 to 300 cm.' };
    }
    return { ok: true, value: n };
  };

  Kelpline.validateTempC = function (value) {
    if (value === '' || value === null || value === undefined) {
      return { ok: false, message: 'Enter -2 to 30 C.' };
    }
    var n = Number(value);
    if (!Number.isFinite(n) || n < -2 || n > 30) {
      return { ok: false, message: 'Enter -2 to 30 C.' };
    }
    return { ok: true, value: n };
  };

  Kelpline.latestBladeByBuoy = function (inspections) {
    var map = {};
    (inspections || []).forEach(function (r, i) {
      if (!r || !r.buoyId) return;
      var prev = map[r.buoyId];
      var date = String(r.date || '');
      if (!prev) {
        map[r.buoyId] = { bladeCm: r.bladeCm, date: date, index: i };
        return;
      }
      var prevDate = String(prev.date || '');
      if (date > prevDate || (date === prevDate && i >= prev.index)) {
        map[r.buoyId] = { bladeCm: r.bladeCm, date: date, index: i };
      }
    });
    var out = {};
    Object.keys(map).forEach(function (k) {
      out[k] = map[k].bladeCm;
    });
    return out;
  };

  Kelpline.estimateHarvestKg = function (yieldPerM, lineLengthM, lineCount) {
    return Number(yieldPerM) * Number(lineLengthM) * Number(lineCount);
  };

  Kelpline.formatKg = function (n) {
    var num = Number(n);
    if (!Number.isFinite(num)) return '0.0';
    var factor = 10;
    var rounded = Math.round((num + (num >= 0 ? 1e-8 : -1e-8)) * factor) / factor;
    return rounded.toFixed(1);
  };

  function getStatusColor(status) {
    var colors = {
      Seeded: '#C2A878',
      Growing: '#6B8E23',
      Ready: '#F2C230',
      Fallow: '#7a8a86'
    };
    return colors[status] || '#C2A878';
  }

  Kelpline.renderSvg = function (filterStatus) {
    var container = document.getElementById('farm-svg');
    if (!container) return;
    var buoys = Kelpline.BUOYS.filter(function (b) {
      return !filterStatus || filterStatus === 'all' || b.status === filterStatus;
    });
    var width = 720;
    var height = 320;
    var waterY = 90;
    var spacing = width / (buoys.length + 1);
    var parts = [];
    parts.push('<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-labelledby="farm-svg-title farm-svg-desc" class="farm-svg-graphic" xmlns="http://www.w3.org/2000/svg">');
    parts.push('<title id="farm-svg-title">Kelp farm mooring diagram</title>');
    parts.push('<desc id="farm-svg-desc">Sea surface with mooring buoys, lines, and hanging spore lines colored by status.</desc>');
    parts.push('<rect x="0" y="0" width="' + width + '" height="' + waterY + '" fill="#d9eef5"/>');
    parts.push('<rect x="0" y="' + waterY + '" width="' + width + '" height="' + (height - waterY) + '" fill="#1D5C7A"/>');
    for (var w = 0; w < width; w += 60) {
      parts.push('<path d="M ' + w + ' ' + waterY + ' q 15 -8 30 0 t 30 0" fill="none" stroke="#F1F7F5" stroke-width="2" opacity="0.8"/>');
    }
    parts.push('<text x="12" y="24" font-size="13" fill="#14211B" font-family="Georgia,serif">Surface</text>');
    parts.push('<text x="12" y="' + (waterY + 22) + '" font-size="13" fill="#F1F7F5" font-family="Georgia,serif">Water column</text>');

    if (buoys.length === 0) {
      parts.push('<text x="' + (width / 2) + '" y="180" text-anchor="middle" font-size="16" fill="#F1F7F5" font-family="Georgia,serif">No buoys match this filter.</text>');
    }

    buoys.forEach(function (b, i) {
      var x = Math.round(spacing * (i + 1));
      var color = getStatusColor(b.status);
      var lineDepth = Math.min(180, 40 + b.depthM * 8);
      var bottomY = waterY + lineDepth;
      parts.push('<line x1="' + x + '" y1="' + (waterY - 10) + '" x2="' + x + '" y2="' + bottomY + '" stroke="#C2A878" stroke-width="2"/>');
      parts.push('<path d="M ' + (x - 10) + ' ' + bottomY + ' L ' + x + ' ' + (bottomY - 10) + ' L ' + (x + 10) + ' ' + bottomY + ' Z" fill="#8a7a5a"/>');
      var count = Math.max(1, Math.min(b.lineCount, 10));
      var spread = 36;
      for (var s = 0; s < count; s++) {
        var lx = x - spread / 2 + (spread * (s + 0.5)) / count;
        var ly1 = waterY + 30 + (s % 3) * 18;
        var ly2 = ly1 + 28 + (s % 2) * 10;
        parts.push('<line x1="' + lx + '" y1="' + ly1 + '" x2="' + lx + '" y2="' + ly2 + '" stroke="' + color + '" stroke-width="2" stroke-linecap="round"/>');
        parts.push('<circle cx="' + lx + '" cy="' + ly2 + '" r="2" fill="' + color + '"/>');
      }
      parts.push('<line x1="' + x + '" y1="' + (waterY - 28) + '" x2="' + x + '" y2="' + (waterY - 10) + '" stroke="#5a4a3a" stroke-width="2"/>');
      parts.push('<path d="M ' + (x - 14) + ' ' + (waterY - 10) + ' L ' + (x - 8) + ' ' + (waterY - 28) + ' L ' + (x + 8) + ' ' + (waterY - 28) + ' L ' + (x + 14) + ' ' + (waterY - 10) + ' Z" fill="#F2C230" stroke="#14211B" stroke-width="1"/>');
      parts.push('<circle cx="' + x + '" cy="' + (waterY - 32) + '" r="3" fill="#F2C230" stroke="#14211B" stroke-width="1"/>');
      parts.push('<text x="' + x + '" y="' + (height - 8) + '" text-anchor="middle" font-size="11" fill="#F1F7F5" font-family="Georgia,serif">' + escapeHtml(b.label) + '</text>');
    });

    var statuses = ['Seeded', 'Growing', 'Ready', 'Fallow'];
    statuses.forEach(function (s, i) {
      var lx = 12 + i * 95;
      parts.push('<rect x="' + lx + '" y="' + (waterY + 8) + '" width="10" height="10" fill="' + getStatusColor(s) + '" rx="2"/>');
      parts.push('<text x="' + (lx + 14) + '" y="' + (waterY + 17) + '" font-size="10" fill="#F1F7F5" font-family="Georgia,serif">' + s + '</text>');
    });

    parts.push('</svg>');
    container.innerHTML = parts.join('');
  };

  Kelpline.renderBoard = function (filterStatus, inspections) {
    var container = document.getElementById('buoy-board');
    if (!container) return;
    var list = Array.isArray(inspections) ? inspections : Kelpline.loadInspections();
    var latest = Kelpline.latestBladeByBuoy(list);
    var buoys = Kelpline.BUOYS.filter(function (b) {
      return !filterStatus || filterStatus === 'all' || b.status === filterStatus;
    });
    if (buoys.length === 0) {
      container.innerHTML = '<p class="empty-state">No buoys match this status filter. Choose another status to see the board.</p>';
      return;
    }
    container.innerHTML = buoys.map(function (b) {
      var blade = latest[b.id];
      var bladeText = (typeof blade === 'number' && Number.isFinite(blade)) ? (Kelpline.formatKg(blade).replace(/\.0$/, '') + ' cm') : 'No inspection yet';
      var statusClass = 'status-' + b.status.toLowerCase();
      return '<article class="buoy-card" data-buoy-id="' + escapeHtml(b.id) + '">' +
        '<div class="buoy-card-head">' +
          '<h3 class="buoy-name">' + escapeHtml(b.label) + '</h3>' +
          '<span class="status-badge ' + statusClass + '">' + escapeHtml(b.status) + '</span>' +
        '</div>' +
        '<dl class="buoy-meta">' +
          '<div><dt>Mooring depth</dt><dd>' + b.depthM + ' m</dd></div>' +
          '<div><dt>Spore lines</dt><dd>' + b.lineCount + '</dd></div>' +
          '<div><dt>Latest blade length</dt><dd>' + escapeHtml(String(bladeText)) + '</dd></div>' +
        '</dl>' +
      '</article>';
    }).join('');
  };

  Kelpline.renderInspections = function (buoyFilter) {
    var listEl = document.getElementById('inspection-list');
    var totalEl = document.getElementById('inspection-total');
    if (!listEl) return;
    var inspections = Kelpline.loadInspections();
    var filtered = inspections.filter(function (r) {
      return !buoyFilter || buoyFilter === 'all' || r.buoyId === buoyFilter;
    });
    if (totalEl) {
      totalEl.textContent = String(filtered.length) + (filtered.length === 1 ? ' inspection logged' : ' inspections logged');
    }
    if (filtered.length === 0) {
      listEl.innerHTML = '<tr class="empty-row"><td colspan="6">No inspections logged for this filter. Use the form to log the first check.</td></tr>';
      return;
    }
    var rows = filtered.map(function (r) {
      var buoy = Kelpline.BUOYS.find(function (b) { return b.id === r.buoyId; });
      var buoyLabel = buoy ? buoy.label : r.buoyId;
      var notes = r.notes ? escapeHtml(r.notes) : '<span class="muted">None</span>';
      return '<tr data-id="' + escapeHtml(r.id) + '">' +
        '<td>' + escapeHtml(buoyLabel) + '</td>' +
        '<td>' + escapeHtml(r.date) + '</td>' +
        '<td>' + escapeHtml(String(r.bladeCm)) + ' cm</td>' +
        '<td>' + escapeHtml(String(r.tempC)) + ' C</td>' +
        '<td class="notes-cell">' + notes + '</td>' +
        '<td><button type="button" class="btn-delete" data-action="delete-inspection" data-id="' + escapeHtml(r.id) + '" aria-label="Delete inspection for ' + escapeHtml(buoyLabel) + ' on ' + escapeHtml(r.date) + '">Delete</button></td>' +
      '</tr>';
    });
    listEl.innerHTML = rows.reverse().join('');
  };

  Kelpline.renderHarvest = function () {
    var buoySel = document.getElementById('harvest-buoy');
    var yieldInput = document.getElementById('harvest-yield');
    var lengthInput = document.getElementById('harvest-length');
    var resultEl = document.getElementById('harvest-result');
    if (!buoySel || !yieldInput || !lengthInput || !resultEl) return;
    var buoyId = buoySel.value;
    var buoy = Kelpline.BUOYS.find(function (b) { return b.id === buoyId; });
    if (!buoy) {
      resultEl.textContent = 'Select a buoy to estimate harvest.';
      resultEl.className = 'harvest-result';
      return;
    }
    var yieldVal = yieldInput.value;
    var lengthVal = lengthInput.value;
    if (yieldVal === '' || lengthVal === '') {
      resultEl.textContent = 'Enter yield and line length to see an estimate.';
      resultEl.className = 'harvest-result';
      return;
    }
    var yieldNum = Number(yieldVal);
    var lengthNum = Number(lengthVal);
    if (!Number.isFinite(yieldNum) || yieldNum < 0.1 || yieldNum > 20) {
      resultEl.textContent = 'Enter a yield between 0.1 and 20 kg per metre.';
      resultEl.className = 'harvest-result is-error';
      return;
    }
    if (!Number.isFinite(lengthNum) || lengthNum <= 0 || lengthNum > 500) {
      resultEl.textContent = 'Enter a line length greater than 0 metres.';
      resultEl.className = 'harvest-result is-error';
      return;
    }
    var kg = Kelpline.estimateHarvestKg(yieldNum, lengthNum, buoy.lineCount);
    resultEl.textContent = 'Estimated harvest: ' + Kelpline.formatKg(kg) + ' kg (' + Kelpline.formatKg(yieldNum) + ' kg/m x ' + Kelpline.formatKg(lengthNum) + ' m x ' + buoy.lineCount + ' lines).';
    resultEl.className = 'harvest-result is-ready';
  };

  function hasOption(sel, val) {
    if (!sel || !sel.options) return false;
    for (var i = 0; i < sel.options.length; i++) {
      if (sel.options[i].value === val) return true;
    }
    return false;
  }

  Kelpline.init = function () {
    var statusFilter = document.getElementById('status-filter');
    var buoyFilter = document.getElementById('buoy-filter');
    var form = document.getElementById('inspection-form');
    var inspList = document.getElementById('inspection-list');
    var harvestBuoy = document.getElementById('harvest-buoy');
    var harvestYield = document.getElementById('harvest-yield');
    var harvestLength = document.getElementById('harvest-length');
    var inspBuoy = document.getElementById('insp-buoy');

    function getStatus() {
      return statusFilter ? statusFilter.value : 'all';
    }
    function getBuoyFilterValue() {
      return buoyFilter ? buoyFilter.value : 'all';
    }
    function renderAll() {
      var inspections = Kelpline.loadInspections();
      Kelpline.renderSvg(getStatus());
      Kelpline.renderBoard(getStatus(), inspections);
      Kelpline.renderInspections(getBuoyFilterValue());
    }

    function populateBuoySelects() {
      if (inspBuoy) {
        var cur = inspBuoy.value;
        var html = '<option value="">Select a buoy</option>';
        Kelpline.BUOYS.forEach(function (b) {
          html += '<option value="' + escapeHtml(b.id) + '">' + escapeHtml(b.label) + '</option>';
        });
        inspBuoy.innerHTML = html;
        if (cur && hasOption(inspBuoy, cur)) inspBuoy.value = cur;
      }
      if (buoyFilter) {
        var cur2 = buoyFilter.value;
        var html2 = '<option value="all">All buoys</option>';
        Kelpline.BUOYS.forEach(function (b) {
          html2 += '<option value="' + escapeHtml(b.id) + '">' + escapeHtml(b.label) + '</option>';
        });
        buoyFilter.innerHTML = html2;
        if (cur2 && hasOption(buoyFilter, cur2)) buoyFilter.value = cur2;
      }
      if (harvestBuoy) {
        var cur3 = harvestBuoy.value;
        var html3 = '';
        Kelpline.BUOYS.forEach(function (b) {
          html3 += '<option value="' + escapeHtml(b.id) + '">' + escapeHtml(b.label) + ' (' + b.lineCount + ' lines)</option>';
        });
        harvestBuoy.innerHTML = html3;
        if (cur3 && hasOption(harvestBuoy, cur3)) harvestBuoy.value = cur3;
      }
    }

    function syncHarvestLength() {
      if (!harvestBuoy || !harvestLength) return;
      var buoy = Kelpline.BUOYS.find(function (b) { return b.id === harvestBuoy.value; });
      if (buoy) {
        harvestLength.value = String(buoy.depthM);
      }
    }

    populateBuoySelects();
    syncHarvestLength();

    if (statusFilter) {
      statusFilter.addEventListener('change', function () {
        var inspections = Kelpline.loadInspections();
        Kelpline.renderSvg(getStatus());
        Kelpline.renderBoard(getStatus(), inspections);
      });
    }

    if (buoyFilter) {
      buoyFilter.addEventListener('change', function () {
        Kelpline.renderInspections(getBuoyFilterValue());
      });
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var feedback = document.getElementById('insp-feedback');
        var buoyEl = document.getElementById('insp-buoy');
        var dateEl = document.getElementById('insp-date');
        var bladeEl = document.getElementById('insp-blade');
        var tempEl = document.getElementById('insp-temp');
        var notesEl = document.getElementById('insp-notes');

        var buoyId = buoyEl ? buoyEl.value : '';
        var date = dateEl ? dateEl.value : '';
        var bladeRaw = bladeEl ? bladeEl.value : '';
        var tempRaw = tempEl ? tempEl.value : '';
        var notes = notesEl ? notesEl.value.trim() : '';

        function showError(msg) {
          if (feedback) {
            feedback.textContent = msg;
            feedback.className = 'form-feedback is-error';
          }
        }
        function showOk(msg) {
          if (feedback) {
            feedback.textContent = msg;
            feedback.className = 'form-feedback is-ok';
          }
        }

        if (!buoyId) {
          showError('Select a buoy.');
          if (buoyEl) buoyEl.focus();
          return;
        }
        if (!date) {
          showError('Select an inspection date.');
          if (dateEl) dateEl.focus();
          return;
        }
        var bladeCheck = Kelpline.validateBladeLength(bladeRaw);
        if (!bladeCheck.ok) {
          showError(bladeCheck.message);
          if (bladeEl) bladeEl.focus();
          return;
        }
        var tempCheck = Kelpline.validateTempC(tempRaw);
        if (!tempCheck.ok) {
          showError(tempCheck.message);
          if (tempEl) tempEl.focus();
          return;
        }

        var inspections = Kelpline.loadInspections();
        var entry = {
          id: 'insp-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
          buoyId: buoyId,
          date: date,
          bladeCm: bladeCheck.value,
          tempC: tempCheck.value,
          notes: notes
        };
        inspections.push(entry);
        Kelpline.saveInspections(inspections);

        var buoy = Kelpline.BUOYS.find(function (b) { return b.id === buoyId; });
        showOk('Inspection logged for ' + (buoy ? buoy.label : 'buoy') + '.');
        if (bladeEl) bladeEl.value = '';
        if (tempEl) tempEl.value = '';
        if (notesEl) notesEl.value = '';
        renderAll();
        Kelpline.renderHarvest();
      });
    }

    if (inspList) {
      inspList.addEventListener('click', function (e) {
        var target = e.target;
        var el = (target && target.nodeType === 1) ? target : (target && target.parentElement ? target.parentElement : null);
        var btn = null;
        if (el && el.closest) {
          btn = el.closest('[data-action="delete-inspection"]');
        } else if (el && el.getAttribute && el.getAttribute('data-action') === 'delete-inspection') {
          btn = el;
        }
        if (!btn) return;
        var id = btn.getAttribute('data-id');
        if (!id) return;
        var inspections = Kelpline.loadInspections();
        var next = inspections.filter(function (r) { return r.id !== id; });
        Kelpline.saveInspections(next);
        var feedback = document.getElementById('insp-feedback');
        if (feedback) {
          feedback.textContent = 'Inspection deleted.';
          feedback.className = 'form-feedback is-ok';
        }
        renderAll();
        Kelpline.renderHarvest();
      });
    }

    if (harvestBuoy) {
      harvestBuoy.addEventListener('change', function () {
        syncHarvestLength();
        Kelpline.renderHarvest();
      });
    }
    if (harvestYield) {
      harvestYield.addEventListener('input', function () {
        Kelpline.renderHarvest();
      });
    }
    if (harvestLength) {
      harvestLength.addEventListener('input', function () {
        Kelpline.renderHarvest();
      });
    }

    renderAll();
    Kelpline.renderHarvest();
  };

  root.Kelpline = Kelpline;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Kelpline;
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      Kelpline.init();
    });
  }
})();
