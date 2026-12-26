(function () {
  'use strict';

  var STORAGE_KEY = 'cipherwave.receptions';

  var SCHEDULES = [
    { label: 'Station K-12', frequencyKHz: 4625, weekdayUTC: 0, timeUTC: '02:00', mode: 'voice' },
    { label: 'Echo V-7', frequencyKHz: 5898, weekdayUTC: 1, timeUTC: '21:30', mode: 'morse' },
    { label: 'Pipline-9', frequencyKHz: 7039, weekdayUTC: 2, timeUTC: '00:15', mode: 'morse' },
    { label: 'Amber Gate', frequencyKHz: 8992, weekdayUTC: 3, timeUTC: '18:00', mode: 'voice' },
    { label: 'North Relay', frequencyKHz: 11175, weekdayUTC: 4, timeUTC: '03:45', mode: 'voice' },
    { label: 'Static M-4', frequencyKHz: 13370, weekdayUTC: 5, timeUTC: '22:10', mode: 'morse' }
  ];

  var _doc = null;

  function getDoc(rootDocument) {
    if (rootDocument && rootDocument.getElementById) return rootDocument;
    if (_doc && _doc.getElementById) return _doc;
    if (typeof document !== 'undefined' && document.getElementById) return document;
    return null;
  }

  function getStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    } catch (e) {}
    try {
      if (typeof localStorage !== 'undefined') return localStorage;
    } catch (e2) {}
    return null;
  }

  function storageAvailable() {
    var store = getStorage();
    if (!store) return false;
    try {
      var t = '__cw_test__';
      store.setItem(t, '1');
      store.removeItem(t);
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadReceptions() {
    try {
      if (!storageAvailable()) return [];
      var store = getStorage();
      var raw = store.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (r) {
        return r && typeof r === 'object' && !Array.isArray(r);
      }).map(function (r) {
        return {
          id: String(r.id || ''),
          station: String(r.station || ''),
          frequency: Number(r.frequency),
          strength: Number(r.strength),
          groups: Number(r.groups),
          notes: String(r.notes || ''),
          createdAt: String(r.createdAt || '')
        };
      });
    } catch (e) {
      return [];
    }
  }

  function saveReceptions(list) {
    try {
      if (!storageAvailable()) return;
      var store = getStorage();
      store.setItem(STORAGE_KEY, JSON.stringify(Array.isArray(list) ? list : []));
    } catch (e) {
      // no-op when storage is unavailable
    }
  }

  function isDueToday(weekdayUTC, now) {
    var d = now instanceof Date ? now : new Date();
    return d.getUTCDay() === Number(weekdayUTC);
  }

  function validateReception(input) {
    var src = input && typeof input === 'object' ? input : {};
    var station = String(src.station == null ? '' : src.station).trim();
    if (station.length < 2 || station.length > 30) {
      return { ok: false, error: 'Enter a station label.' };
    }

    var freqRaw = src.frequency;
    var freqStr = String(freqRaw == null ? '' : freqRaw).trim();
    if (freqStr === '') {
      return { ok: false, error: 'Enter 3000 to 30000 kHz.' };
    }
    var freq = Number(freqStr);
    if (!Number.isFinite(freq) || freq < 3000 || freq > 30000) {
      return { ok: false, error: 'Enter 3000 to 30000 kHz.' };
    }

    var strengthRaw = String(src.strength == null ? '' : src.strength).trim();
    var strength = Number(strengthRaw);
    if (strengthRaw === '' || !Number.isInteger(strength) || strength < 1 || strength > 5) {
      return { ok: false, error: 'Enter signal strength from 1 to 5.' };
    }

    var groupsRaw = String(src.groups == null ? '' : src.groups).trim();
    var groups = Number(groupsRaw);
    if (groupsRaw === '' || !Number.isInteger(groups) || groups < 1 || groups > 200) {
      return { ok: false, error: 'Enter 1 to 200 groups.' };
    }

    var notes = String(src.notes == null ? '' : src.notes).trim();
    if (notes.length > 200) notes = notes.slice(0, 200);

    return {
      ok: true,
      value: {
        id: String(src.id || ('r_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8))),
        station: station,
        frequency: freq,
        strength: strength,
        groups: groups,
        notes: notes,
        createdAt: String(src.createdAt || new Date().toISOString())
      }
    };
  }

  function shiftDigit(digitChar, key) {
    var ch = String(digitChar);
    var code = ch.charCodeAt(0);
    if (code < 48 || code > 57) return ch;
    var d = code - 48;
    var k = Number(key);
    if (!Number.isFinite(k)) k = 0;
    k = ((Math.trunc(k) % 10) + 10) % 10;
    return String((d - k + 10) % 10);
  }

  function digitPairToChar(pair) {
    var p = String(pair);
    if (p === '00') return ' ';
    if (!/^[0-9]{2}$/.test(p)) return '?';
    var n = Number(p);
    if (n >= 1 && n <= 26) {
      return String.fromCharCode(64 + n);
    }
    return '?';
  }

  function decodeGroups(input, key) {
    var raw = String(input == null ? '' : input);
    if (!/^[0-9 ]*$/.test(raw)) {
      return { ok: false, error: 'Use digits and spaces only.' };
    }
    var keyStr = String(key == null ? '' : key).trim();
    if (keyStr === '' || !/^-?[0-9]+$/.test(keyStr)) {
      return { ok: false, error: 'Use digits and spaces only.' };
    }
    var k = Number(keyStr);
    if (!Number.isInteger(k) || k < 0 || k > 9) {
      return { ok: false, error: 'Use digits and spaces only.' };
    }

    var digits = raw.replace(/ /g, '');
    if (digits.length === 0) {
      return { ok: true, output: '' };
    }

    var shifted = '';
    for (var i = 0; i < digits.length; i++) {
      shifted += shiftDigit(digits.charAt(i), k);
    }

    var out = '';
    for (var j = 0; j < shifted.length; j += 2) {
      if (j + 1 < shifted.length) {
        out += digitPairToChar(shifted.slice(j, j + 2));
      } else {
        out += '?';
      }
    }

    return { ok: true, output: out };
  }

  function escapeText(value) {
    return String(value == null ? '' : value);
  }

  function renderDial(dial, doc) {
    var min = 3000;
    var max = 15000;
    var w = 600;
    var h = 96;
    var padL = 34;
    var padR = 34;
    var inner = w - padL - padR;
    var ns = 'http://www.w3.org/2000/svg';

    function xFor(khz) {
      return padL + ((khz - min) / (max - min)) * inner;
    }

    while (dial.firstChild) {
      dial.removeChild(dial.firstChild);
    }

    dial.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    dial.setAttribute('xmlns', ns);
    dial.setAttribute('role', 'img');
    dial.setAttribute('aria-label', 'Frequency dial showing schedule slots from 3000 to 15000 kilohertz');

    var bg = doc.createElementNS(ns, 'rect');
    bg.setAttribute('x', '0');
    bg.setAttribute('y', '0');
    bg.setAttribute('width', String(w));
    bg.setAttribute('height', String(h));
    bg.setAttribute('rx', '8');
    bg.setAttribute('fill', '#171310');
    dial.appendChild(bg);

    var frame = doc.createElementNS(ns, 'rect');
    frame.setAttribute('x', '6');
    frame.setAttribute('y', '6');
    frame.setAttribute('width', String(w - 12));
    frame.setAttribute('height', String(h - 12));
    frame.setAttribute('rx', '6');
    frame.setAttribute('fill', 'none');
    frame.setAttribute('stroke', '#3F2E23');
    frame.setAttribute('stroke-width', '2');
    dial.appendChild(frame);

    var base = doc.createElementNS(ns, 'line');
    base.setAttribute('x1', String(padL));
    base.setAttribute('x2', String(w - padR));
    base.setAttribute('y1', '58');
    base.setAttribute('y2', '58');
    base.setAttribute('stroke', '#86EFAC');
    base.setAttribute('stroke-width', '2');
    dial.appendChild(base);

    for (var t = min; t <= max; t += 1000) {
      var tx = xFor(t);
      var major = (t % 3000 === 0);
      var tick = doc.createElementNS(ns, 'line');
      tick.setAttribute('x1', String(tx));
      tick.setAttribute('x2', String(tx));
      tick.setAttribute('y1', major ? '42' : '48');
      tick.setAttribute('y2', '68');
      tick.setAttribute('stroke', major ? '#F3F4F6' : '#9CA3AF');
      tick.setAttribute('stroke-width', major ? '2' : '1');
      dial.appendChild(tick);

      if (major) {
        var label = doc.createElementNS(ns, 'text');
        label.setAttribute('x', String(tx));
        label.setAttribute('y', '84');
        label.setAttribute('text-anchor', 'middle');
        label.setAttribute('fill', '#F3F4F6');
        label.setAttribute('font-size', '10');
        label.setAttribute('font-family', 'monospace');
        label.textContent = String(t);
        dial.appendChild(label);
      }
    }

    SCHEDULES.forEach(function (slot) {
      var freq = Number(slot.frequencyKHz);
      if (!Number.isFinite(freq) || freq < min || freq > max) return;
      var mx = xFor(freq);
      var stem = doc.createElementNS(ns, 'line');
      stem.setAttribute('x1', String(mx));
      stem.setAttribute('x2', String(mx));
      stem.setAttribute('y1', '28');
      stem.setAttribute('y2', '52');
      stem.setAttribute('stroke', '#FBBF24');
      stem.setAttribute('stroke-width', '1.5');
      dial.appendChild(stem);

      var marker = doc.createElementNS(ns, 'circle');
      marker.setAttribute('cx', String(mx));
      marker.setAttribute('cy', '58');
      marker.setAttribute('r', '4.5');
      marker.setAttribute('fill', '#FBBF24');
      marker.setAttribute('stroke', '#0E1116');
      marker.setAttribute('stroke-width', '1');
      dial.appendChild(marker);

      var ml = doc.createElementNS(ns, 'text');
      ml.setAttribute('x', String(mx));
      ml.setAttribute('y', '22');
      ml.setAttribute('text-anchor', 'middle');
      ml.setAttribute('fill', '#FBBF24');
      ml.setAttribute('font-size', '9');
      ml.setAttribute('font-family', 'monospace');
      ml.textContent = String(slot.label);
      dial.appendChild(ml);
    });
  }

  function renderScheduleBoard(now) {
    var doc = getDoc();
    if (!doc) return;
    var board = doc.getElementById('schedule-board');
    var dial = doc.getElementById('dial-strip');
    var d = now instanceof Date ? now : new Date();
    var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    if (board) {
      board.innerHTML = '';
      SCHEDULES.forEach(function (slot) {
        var due = isDueToday(slot.weekdayUTC, d);
        var card = doc.createElement('article');
        card.className = 'cw-slot' + (due ? ' cw-slot-due' : '');

        var top = doc.createElement('div');
        top.className = 'cw-slot-top';

        var name = doc.createElement('h3');
        name.className = 'cw-slot-name';
        name.textContent = escapeText(slot.label);
        top.appendChild(name);

        if (due) {
          var badge = doc.createElement('span');
          badge.className = 'cw-due';
          badge.textContent = 'Due today';
          top.appendChild(badge);
        }

        card.appendChild(top);

        var meta = doc.createElement('p');
        meta.className = 'cw-slot-meta';
        var modeLabel = slot.mode === 'morse' ? 'Morse' : 'Voice';
        var dayLabel = days[Number(slot.weekdayUTC)] || 'UTC';
        meta.textContent = String(slot.frequencyKHz) + ' kHz · ' + dayLabel + ' ' + String(slot.timeUTC) + ' UTC · ' + modeLabel;
        card.appendChild(meta);

        board.appendChild(card);
      });
    }

    if (dial && typeof dial.setAttribute === 'function') {
      try {
        renderDial(dial, doc);
      } catch (e) {
        // Keep the page usable if SVG APIs are unavailable.
      }
    }
  }

  function renderReceptions(filter) {
    var doc = getDoc();
    if (!doc) return;
    var listEl = doc.getElementById('reception-list');
    var countEl = doc.getElementById('total-count');
    if (!listEl) return;

    var items = loadReceptions();
    var q = String(filter == null ? '' : filter).trim().toLowerCase();
    var shown = q ? items.filter(function (r) {
      return String(r.station || '').toLowerCase().indexOf(q) !== -1;
    }) : items;

    listEl.innerHTML = '';

    if (shown.length === 0) {
      var empty = doc.createElement('li');
      empty.className = 'cw-empty';
      empty.textContent = q ? 'No receptions match this station filter.' : 'No receptions logged yet. Record a reception to start your log.';
      listEl.appendChild(empty);
    } else {
      shown.forEach(function (r) {
        var li = doc.createElement('li');
        li.className = 'cw-reception';

        var main = doc.createElement('div');
        main.className = 'cw-reception-main';

        var title = doc.createElement('div');
        title.className = 'cw-reception-title';
        title.textContent = String(r.station || 'Unknown station') + ' — ' + String(r.frequency || '') + ' kHz';

        var meta = doc.createElement('div');
        meta.className = 'cw-reception-meta';
        var parts = [];
        parts.push('Strength ' + String(r.strength || '') + '/5');
        parts.push(String(r.groups || '') + ' groups');
        if (r.notes) parts.push(String(r.notes));
        meta.textContent = parts.join(' · ');

        main.appendChild(title);
        main.appendChild(meta);

        var del = doc.createElement('button');
        del.type = 'button';
        del.className = 'cw-delete';
        del.setAttribute('data-action', 'delete-reception');
        del.setAttribute('data-id', String(r.id || ''));
        del.setAttribute('aria-label', 'Delete reception ' + String(r.station || 'entry'));
        del.textContent = 'Delete';

        li.appendChild(main);
        li.appendChild(del);
        listEl.appendChild(li);
      });
    }

    if (countEl) {
      var total = items.length;
      countEl.textContent = total + (total === 1 ? ' reception logged' : ' receptions logged');
    }
  }

  function init(rootDocument) {
    var doc = getDoc(rootDocument);
    if (!doc) return;
    if (doc.__cipherwaveInit) return;
    doc.__cipherwaveInit = true;
    _doc = doc;

    var form = doc.getElementById('reception-form');
    var filterInput = doc.getElementById('station-filter');
    var listEl = doc.getElementById('reception-list');
    var decInput = doc.getElementById('decoder-input');
    var decKey = doc.getElementById('decoder-key');
    var decOutput = doc.getElementById('decoder-output');
    var decError = doc.getElementById('decoder-error');
    var formError = doc.getElementById('form-error');
    var decBtn = doc.getElementById('decoder-run');
    var clearDecoderBtn = doc.getElementById('decoder-clear');

    function showFormError(msg) {
      if (!formError) return;
      formError.textContent = msg || '';
      if (typeof formError.hidden === 'boolean') {
        formError.hidden = !msg;
      }
    }

    function showDecError(msg) {
      if (!decError) return;
      decError.textContent = msg || '';
      if (typeof decError.hidden === 'boolean') {
        decError.hidden = !msg;
      }
    }

    if (form && typeof form.addEventListener === 'function') {
      form.addEventListener('submit', function (e) {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        showFormError('');

        var stationEl = doc.getElementById('station-input');
        var freqEl = doc.getElementById('frequency-input');
        var strengthEl = doc.getElementById('strength-input');
        var groupsEl = doc.getElementById('groups-input');
        var notesEl = doc.getElementById('notes-input');

        var result = validateReception({
          station: stationEl ? stationEl.value : '',
          frequency: freqEl ? freqEl.value : '',
          strength: strengthEl ? strengthEl.value : '',
          groups: groupsEl ? groupsEl.value : '',
          notes: notesEl ? notesEl.value : ''
        });

        if (!result.ok) {
          showFormError(result.error);
          return;
        }

        var items = loadReceptions();
        items.unshift(result.value);
        saveReceptions(items);

        if (typeof form.reset === 'function') {
          form.reset();
        }
        var currentFilter = filterInput ? filterInput.value : '';
        renderReceptions(currentFilter);
        if (stationEl && typeof stationEl.focus === 'function') {
          stationEl.focus();
        }
      });
    }

    if (listEl && typeof listEl.addEventListener === 'function') {
      listEl.addEventListener('click', function (e) {
        var target = e ? e.target : null;
        if (!target) return;
        var btn = null;
        if (target.closest) {
          btn = target.closest('[data-action="delete-reception"]');
        } else if (target.getAttribute && target.getAttribute('data-action') === 'delete-reception') {
          btn = target;
        }
        if (!btn) return;
        var id = btn.getAttribute ? btn.getAttribute('data-id') : '';
        if (!id) return;
        var items = loadReceptions();
        var next = items.filter(function (r) { return String(r.id) !== String(id); });
        if (next.length !== items.length) {
          saveReceptions(next);
          renderReceptions(filterInput ? filterInput.value : '');
        }
      });
    }

    if (filterInput && typeof filterInput.addEventListener === 'function') {
      filterInput.addEventListener('input', function () {
        renderReceptions(filterInput.value);
      });
    }

    function runDecode() {
      if (!decOutput) return;
      showDecError('');
      var raw = decInput ? decInput.value : '';
      var key = decKey ? decKey.value : '0';
      var res = decodeGroups(raw, key);
      if (!res.ok) {
        showDecError(res.error);
        decOutput.textContent = '';
        return;
      }
      decOutput.textContent = res.output;
    }

    if (decInput && typeof decInput.addEventListener === 'function') {
      decInput.addEventListener('input', runDecode);
    }
    if (decKey && typeof decKey.addEventListener === 'function') {
      decKey.addEventListener('input', runDecode);
      decKey.addEventListener('change', runDecode);
    }
    if (decBtn && typeof decBtn.addEventListener === 'function') {
      decBtn.addEventListener('click', function (e) {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        runDecode();
      });
    }
    if (clearDecoderBtn && typeof clearDecoderBtn.addEventListener === 'function') {
      clearDecoderBtn.addEventListener('click', function (e) {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (decInput) decInput.value = '';
        if (decKey) decKey.value = '0';
        if (decOutput) decOutput.textContent = '';
        showDecError('');
        if (decInput && typeof decInput.focus === 'function') decInput.focus();
      });
    }

    renderScheduleBoard(new Date());
    renderReceptions(filterInput ? filterInput.value : '');
    runDecode();
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    SCHEDULES: SCHEDULES,
    loadReceptions: loadReceptions,
    saveReceptions: saveReceptions,
    isDueToday: isDueToday,
    validateReception: validateReception,
    shiftDigit: shiftDigit,
    digitPairToChar: digitPairToChar,
    decodeGroups: decodeGroups,
    renderScheduleBoard: renderScheduleBoard,
    renderReceptions: renderReceptions,
    init: init
  };

  if (typeof window !== 'undefined') {
    window.Cipherwave = api;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        init(document);
      });
    } else {
      init(document);
    }
  }
})();
