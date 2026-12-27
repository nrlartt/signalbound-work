(function () {
  'use strict';

  function crystalSvg(inner) {
    return '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" focusable="false">' +
      '<g fill="none" stroke="#0E7490" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      inner + '</g></svg>';
  }

  var SHAPES = [
    {
      id: 'stellar-dendrite',
      label: 'Stellar dendrite',
      family: 'branched',
      svg: crystalSvg('<line x1="32" y1="8" x2="32" y2="56"/><line x1="11" y1="20" x2="53" y2="44"/><line x1="11" y1="44" x2="53" y2="20"/><line x1="32" y1="14" x2="26" y2="20"/><line x1="32" y1="14" x2="38" y2="20"/><line x1="32" y1="50" x2="26" y2="44"/><line x1="32" y1="50" x2="38" y2="44"/><line x1="17" y1="23" x2="17" y2="30"/><line x1="17" y1="23" x2="23" y2="23"/><line x1="47" y1="41" x2="47" y2="34"/><line x1="47" y1="41" x2="41" y2="41"/><line x1="17" y1="41" x2="17" y2="34"/><line x1="17" y1="41" x2="23" y2="41"/><line x1="47" y1="23" x2="47" y2="30"/><line x1="47" y1="23" x2="41" y2="23"/><circle cx="32" cy="32" r="2.5"/>')
    },
    {
      id: 'plate',
      label: 'Plate',
      family: 'flat',
      svg: crystalSvg('<polygon points="32,10 50,21 50,43 32,54 14,43 14,21"/><line x1="32" y1="10" x2="32" y2="54"/><line x1="14" y1="21" x2="50" y2="43"/><line x1="50" y1="21" x2="14" y2="43"/><polygon points="32,20 40,25 40,39 32,44 24,39 24,25"/>')
    },
    {
      id: 'column',
      label: 'Column',
      family: 'long',
      svg: crystalSvg('<rect x="24" y="12" width="16" height="40" rx="1.5"/><line x1="24" y1="20" x2="40" y2="20"/><line x1="24" y1="44" x2="40" y2="44"/><line x1="28" y1="12" x2="28" y2="52"/><line x1="36" y1="12" x2="36" y2="52"/>')
    },
    {
      id: 'needle',
      label: 'Needle',
      family: 'long',
      svg: crystalSvg('<polygon points="32,6 36,16 36,48 32,58 28,48 28,16"/><line x1="32" y1="6" x2="32" y2="58"/><line x1="29" y1="11" x2="35" y2="11"/><line x1="29" y1="53" x2="35" y2="53"/>')
    },
    {
      id: 'capped-column',
      label: 'Capped column',
      family: 'long',
      svg: crystalSvg('<rect x="27" y="22" width="10" height="20" rx="1"/><polygon points="32,6 44,14 44,22 20,22 20,14"/><polygon points="20,42 44,42 44,50 32,58 20,50"/><line x1="32" y1="6" x2="32" y2="22"/><line x1="32" y1="42" x2="32" y2="58"/><line x1="27" y1="32" x2="37" y2="32"/>')
    },
    {
      id: 'irregular',
      label: 'Irregular',
      family: 'irregular',
      svg: crystalSvg('<polygon points="20,16 38,10 50,24 44,46 26,54 14,38"/><line x1="20" y1="16" x2="44" y2="46"/><line x1="38" y1="10" x2="26" y2="54"/><line x1="14" y1="38" x2="50" y2="24"/><circle cx="32" cy="32" r="3"/>')
    }
  ];

  var FAMILIES = [
    { id: 'all', label: 'All families' },
    { id: 'branched', label: 'Branched' },
    { id: 'flat', label: 'Flat' },
    { id: 'long', label: 'Long' },
    { id: 'irregular', label: 'Irregular' }
  ];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  function parseNum(value) {
    if (value === '' || value === null || value === undefined) return NaN;
    var n = Number(value);
    return Number.isFinite(n) ? n : NaN;
  }

  function shapeById(id) {
    for (var i = 0; i < SHAPES.length; i++) {
      if (SHAPES[i].id === id) return SHAPES[i];
    }
    return null;
  }

  function familyLabel(id) {
    for (var i = 0; i < FAMILIES.length; i++) {
      if (FAMILIES[i].id === id) return FAMILIES[i].label;
    }
    return id;
  }

  function todayStr() {
    var now = new Date();
    var y = now.getFullYear();
    var m = String(now.getMonth() + 1);
    if (m.length < 2) m = '0' + m;
    var day = String(now.getDate());
    if (day.length < 2) day = '0' + day;
    return y + '-' + m + '-' + day;
  }

  function makeId() {
    return 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function validatePlace(value) {
    var v = String(value === null || value === undefined ? '' : value).trim();
    if (v.length < 2 || v.length > 40) {
      return { ok: false, error: 'Enter a place.' };
    }
    return { ok: true, value: v };
  }

  function validateTemp(value) {
    var raw = String(value === null || value === undefined ? '' : value).trim();
    var n = parseNum(raw);
    if (raw === '' || !Number.isFinite(n) || n < -40 || n > 5) {
      return { ok: false, error: 'Enter -40 to 5 C.' };
    }
    return { ok: true, value: n };
  }

  function validateWidth(value) {
    var raw = String(value === null || value === undefined ? '' : value).trim();
    var n = parseNum(raw);
    if (raw === '' || !Number.isFinite(n) || n < 0.1 || n > 15) {
      return { ok: false, error: 'Enter 0.1 to 15 mm.' };
    }
    return { ok: true, value: n };
  }

  function validateScale(value) {
    var raw = String(value === null || value === undefined ? '' : value).trim();
    var n = parseNum(raw);
    if (raw === '' || !Number.isFinite(n) || n < 1 || n > 100) {
      return { ok: false, error: 'Enter 1 to 100.' };
    }
    return { ok: true, value: n };
  }

  function computeRealWidth(photoMm, scale) {
    return Number(photoMm) / Number(scale);
  }

  function formatMm(value) {
    var n = Number(value);
    if (!Number.isFinite(n)) return '0.00';
    return n.toFixed(2);
  }

  function formatTemp(n) {
    var v = Number(n);
    if (!Number.isFinite(v)) return '';
    var rounded = Math.round(v * 10) / 10;
    var s = String(rounded);
    return s + ' C';
  }

  function isValidSighting(s) {
    return !!s && typeof s === 'object' &&
      typeof s.id === 'string' &&
      typeof s.place === 'string' &&
      typeof s.date === 'string' &&
      typeof s.tempC === 'number' && Number.isFinite(s.tempC) &&
      typeof s.shape === 'string' &&
      typeof s.widthMm === 'number' && Number.isFinite(s.widthMm);
  }

  function mostCommonShape(sightings) {
    if (!sightings || !sightings.length) return null;
    var counts = {};
    for (var i = 0; i < sightings.length; i++) {
      var id = sightings[i] && sightings[i].shape;
      if (typeof id !== 'string') continue;
      counts[id] = (counts[id] || 0) + 1;
    }
    var bestId = null;
    var bestCount = 0;
    for (var j = 0; j < SHAPES.length; j++) {
      var sid = SHAPES[j].id;
      var c = counts[sid] || 0;
      if (c > bestCount) {
        bestCount = c;
        bestId = sid;
      }
    }
    if (!bestId || bestCount === 0) return null;
    var shape = shapeById(bestId);
    return { id: bestId, label: shape ? shape.label : bestId, count: bestCount };
  }

  function createStore(storageKey) {
    var key = storageKey || 'flake.sightings';
    var memory = [];
    var useLS = false;
    try {
      var testKey = '__flake_atlas_test__';
      localStorage.setItem(testKey, '1');
      localStorage.removeItem(testKey);
      useLS = true;
    } catch (e) {
      useLS = false;
    }

    function load() {
      if (useLS) {
        try {
          var raw = localStorage.getItem(key);
          if (!raw) {
            memory = [];
            return memory.slice();
          }
          var parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            var cleaned = [];
            for (var i = 0; i < parsed.length; i++) {
              if (isValidSighting(parsed[i])) cleaned.push(parsed[i]);
            }
            memory = cleaned;
          } else {
            memory = [];
          }
          return memory.slice();
        } catch (err) {
          memory = [];
          return memory.slice();
        }
      }
      return memory.slice();
    }

    function save(list) {
      memory = Array.isArray(list) ? list.slice() : [];
      if (useLS) {
        try {
          localStorage.setItem(key, JSON.stringify(memory));
        } catch (err) {
          // Keep in-memory copy when storage write fails.
        }
      }
    }

    function add(sighting) {
      var list = load();
      list.push(sighting);
      save(list);
      return list.slice();
    }

    function remove(id) {
      var list = load();
      var next = [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].id !== id) next.push(list[i]);
      }
      save(next);
      return next.slice();
    }

    function reset() {
      memory = [];
      if (useLS) {
        try {
          localStorage.setItem(key, JSON.stringify([]));
        } catch (err) {
          // Ignore storage errors and keep memory reset.
        }
      }
    }

    return { load: load, save: save, add: add, remove: remove, reset: reset };
  }

  function setText(d, id, text) {
    var el = d.getElementById(id);
    if (el) el.textContent = text;
  }

  function renderGuide(d, family) {
    var container = d.getElementById('shape-guide');
    if (!container) return;
    container.innerHTML = '';
    var shown = 0;
    for (var i = 0; i < SHAPES.length; i++) {
      var s = SHAPES[i];
      if (family && family !== 'all' && s.family !== family) continue;
      shown += 1;
      var card = d.createElement('article');
      card.className = 'shape-card';
      card.setAttribute('data-shape', s.id);
      card.setAttribute('data-family', s.family);
      card.innerHTML =
        '<div class="shape-art">' + s.svg + '</div>' +
        '<h3 class="shape-name">' + escapeHtml(s.label) + '</h3>' +
        '<p class="shape-family">' + escapeHtml(familyLabel(s.family)) + '</p>';
      container.appendChild(card);
    }
    if (shown === 0) {
      var empty = d.createElement('p');
      empty.className = 'shape-empty';
      empty.textContent = 'No shapes match this family.';
      container.appendChild(empty);
    }
  }

  function populateShapeSelects(d) {
    var shapeSelect = d.getElementById('shape-select');
    if (shapeSelect) {
      shapeSelect.innerHTML = '';
      for (var i = 0; i < SHAPES.length; i++) {
        var opt = d.createElement('option');
        opt.value = SHAPES[i].id;
        opt.textContent = SHAPES[i].label;
        shapeSelect.appendChild(opt);
      }
    }

    var sightingFilter = d.getElementById('sighting-filter');
    if (sightingFilter) {
      var keep = sightingFilter.value || 'all';
      sightingFilter.innerHTML = '';
      var allOpt = d.createElement('option');
      allOpt.value = 'all';
      allOpt.textContent = 'All shapes';
      sightingFilter.appendChild(allOpt);
      for (var j = 0; j < SHAPES.length; j++) {
        var opt2 = d.createElement('option');
        opt2.value = SHAPES[j].id;
        opt2.textContent = SHAPES[j].label;
        sightingFilter.appendChild(opt2);
      }
      sightingFilter.value = keep;
    }

    var familyFilter = d.getElementById('shape-family-filter');
    if (familyFilter) {
      var keepFam = familyFilter.value || 'all';
      familyFilter.innerHTML = '';
      for (var k = 0; k < FAMILIES.length; k++) {
        var opt3 = d.createElement('option');
        opt3.value = FAMILIES[k].id;
        opt3.textContent = FAMILIES[k].label;
        familyFilter.appendChild(opt3);
      }
      familyFilter.value = keepFam;
    }
  }

  function renderList(d, store, shapeFilter) {
    var list = store.load();
    var totalEl = d.getElementById('sighting-total');
    var commonEl = d.getElementById('most-common-shape');
    var listEl = d.getElementById('sighting-list');

    if (totalEl) totalEl.textContent = String(list.length);

    if (commonEl) {
      var common = mostCommonShape(list);
      commonEl.textContent = common ? (common.label + ' (' + common.count + ')') : 'No sightings yet';
    }

    if (!listEl) return;
    listEl.innerHTML = '';

    var filtered = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!shapeFilter || shapeFilter === 'all' || item.shape === shapeFilter) {
        filtered.push(item);
      }
    }

    if (filtered.length === 0) {
      var empty = d.createElement('li');
      empty.className = 'sighting-empty';
      empty.textContent = list.length === 0
        ? 'No sightings logged yet. Record a crystal using the form above.'
        : 'No sightings match this shape filter.';
      listEl.appendChild(empty);
      return;
    }

    for (var j = filtered.length - 1; j >= 0; j--) {
      var s = filtered[j];
      var shape = shapeById(s.shape);
      var li = d.createElement('li');
      li.className = 'sighting-row';
      li.setAttribute('data-id', s.id);
      var dateLabel = s.date ? s.date : 'No date';
      var shapeLabel = shape ? shape.label : s.shape;
      li.innerHTML =
        '<div class="sighting-main">' +
          '<p class="sighting-place">' + escapeHtml(s.place) + '</p>' +
          '<p class="sighting-shape">' + escapeHtml(shapeLabel) + '</p>' +
        '</div>' +
        '<div class="sighting-meta">' +
          '<span class="sighting-date">' + escapeHtml(dateLabel) + '</span>' +
          '<span class="sighting-width">' + escapeHtml(formatMm(s.widthMm)) + ' mm</span>' +
          '<span class="sighting-temp">' + escapeHtml(formatTemp(s.tempC)) + '</span>' +
        '</div>' +
        '<button type="button" class="delete-sighting" data-id="' + escapeAttr(s.id) + '" aria-label="Delete sighting from ' + escapeAttr(s.place) + '">Delete</button>';
      listEl.appendChild(li);
    }
  }

  function setToday(d) {
    var dateEl = d.getElementById('sighting-date');
    if (dateEl && !dateEl.value) {
      dateEl.value = todayStr();
    }
  }

  function clearErrors(d) {
    setText(d, 'place-error', '');
    setText(d, 'temp-error', '');
    setText(d, 'width-error', '');
  }

  function handleSubmit(d, store, shapeFilter) {
    var placeEl = d.getElementById('place');
    var dateEl = d.getElementById('sighting-date');
    var tempEl = d.getElementById('temp-c');
    var shapeEl = d.getElementById('shape-select');
    var widthEl = d.getElementById('width-mm');

    var placeV = validatePlace(placeEl ? placeEl.value : '');
    var tempV = validateTemp(tempEl ? tempEl.value : '');
    var widthV = validateWidth(widthEl ? widthEl.value : '');

    setText(d, 'place-error', placeV.ok ? '' : placeV.error);
    setText(d, 'temp-error', tempV.ok ? '' : tempV.error);
    setText(d, 'width-error', widthV.ok ? '' : widthV.error);

    if (!placeV.ok || !tempV.ok || !widthV.ok) {
      setText(d, 'form-status', 'Please fix the highlighted fields.');
      return;
    }

    var sighting = {
      id: makeId(),
      place: placeV.value,
      date: (dateEl && dateEl.value) ? dateEl.value : todayStr(),
      tempC: tempV.value,
      shape: (shapeEl && shapeEl.value) ? shapeEl.value : 'stellar-dendrite',
      widthMm: widthV.value
    };

    store.add(sighting);

    if (placeEl) placeEl.value = '';
    if (tempEl) tempEl.value = '';
    if (widthEl) widthEl.value = '';
    if (shapeEl) shapeEl.value = 'stellar-dendrite';
    setToday(d);
    clearErrors(d);
    setText(d, 'form-status', 'Sighting logged for ' + sighting.place + '.');
    renderList(d, store, shapeFilter);
  }

  function bindSizeForm(d) {
    var form = d.getElementById('size-form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var photoEl = d.getElementById('photo-width');
      var scaleEl = d.getElementById('scale-factor');
      var resultEl = d.getElementById('size-result');
      var errEl = d.getElementById('size-error');

      var photoRaw = photoEl ? String(photoEl.value).trim() : '';
      var photoN = parseNum(photoRaw);
      var scaleV = validateScale(scaleEl ? scaleEl.value : '');

      if (photoRaw === '' || !Number.isFinite(photoN) || photoN <= 0) {
        if (errEl) errEl.textContent = 'Enter a photo width greater than 0.';
        if (resultEl) resultEl.textContent = '';
        return;
      }
      if (!scaleV.ok) {
        if (errEl) errEl.textContent = scaleV.error;
        if (resultEl) resultEl.textContent = '';
        return;
      }

      if (errEl) errEl.textContent = '';
      var real = computeRealWidth(photoN, scaleV.value);
      if (resultEl) resultEl.textContent = formatMm(real) + ' mm';
    });
  }

  function init(doc) {
    var d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d || !d.getElementById) return;

    var store = createStore('flake.sightings');
    populateShapeSelects(d);
    setToday(d);

    var guideFilter = d.getElementById('shape-family-filter');
    var getGuideFamily = function () { return guideFilter ? guideFilter.value : 'all'; };
    if (guideFilter) {
      guideFilter.addEventListener('change', function () {
        renderGuide(d, getGuideFamily());
      });
    }
    renderGuide(d, getGuideFamily());

    var sightingFilter = d.getElementById('sighting-filter');
    var currentFilter = function () { return sightingFilter ? sightingFilter.value : 'all'; };
    if (sightingFilter) {
      sightingFilter.addEventListener('change', function () {
        renderList(d, store, currentFilter());
      });
    }

    var form = d.getElementById('sighting-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        handleSubmit(d, store, currentFilter());
      });
    }

    var listEl = d.getElementById('sighting-list');
    if (listEl) {
      listEl.addEventListener('click', function (e) {
        var target = e.target;
        var btn = null;
        if (target && target.closest) {
          btn = target.closest('.delete-sighting');
        } else if (target && target.className && String(target.className).indexOf('delete-sighting') !== -1) {
          btn = target;
        }
        if (!btn || !listEl.contains(btn)) return;
        var id = btn.getAttribute('data-id');
        if (!id) return;
        store.remove(id);
        renderList(d, store, currentFilter());
        setText(d, 'form-status', 'Sighting removed.');
      });
    }

    bindSizeForm(d);
    renderList(d, store, currentFilter());
  }

  var api = {
    SHAPES: SHAPES,
    FAMILIES: FAMILIES,
    validatePlace: validatePlace,
    validateTemp: validateTemp,
    validateWidth: validateWidth,
    validateScale: validateScale,
    computeRealWidth: computeRealWidth,
    formatMm: formatMm,
    mostCommonShape: mostCommonShape,
    createStore: createStore,
    init: init
  };

  var root = typeof globalThis !== 'undefined' ? globalThis : this;
  root.FlakeAtlas = api;
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        init(document);
      });
    } else {
      init(document);
    }
  }
})();
