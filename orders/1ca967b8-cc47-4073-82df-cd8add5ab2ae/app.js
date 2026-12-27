(function () {
  'use strict';

  var STORAGE_KEYS = {
    stock: 'wardkey.stock',
    pins: 'wardkey.pins',
    orders: 'wardkey.orders'
  };

  var LockData = {
    blanks: [
      { id: 'b1', name: 'Yale 5-pin', profile: 'Y1', pins: 5, stock: 12, material: 'Brass' },
      { id: 'b2', name: 'Yale 6-pin', profile: 'Y1', pins: 6, stock: 8, material: 'Brass' },
      { id: 'b3', name: 'Schlage 5-pin', profile: 'SC1', pins: 5, stock: 10, material: 'Nickel' },
      { id: 'b4', name: 'Schlage 6-pin', profile: 'SC4', pins: 6, stock: 4, material: 'Nickel' },
      { id: 'b5', name: 'Kwikset 5-pin', profile: 'KW1', pins: 5, stock: 15, material: 'Brass' },
      { id: 'b6', name: 'Kwikset 4-pin', profile: 'KW1', pins: 4, stock: 6, material: 'Brass' },
      { id: 'b7', name: 'Master 4-pin', profile: 'M1', pins: 4, stock: 20, material: 'Nickel' },
      { id: 'b8', name: 'Euro 6-pin', profile: 'EU1', pins: 6, stock: 3, material: 'Brass' },
      { id: 'b9', name: 'Mortice 7-pin', profile: 'MT1', pins: 7, stock: 2, material: 'Nickel' },
      { id: 'b10', name: 'Rim 5-pin', profile: 'RM1', pins: 5, stock: 0, material: 'Brass' }
    ],
    cylinders: [
      { id: 'c1', label: 'Front door', blankId: 'b1', pins: 5, status: 'Open' },
      { id: 'c2', label: 'Back gate', blankId: 'b5', pins: 5, status: 'Pinned' },
      { id: 'c3', label: 'Office desk', blankId: 'b3', pins: 5, status: 'Fitted' },
      { id: 'c4', label: 'Store cabinet', blankId: 'b7', pins: 4, status: 'Open' },
      { id: 'c5', label: 'Workshop padlock', blankId: 'b6', pins: 4, status: 'Pinned' },
      { id: 'c6', label: 'Side entry', blankId: 'b2', pins: 6, status: 'Open' }
    ],
    orders: [
      { id: 'o1', customer: 'Ada Morgan', blankId: 'b1', copies: 2, dueDate: '2026-05-10', done: true },
      { id: 'o2', customer: 'Ben Carter', blankId: 'b5', copies: 1, dueDate: '2026-05-20', done: false },
      { id: 'o3', customer: 'City Library', blankId: 'b3', copies: 3, dueDate: '2026-06-15', done: false },
      { id: 'o4', customer: 'Dina Patel', blankId: 'b7', copies: 1, dueDate: '2026-05-01', done: false },
      { id: 'o5', customer: 'Evan Ross', blankId: 'b2', copies: 2, dueDate: '2026-06-30', done: false },
      { id: 'o6', customer: 'Fay Lin', blankId: 'b8', copies: 1, dueDate: '2026-05-25', done: true },
      { id: 'o7', customer: 'Green Cafe', blankId: 'b4', copies: 4, dueDate: '2026-07-05', done: false }
    ]
  };

  function escapeHTML(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&' + 'amp;')
      .replace(/</g, '&' + 'lt;')
      .replace(/>/g, '&' + 'gt;')
      .replace(/"/g, '&' + 'quot;')
      .replace(/'/g, '&#39;');
  }

  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (e) {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Storage may be unavailable; keep the UI usable.
    }
  }

  function getStockMap(blanks) {
    var stored = loadJSON(STORAGE_KEYS.stock, {});
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) stored = {};
    var map = {};
    (blanks || []).forEach(function (b) {
      var has = Object.prototype.hasOwnProperty.call(stored, b.id);
      var v = has ? stored[b.id] : b.stock;
      var n = Number(v);
      if (!isFinite(n) || n < 0) n = 0;
      map[b.id] = Math.floor(n);
    });
    return map;
  }

  function setStock(id, qty) {
    var stored = loadJSON(STORAGE_KEYS.stock, {});
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) stored = {};
    var n = Number(qty);
    if (!isFinite(n) || n < 0) n = 0;
    stored[id] = Math.floor(n);
    saveJSON(STORAGE_KEYS.stock, stored);
    return stored;
  }

  function getPinsMap() {
    var stored = loadJSON(STORAGE_KEYS.pins, {});
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};
    return stored;
  }

  function setPinCode(cylinderId, code) {
    var stored = getPinsMap();
    stored[cylinderId] = String(code);
    saveJSON(STORAGE_KEYS.pins, stored);
    return stored;
  }

  function getOrders(seed) {
    var stored = loadJSON(STORAGE_KEYS.orders, null);
    if (Array.isArray(stored)) return stored;
    return Array.isArray(seed) ? seed.slice() : [];
  }

  function saveOrders(list) {
    var safe = Array.isArray(list) ? list : [];
    saveJSON(STORAGE_KEYS.orders, safe);
    return safe;
  }

  function validatePinCode(code, pinCount) {
    var raw = String(code == null ? '' : code).trim();
    var expected = Number(pinCount);
    if (!Number.isInteger(expected) || expected < 1 || !/^\d+$/.test(raw) || raw.length !== expected) {
      return { ok: false, error: 'Enter one digit per pin.' };
    }
    return { ok: true, value: raw };
  }

  function findBlank(blanks, blankId) {
    var list = blanks || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === blankId) return list[i];
    }
    return null;
  }

  function validateOrder(input, ctx) {
    ctx = ctx || {};
    var stockById = ctx.stockById || {};
    var blanks = ctx.blanks || [];
    var customer = String(input && input.customer != null ? input.customer : '').trim();
    if (customer.length < 2 || customer.length > 40) {
      return { ok: false, error: 'Enter a customer name.' };
    }
    var blankId = String(input && input.blankId != null ? input.blankId : '').trim();
    var blank = findBlank(blanks, blankId);
    if (!blank) {
      return { ok: false, error: 'Choose a key blank.' };
    }
    var stock = Object.prototype.hasOwnProperty.call(stockById, blankId) ? Number(stockById[blankId]) : Number(blank.stock);
    if (!isFinite(stock) || stock <= 0) {
      return { ok: false, error: 'Blank out of stock.' };
    }
    var copiesRaw = String(input && input.copies != null ? input.copies : '').trim();
    if (!/^\d+$/.test(copiesRaw)) {
      return { ok: false, error: 'Copies must be a whole number from 1 to 20.' };
    }
    var copies = Number(copiesRaw);
    if (copies < 1 || copies > 20) {
      return { ok: false, error: 'Copies must be a whole number from 1 to 20.' };
    }
    var dueDate = String(input && input.dueDate != null ? input.dueDate : '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      return { ok: false, error: 'Choose a due date.' };
    }
    return { ok: true, value: { customer: customer, blankId: blankId, copies: copies, dueDate: dueDate } };
  }

  function isOverdue(order, todayISO) {
    if (!order || order.done) return false;
    var due = String(order.dueDate || '').trim();
    var today = String(todayISO || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || !/^\d{4}-\d{2}-\d{2}$/.test(today)) return false;
    return due < today;
  }

  function ordersPerBlank(orders, blanks) {
    var counts = {};
    (orders || []).forEach(function (o) {
      if (!o || !o.blankId) return;
      var id = String(o.blankId);
      counts[id] = (counts[id] || 0) + 1;
    });
    return (blanks || []).map(function (b) {
      return { blankId: b.id, name: b.name, count: counts[b.id] || 0 };
    });
  }

  function keySVG(label) {
    var safeLabel = escapeHTML(label || 'Pinned cylinder key');
    return '<svg class="wk-key-svg" viewBox="0 0 140 56" width="140" height="56" role="img" aria-label="' + safeLabel + '">' +
      '<title>' + safeLabel + '</title>' +
      '<circle cx="24" cy="28" r="16" fill="none" stroke="#C6A15B" stroke-width="4"/>' +
      '<circle cx="24" cy="28" r="6" fill="none" stroke="#C6A15B" stroke-width="2"/>' +
      '<rect x="38" y="23" width="82" height="10" rx="3" fill="#C6A15B"/>' +
      '<rect x="92" y="33" width="8" height="12" rx="1" fill="#C6A15B"/>' +
      '<rect x="106" y="33" width="8" height="9" rx="1" fill="#C6A15B"/>' +
      '<line x1="50" y1="28" x2="72" y2="28" stroke="#1F2937" stroke-width="1.5"/>' +
      '</svg>';
  }

  function pinStackSVG(code, pinCount) {
    var raw = String(code || '');
    var digits = raw.replace(/\D/g, '').split('');
    var n = Number(pinCount) || digits.length || 5;
    if (n < 1) n = 1;
    var w = n * 30 + 24;
    var h = 96;
    var parts = [];
    var label = raw ? 'Pin stack code ' + raw : 'Pin stack not set';
    parts.push('<svg class="wk-pin-svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + Math.min(w, 280) + '" height="' + h + '" role="img" aria-label="' + escapeHTML(label) + '">');
    parts.push('<title>' + escapeHTML(label) + '</title>');
    parts.push('<rect x="6" y="10" width="' + (w - 12) + '" height="72" rx="5" fill="#EFEAE1" stroke="#64748B" stroke-width="2"/>');
    for (var i = 0; i < n; i++) {
      var d = digits[i] ? Number(digits[i]) : 0;
      if (!isFinite(d) || d < 0) d = 0;
      if (d > 9) d = 9;
      var x = 16 + i * 30;
      var pinH = 10 + d * 4;
      var springH = Math.max(8, 54 - pinH);
      parts.push('<rect x="' + x + '" y="14" width="18" height="' + springH + '" fill="#94A3B8" rx="2"/>');
      parts.push('<rect x="' + x + '" y="' + (14 + springH) + '" width="18" height="' + pinH + '" fill="#C6A15B" stroke="#1F2937" stroke-width="1" rx="2"/>');
      parts.push('<text x="' + (x + 9) + '" y="78" text-anchor="middle" font-size="10" fill="#1F2937" font-family="monospace">' + (digits[i] ? escapeHTML(digits[i]) : '-') + '</text>');
    }
    parts.push('<line x1="6" y1="54" x2="' + (w - 6) + '" y2="54" stroke="#B91C1C" stroke-width="1" stroke-dasharray="3 2"/>');
    parts.push('</svg>');
    return parts.join('');
  }

  function ordersChartSVG(rows) {
    var list = Array.isArray(rows) ? rows : [];
    var max = 1;
    list.forEach(function (r) { if (r && r.count > max) max = r.count; });
    var barH = 22;
    var gap = 8;
    var left = 120;
    var width = 280;
    var height = Math.max(40, list.length * (barH + gap) + 16);
    var parts = [];
    parts.push('<svg class="wk-chart-svg" viewBox="0 0 ' + (left + width + 40) + ' ' + height + '" width="100%" height="' + height + '" role="img" aria-label="Orders per blank chart">');
    parts.push('<title>Orders per blank</title>');
    if (list.length === 0) {
      parts.push('<text x="10" y="24" font-size="12" fill="#1F2937">No blank data.</text>');
    }
    list.forEach(function (r, i) {
      var y = 8 + i * (barH + gap);
      var count = r && r.count ? Number(r.count) : 0;
      var w = Math.round((count / max) * width);
      if (count > 0 && w < 2) w = 2;
      parts.push('<text x="' + (left - 8) + '" y="' + (y + 15) + '" text-anchor="end" font-size="11" fill="#1F2937">' + escapeHTML(r.name || '') + '</text>');
      parts.push('<rect x="' + left + '" y="' + y + '" width="' + w + '" height="' + barH + '" rx="3" fill="#166534"/>');
      parts.push('<text x="' + (left + w + 8) + '" y="' + (y + 15) + '" font-size="11" fill="#1F2937">' + count + '</text>');
    });
    parts.push('</svg>');
    return parts.join('');
  }

  function todayISOValue() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    if (m.length < 2) m = '0' + m;
    if (day.length < 2) day = '0' + day;
    return y + '-' + m + '-' + day;
  }

  function getBlankName(blanks, blankId) {
    var b = findBlank(blanks, blankId);
    return b ? b.name : 'Unknown blank';
  }

  function getCylinderStatus(cylinder, pinsMap) {
    if (pinsMap && Object.prototype.hasOwnProperty.call(pinsMap, cylinder.id) && pinsMap[cylinder.id]) {
      return cylinder.status === 'Fitted' ? 'Fitted' : 'Pinned';
    }
    return cylinder.status || 'Open';
  }

  function setStatus(doc, id, message, tone) {
    var el = doc.getElementById(id);
    if (!el) return;
    el.textContent = message || '';
    el.className = 'wk-status' + (tone ? ' wk-status-' + tone : '');
  }

  function init(doc, options) {
    doc = doc || document;
    options = options || {};
    var data = options.data || (typeof window !== 'undefined' && window.LockData) || LockData;
    var blanks = Array.isArray(data.blanks) ? data.blanks : [];
    var cylinders = Array.isArray(data.cylinders) ? data.cylinders : [];
    var seedOrders = Array.isArray(data.orders) ? data.orders : [];
    var todayISO = options.todayISO || todayISOValue();

    var state = {
      active: 'overview',
      material: 'all',
      pinFilter: 'all',
      search: ''
    };

    function currentStockMap() {
      return getStockMap(blanks);
    }
    function currentPinsMap() {
      return getPinsMap();
    }
    function currentOrders() {
      return getOrders(seedOrders);
    }

    function showSection(name) {
      state.active = name;
      var sections = doc.querySelectorAll('[data-section]');
      for (var i = 0; i < sections.length; i++) {
        var sec = sections[i];
        var match = sec.getAttribute('data-section') === name;
        sec.hidden = !match;
        sec.setAttribute('aria-hidden', match ? 'false' : 'true');
      }
      var navButtons = doc.querySelectorAll('[data-nav]');
      for (var j = 0; j < navButtons.length; j++) {
        var btn = navButtons[j];
        var active = btn.getAttribute('data-nav') === name;
        btn.classList.toggle('wk-nav-active', active);
        if (active) {
          btn.setAttribute('aria-current', 'page');
        } else {
          btn.removeAttribute('aria-current');
        }
      }
    }

    function renderOverview() {
      var panel = doc.getElementById('overview-panel');
      if (!panel) return;
      var stockMap = currentStockMap();
      var pinsMap = currentPinsMap();
      var orders = currentOrders();
      var blanksInStock = 0;
      blanks.forEach(function (b) { blanksInStock += Number(stockMap[b.id] || 0); });
      var cylindersWaiting = 0;
      cylinders.forEach(function (c) {
        var status = getCylinderStatus(c, pinsMap);
        if (status === 'Open') cylindersWaiting += 1;
      });
      var openOrders = 0;
      orders.forEach(function (o) { if (!o.done) openOrders += 1; });

      var pinned = null;
      for (var i = 0; i < cylinders.length; i++) {
        var st = getCylinderStatus(cylinders[i], pinsMap);
        if (st === 'Pinned') { pinned = cylinders[i]; break; }
      }
      if (!pinned && cylinders.length > 0) pinned = cylinders[0];
      var pinnedName = pinned ? pinned.label : 'No cylinder';
      var pinnedStatus = pinned ? getCylinderStatus(pinned, pinsMap) : 'None';
      var pinnedCode = pinned && pinsMap[pinned.id] ? String(pinsMap[pinned.id]) : '';

      panel.innerHTML =
        '<div class="wk-stats">' +
          '<article class="wk-stat-card">' +
            '<p class="wk-stat-label">Blanks in stock</p>' +
            '<p class="wk-stat-value" id="stat-blanks-stock">' + blanksInStock + '</p>' +
            '<p class="wk-stat-note">Total key blanks on the bench</p>' +
          '</article>' +
          '<article class="wk-stat-card">' +
            '<p class="wk-stat-label">Cylinders waiting</p>' +
            '<p class="wk-stat-value" id="stat-cylinders-waiting">' + cylindersWaiting + '</p>' +
            '<p class="wk-stat-note">Open cylinders ready for pinning</p>' +
          '</article>' +
          '<article class="wk-stat-card">' +
            '<p class="wk-stat-label">Open orders</p>' +
            '<p class="wk-stat-value" id="stat-open-orders">' + openOrders + '</p>' +
            '<p class="wk-stat-note">Customer orders not marked done</p>' +
          '</article>' +
        '</div>' +
        '<div class="wk-overview-feature">' +
          '<div class="wk-feature-copy">' +
            '<p class="wk-eyebrow">Pinned cylinder</p>' +
            '<h3 class="wk-feature-title">' + escapeHTML(pinnedName) + '</h3>' +
            '<p class="wk-feature-meta">Status: <span class="wk-badge wk-badge-' + escapeHTML(pinnedStatus.toLowerCase()) + '">' + escapeHTML(pinnedStatus) + '</span></p>' +
            '<p class="wk-feature-meta">Pin code: <span class="wk-code">' + (pinnedCode ? escapeHTML(pinnedCode) : 'Not set') + '</span></p>' +
          '</div>' +
          '<div class="wk-feature-art" aria-hidden="false">' + keySVG('Key for ' + pinnedName) + '</div>' +
        '</div>';
    }

    function renderBlanks() {
      var panel = doc.getElementById('blanks-panel');
      if (!panel) return;
      var stockMap = currentStockMap();
      var material = state.material || 'all';
      var pinFilter = state.pinFilter || 'all';
      var search = String(state.search || '').toLowerCase().trim();

      var filtered = blanks.filter(function (b) {
        if (material !== 'all' && b.material !== material) return false;
        if (pinFilter !== 'all' && String(b.pins) !== String(pinFilter)) return false;
        if (search && String(b.name || '').toLowerCase().indexOf(search) === -1) return false;
        return true;
      });

      var pinOptions = [];
      blanks.forEach(function (b) { if (pinOptions.indexOf(b.pins) === -1) pinOptions.push(b.pins); });
      pinOptions.sort(function (a, b) { return a - b; });

      var cards = '';
      if (filtered.length === 0) {
        cards = '<p class="wk-empty">No blanks match the current filters.</p>';
      } else {
        cards = '<div class="wk-card-grid">' + filtered.map(function (b) {
          var stock = Number(stockMap[b.id] || 0);
          var out = stock <= 0;
          return '<article class="wk-card" data-blank-id="' + escapeHTML(b.id) + '">' +
            '<div class="wk-card-top">' +
              '<h3 class="wk-card-title">' + escapeHTML(b.name) + '</h3>' +
              '<span class="wk-chip wk-chip-material">' + escapeHTML(b.material) + '</span>' +
            '</div>' +
            '<p class="wk-card-meta">Profile: <span class="wk-code">' + escapeHTML(b.profile) + '</span></p>' +
            '<p class="wk-card-meta">Pins: ' + escapeHTML(String(b.pins)) + '</p>' +
            '<p class="wk-card-meta">Stock: <strong id="stock-value-' + escapeHTML(b.id) + '">' + stock + '</strong>' + (out ? ' <span class="wk-badge wk-badge-out">Out of stock</span>' : '') + '</p>' +
            '<div class="wk-stock-row">' +
              '<label class="wk-label" for="stock-input-' + escapeHTML(b.id) + '">Adjust stock</label>' +
              '<div class="wk-stock-controls">' +
                '<input class="wk-input wk-input-stock" id="stock-input-' + escapeHTML(b.id) + '" type="number" min="0" step="1" inputmode="numeric" value="' + stock + '" aria-label="Stock for ' + escapeHTML(b.name) + '" />' +
                '<button type="button" class="wk-btn wk-btn-secondary" data-action="adjust-stock" data-id="' + escapeHTML(b.id) + '">Save stock</button>' +
              '</div>' +
            '</div>' +
          '</article>';
        }).join('') + '</div>';
      }

      panel.innerHTML =
        '<div class="wk-panel-header">' +
          '<div>' +
            '<p class="wk-eyebrow">Key blanks</p>' +
            '<h2 class="wk-section-title">Blank rack</h2>' +
            '<p class="wk-section-copy">Filter by material or pin count, search by name, and adjust bench stock. Blanks at zero stock cannot be used for a new order.</p>' +
          '</div>' +
        '</div>' +
        '<div class="wk-filters">' +
          '<div class="wk-filter-group">' +
            '<span class="wk-label" id="material-filter-label">Material</span>' +
            '<div class="wk-chip-row" role="group" aria-labelledby="material-filter-label">' +
              ['all', 'Brass', 'Nickel'].map(function (m) {
                var active = material === m;
                var label = m === 'all' ? 'All' : m;
                return '<button type="button" class="wk-chip-btn' + (active ? ' is-active' : '') + '" data-action="filter-material" data-material="' + escapeHTML(m) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + escapeHTML(label) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="wk-filter-group">' +
            '<label class="wk-label" for="pin-filter">Pin count</label>' +
            '<select class="wk-input" id="pin-filter">' +
              '<option value="all"' + (pinFilter === 'all' ? ' selected' : '') + '>All pin counts</option>' +
              pinOptions.map(function (p) { return '<option value="' + p + '"' + (String(pinFilter) === String(p) ? ' selected' : '') + '>' + p + ' pins</option>'; }).join('') +
            '</select>' +
          '</div>' +
          '<div class="wk-filter-group">' +
            '<label class="wk-label" for="blank-search">Search by name</label>' +
            '<input class="wk-input" id="blank-search" type="search" placeholder="e.g. Yale" value="' + escapeHTML(state.search) + '" />' +
          '</div>' +
        '</div>' +
        '<p id="blanks-status" class="wk-status" role="status" aria-live="polite"></p>' +
        cards;
    }

    function renderCylinders() {
      var panel = doc.getElementById('cylinders-panel');
      if (!panel) return;
      var pinsMap = currentPinsMap();
      var options = cylinders.map(function (c) {
        return '<option value="' + escapeHTML(c.id) + '">' + escapeHTML(c.label) + ' (' + escapeHTML(String(c.pins)) + ' pins)</option>';
      }).join('');

      var rows = cylinders.map(function (c) {
        var status = getCylinderStatus(c, pinsMap);
        var code = pinsMap[c.id] ? String(pinsMap[c.id]) : '';
        return '<article class="wk-card wk-cylinder-card" data-cylinder-id="' + escapeHTML(c.id) + '">' +
          '<div class="wk-card-top">' +
            '<h3 class="wk-card-title">' + escapeHTML(c.label) + '</h3>' +
            '<span class="wk-badge wk-badge-' + escapeHTML(status.toLowerCase()) + '">' + escapeHTML(status) + '</span>' +
          '</div>' +
          '<p class="wk-card-meta">Blank: ' + escapeHTML(getBlankName(blanks, c.blankId)) + '</p>' +
          '<p class="wk-card-meta">Pins: ' + escapeHTML(String(c.pins)) + '</p>' +
          '<p class="wk-card-meta">Code: <span class="wk-code" id="cylinder-code-' + escapeHTML(c.id) + '">' + (code ? escapeHTML(code) : 'Not set') + '</span></p>' +
          '<div class="wk-pin-visual" id="cylinder-visual-' + escapeHTML(c.id) + '">' + pinStackSVG(code, c.pins) + '</div>' +
          '<div class="wk-card-actions">' +
            '<button type="button" class="wk-btn wk-btn-secondary" data-action="mark-pinned" data-id="' + escapeHTML(c.id) + '">Mark pinned</button>' +
            '<button type="button" class="wk-btn wk-btn-secondary" data-action="mark-fitted" data-id="' + escapeHTML(c.id) + '">Mark fitted</button>' +
          '</div>' +
        '</article>';
      }).join('');

      panel.innerHTML =
        '<div class="wk-panel-header">' +
          '<div>' +
            '<p class="wk-eyebrow">Cylinder pinning</p>' +
            '<h2 class="wk-section-title">Pinning bench</h2>' +
            '<p class="wk-section-copy">Set a pin code with one digit per pin. Saved codes stay in browser storage and the pin stack shows the cut depths.</p>' +
          '</div>' +
        '</div>' +
        '<form class="wk-form" id="pin-form" novalidate>' +
          '<div class="wk-form-grid">' +
            '<div class="wk-field">' +
              '<label class="wk-label" for="pin-cylinder">Cylinder</label>' +
              '<select class="wk-input" id="pin-cylinder" name="cylinder">' + options + '</select>' +
            '</div>' +
            '<div class="wk-field">' +
              '<label class="wk-label" for="pin-code">Pin code (one digit per pin)</label>' +
              '<input class="wk-input" id="pin-code" name="code" type="text" inputmode="numeric" autocomplete="off" placeholder="e.g. 35124" />' +
            '</div>' +
          '</div>' +
          '<div class="wk-form-actions">' +
            '<button type="submit" class="wk-btn wk-btn-primary" id="save-pin-btn">Save pin code</button>' +
          '</div>' +
        '</form>' +
        '<p id="cylinders-status" class="wk-status" role="status" aria-live="polite"></p>' +
        '<div class="wk-card-grid">' + rows + '</div>';
    }

    function renderOrders() {
      var panel = doc.getElementById('orders-panel');
      if (!panel) return;
      var stockMap = currentStockMap();
      var orders = currentOrders();
      var blankOptions = blanks.map(function (b) {
        var stock = Number(stockMap[b.id] || 0);
        var suffix = stock <= 0 ? ' (out of stock)' : ' (' + stock + ' in stock)';
        return '<option value="' + escapeHTML(b.id) + '">' + escapeHTML(b.name) + escapeHTML(suffix) + '</option>';
      }).join('');

      var rows = orders.map(function (o) {
        var overdue = isOverdue(o, todayISO);
        var blankName = getBlankName(blanks, o.blankId);
        return '<tr>' +
          '<td>' + escapeHTML(o.id) + '</td>' +
          '<td>' + escapeHTML(o.customer) + '</td>' +
          '<td>' + escapeHTML(blankName) + '</td>' +
          '<td>' + escapeHTML(String(o.copies)) + '</td>' +
          '<td>' + escapeHTML(o.dueDate) + '</td>' +
          '<td>' +
            (o.done ? '<span class="wk-badge wk-badge-done">Done</span>' : '<span class="wk-badge wk-badge-open">Open</span>') +
            (overdue ? ' <span class="wk-badge wk-badge-overdue">Overdue</span>' : '') +
          '</td>' +
          '<td>' +
            (o.done ? '<span class="wk-muted">Completed</span>' : '<button type="button" class="wk-btn wk-btn-small" data-action="mark-done" data-id="' + escapeHTML(o.id) + '">Mark done</button>') +
          '</td>' +
        '</tr>';
      }).join('');

      var chartRows = ordersPerBlank(orders, blanks);

      panel.innerHTML =
        '<div class="wk-panel-header">' +
          '<div>' +
            '<p class="wk-eyebrow">Order book</p>' +
            '<h2 class="wk-section-title">Customer orders</h2>' +
            '<p class="wk-section-copy">Create cutting orders, mark them done, and watch overdue work. New orders cannot use a blank with no stock.</p>' +
          '</div>' +
        '</div>' +
        '<form class="wk-form" id="order-form" novalidate>' +
          '<div class="wk-form-grid wk-form-grid-4">' +
            '<div class="wk-field">' +
              '<label class="wk-label" for="order-customer">Customer name</label>' +
              '<input class="wk-input" id="order-customer" name="customer" type="text" maxlength="40" placeholder="Customer name" />' +
            '</div>' +
            '<div class="wk-field">' +
              '<label class="wk-label" for="order-blank">Key blank</label>' +
              '<select class="wk-input" id="order-blank" name="blank">' + blankOptions + '</select>' +
            '</div>' +
            '<div class="wk-field">' +
              '<label class="wk-label" for="order-copies">Copies</label>' +
              '<input class="wk-input" id="order-copies" name="copies" type="number" min="1" max="20" step="1" inputmode="numeric" value="1" />' +
            '</div>' +
            '<div class="wk-field">' +
              '<label class="wk-label" for="order-due">Due date</label>' +
              '<input class="wk-input" id="order-due" name="dueDate" type="date" />' +
            '</div>' +
          '</div>' +
          '<div class="wk-form-actions">' +
            '<button type="submit" class="wk-btn wk-btn-primary" id="create-order-btn">Create order</button>' +
          '</div>' +
        '</form>' +
        '<p id="orders-status" class="wk-status" role="status" aria-live="polite"></p>' +
        '<div class="wk-table-wrap">' +
          '<table class="wk-table">' +
            '<thead><tr><th>ID</th><th>Customer</th><th>Blank</th><th>Copies</th><th>Due</th><th>Status</th><th>Action</th></tr></thead>' +
            '<tbody id="orders-body">' + (rows || '<tr><td colspan="7">No orders yet.</td></tr>') + '</tbody>' +
          '</table>' +
        '</div>' +
        '<div class="wk-chart-block">' +
          '<h3 class="wk-chart-title">Orders per blank</h3>' +
          '<p class="wk-section-copy">A quick bench view of demand by key blank.</p>' +
          '<div id="orders-chart" class="wk-chart">' + ordersChartSVG(chartRows) + '</div>' +
        '</div>';
    }

    function renderAll() {
      renderOverview();
      renderBlanks();
      renderCylinders();
      renderOrders();
    }

    function handleAction(action, target) {
      if (action === 'adjust-stock') {
        var id = target.getAttribute('data-id');
        var input = doc.getElementById('stock-input-' + id);
        var raw = input ? String(input.value).trim() : '';
        if (!/^\d+$/.test(raw)) {
          setStatus(doc, 'blanks-status', 'Stock must be a whole number of 0 or more.', 'error');
          return;
        }
        var qty = Number(raw);
        setStock(id, qty);
        setStatus(doc, 'blanks-status', 'Stock updated for ' + getBlankName(blanks, id) + '.', 'success');
        renderAll();
        return;
      }

      if (action === 'filter-material') {
        state.material = target.getAttribute('data-material') || 'all';
        renderBlanks();
        return;
      }

      if (action === 'mark-pinned' || action === 'mark-fitted') {
        var cylinderId = target.getAttribute('data-id');
        var pinsMap = currentPinsMap();
        var cyl = null;
        for (var i = 0; i < cylinders.length; i++) {
          if (cylinders[i].id === cylinderId) { cyl = cylinders[i]; break; }
        }
        if (!cyl) return;
        var nextStatus = action === 'mark-fitted' ? 'Fitted' : 'Pinned';
        cyl.status = nextStatus;
        if (!pinsMap[cylinderId]) {
          // Keep existing code if any; no change to wardkey.pins needed.
        }
        setStatus(doc, 'cylinders-status', cyl.label + ' marked as ' + nextStatus + '.', 'success');
        renderOverview();
        renderCylinders();
        return;
      }

      if (action === 'mark-done') {
        var orderId = target.getAttribute('data-id');
        var orders = currentOrders();
        var changed = false;
        for (var k = 0; k < orders.length; k++) {
          if (orders[k] && orders[k].id === orderId) {
            orders[k].done = true;
            changed = true;
            break;
          }
        }
        if (changed) {
          saveOrders(orders);
          setStatus(doc, 'orders-status', 'Order ' + orderId + ' marked as done.', 'success');
          renderOverview();
          renderOrders();
        }
        return;
      }
    }

    function bindEvents() {
      doc.addEventListener('click', function (event) {
        var target = event.target;
        if (!target) return;
        var nav = target.closest ? target.closest('[data-nav]') : null;
        if (nav && doc.contains(nav)) {
          var name = nav.getAttribute('data-nav');
          if (name) {
            showSection(name);
          }
          return;
        }
        var actionEl = target.closest ? target.closest('[data-action]') : null;
        if (actionEl && doc.contains(actionEl)) {
          var action = actionEl.getAttribute('data-action');
          handleAction(action, actionEl);
        }
      });

      doc.addEventListener('input', function (event) {
        var target = event.target;
        if (!target || !target.id) return;
        if (target.id === 'blank-search') {
          state.search = target.value || '';
          renderBlanks();
          var searchInput = doc.getElementById('blank-search');
          if (searchInput) {
            searchInput.focus();
            var val = searchInput.value || '';
            try {
              searchInput.setSelectionRange(val.length, val.length);
            } catch (e) {
              // Some input types may not support selection range.
            }
          }
        }
      });

      doc.addEventListener('change', function (event) {
        var target = event.target;
        if (!target || !target.id) return;
        if (target.id === 'pin-filter') {
          state.pinFilter = target.value || 'all';
          renderBlanks();
        }
      });

      doc.addEventListener('submit', function (event) {
        var target = event.target;
        if (!target || !target.id) return;
        if (target.id === 'pin-form') {
          event.preventDefault();
          var cylinderSelect = doc.getElementById('pin-cylinder');
          var codeInput = doc.getElementById('pin-code');
          var cylinderId = cylinderSelect ? cylinderSelect.value : '';
          var code = codeInput ? codeInput.value : '';
          var cyl = null;
          for (var i = 0; i < cylinders.length; i++) {
            if (cylinders[i].id === cylinderId) { cyl = cylinders[i]; break; }
          }
          if (!cyl) {
            setStatus(doc, 'cylinders-status', 'Choose a cylinder.', 'error');
            return;
          }
          var result = validatePinCode(code, cyl.pins);
          if (!result.ok) {
            setStatus(doc, 'cylinders-status', result.error, 'error');
            return;
          }
          setPinCode(cylinderId, result.value);
          cyl.status = 'Pinned';
          setStatus(doc, 'cylinders-status', 'Pin code saved for ' + cyl.label + '.', 'success');
          renderOverview();
          renderCylinders();
          var newSelect = doc.getElementById('pin-cylinder');
          if (newSelect) newSelect.value = cylinderId;
          return;
        }

        if (target.id === 'order-form') {
          event.preventDefault();
          var customerEl = doc.getElementById('order-customer');
          var blankEl = doc.getElementById('order-blank');
          var copiesEl = doc.getElementById('order-copies');
          var dueEl = doc.getElementById('order-due');
          var input = {
            customer: customerEl ? customerEl.value : '',
            blankId: blankEl ? blankEl.value : '',
            copies: copiesEl ? copiesEl.value : '',
            dueDate: dueEl ? dueEl.value : ''
          };
          var stockById = currentStockMap();
          var check = validateOrder(input, { stockById: stockById, blanks: blanks, todayISO: todayISO });
          if (!check.ok) {
            setStatus(doc, 'orders-status', check.error, 'error');
            return;
          }
          var orders = currentOrders();
          var nextNum = orders.length + 1;
          var id = 'o' + nextNum;
          var exists = {};
          orders.forEach(function (o) { if (o && o.id) exists[o.id] = true; });
          while (exists[id]) { nextNum += 1; id = 'o' + nextNum; }
          orders.push({
            id: id,
            customer: check.value.customer,
            blankId: check.value.blankId,
            copies: check.value.copies,
            dueDate: check.value.dueDate,
            done: false
          });
          saveOrders(orders);
          setStatus(doc, 'orders-status', 'Order ' + id + ' created for ' + check.value.customer + '.', 'success');
          renderOverview();
          renderOrders();
          var nameInput = doc.getElementById('order-customer');
          if (nameInput) nameInput.value = '';
          var copiesInput = doc.getElementById('order-copies');
          if (copiesInput) copiesInput.value = '1';
          var dueInput = doc.getElementById('order-due');
          if (dueInput) dueInput.value = '';
          return;
        }
      });
    }

    renderAll();
    var initial = (doc.body && doc.body.getAttribute('data-page')) || state.active;
    var hasSection = doc.querySelector('[data-section="' + initial + '"]');
    showSection(hasSection ? initial : 'overview');
    bindEvents();
  }

  var Wardkey = {
    storageKeys: STORAGE_KEYS,
    Store: {
      loadJSON: loadJSON,
      saveJSON: saveJSON,
      getStockMap: getStockMap,
      setStock: setStock,
      getPinsMap: getPinsMap,
      setPinCode: setPinCode,
      getOrders: getOrders,
      saveOrders: saveOrders
    },
    validatePinCode: validatePinCode,
    validateOrder: validateOrder,
    isOverdue: isOverdue,
    ordersPerBlank: ordersPerBlank,
    escapeHTML: escapeHTML,
    init: init
  };

  if (typeof window !== 'undefined') {
    window.LockData = LockData;
    window.Wardkey = Wardkey;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LockData: LockData, Wardkey: Wardkey, STORAGE_KEYS: STORAGE_KEYS };
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      Wardkey.init(document);
    });
  }
})();
