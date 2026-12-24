(function () {
  'use strict';

  var NDL_TABLE = [
    { depth: 6, ndl: 240 },
    { depth: 9, ndl: 205 },
    { depth: 12, ndl: 147 },
    { depth: 15, ndl: 101 },
    { depth: 18, ndl: 72 },
    { depth: 21, ndl: 55 },
    { depth: 24, ndl: 45 },
    { depth: 27, ndl: 38 },
    { depth: 30, ndl: 32 },
    { depth: 33, ndl: 27 },
    { depth: 36, ndl: 24 },
    { depth: 40, ndl: 20 }
  ];

  var GAS_MIXES = [
    { id: 'air', label: 'Air (21% O2)', o2: 21 },
    { id: 'ean32', label: 'EAN32 (32% O2)', o2: 32 },
    { id: 'ean36', label: 'EAN36 (36% O2)', o2: 36 }
  ];

  var STORAGE_KEY = 'divetable.logs';
  var PO2_LIMIT = 1.4;
  var STOP_MINUTES = 3;
  var STOP_DEPTH = 5;

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function mixById(gasId) {
    for (var i = 0; i < GAS_MIXES.length; i++) {
      if (GAS_MIXES[i].id === gasId) return GAS_MIXES[i];
    }
    return GAS_MIXES[0];
  }

  function ndlForDepth(depthMeters) {
    var d = Number(depthMeters);
    if (!isFinite(d)) return 0;
    if (d <= NDL_TABLE[0].depth) return NDL_TABLE[0].ndl;
    var last = NDL_TABLE[NDL_TABLE.length - 1];
    if (d >= last.depth) return last.ndl;
    for (var i = 0; i < NDL_TABLE.length - 1; i++) {
      var a = NDL_TABLE[i];
      var b = NDL_TABLE[i + 1];
      if (d >= a.depth && d <= b.depth) {
        var t = (d - a.depth) / (b.depth - a.depth);
        return Math.round(a.ndl + t * (b.ndl - a.ndl));
      }
    }
    return last.ndl;
  }

  function modForMix(o2Percent) {
    var o2 = Number(o2Percent);
    if (!isFinite(o2) || o2 <= 0) return 0;
    var mod = (PO2_LIMIT / (o2 / 100) - 1) * 10;
    return round1(mod);
  }

  function safetyStop() {
    return { minutes: STOP_MINUTES, depthMeters: STOP_DEPTH };
  }

  function evaluate(input) {
    var data = input || {};
    var errors = {};
    var depth = Number(data.depth);
    var bottomTime = Number(data.bottomTime);
    var surfaceInterval = data.surfaceInterval === undefined || data.surfaceInterval === '' ? 0 : Number(data.surfaceInterval);
    var gas = mixById(data.gasId);

    if (!isFinite(depth) || depth < 6 || depth > 40) {
      errors.depth = 'Enter 6 to 40 metres.';
    }
    if (!isFinite(bottomTime) || bottomTime < 5 || bottomTime > 120) {
      errors.bottomTime = 'Enter 5 to 120 minutes.';
    }
    if (!isFinite(surfaceInterval) || surfaceInterval < 0 || surfaceInterval > 240) {
      errors.surfaceInterval = 'Enter 0 to 240 minutes.';
    }

    var ok = Object.keys(errors).length === 0;
    var ndl = ok ? ndlForDepth(depth) : 0;
    var margin = ok ? ndl - bottomTime : 0;
    var status = 'safe';
    var statusLabel = 'Safe';
    if (ok) {
      if (margin < 0) {
        status = 'exceeds';
        statusLabel = 'Exceeds NDL \u2014 shorten dive';
      } else if (margin <= 5) {
        status = 'near';
        statusLabel = 'Near NDL';
      }
    }

    return {
      ok: ok,
      errors: errors,
      ndl: ndl,
      margin: margin,
      status: status,
      statusLabel: statusLabel,
      mod: modForMix(gas.o2),
      stop: safetyStop()
    };
  }

  function buildProfile(input) {
    var data = input || {};
    var depth = Number(data.depth) || 0;
    var bottomTime = Number(data.bottomTime) || 0;
    var stop = data.stop || safetyStop();
    var points = [];
    var descent = Math.min(2, Math.max(1, depth / 10));
    var ascent = Math.min(3, Math.max(1, depth / 8));
    var t = 0;

    points.push({ t: 0, d: 0 });
    t += descent;
    points.push({ t: round1(t), d: depth });
    t += bottomTime;
    points.push({ t: round1(t), d: depth });

    if (depth > stop.depthMeters) {
      t += ascent;
      points.push({ t: round1(t), d: stop.depthMeters });
      t += stop.minutes;
      points.push({ t: round1(t), d: stop.depthMeters });
    }
    t += ascent;
    points.push({ t: round1(t), d: 0 });

    return {
      points: points,
      maxDepth: depth,
      totalMinutes: round1(t)
    };
  }

  function svgEl(doc, name, attrs) {
    var el = doc.createElementNS('http://www.w3.org/2000/svg', name);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k)) {
          el.setAttribute(k, String(attrs[k]));
        }
      }
    }
    return el;
  }

  function renderSvg(profile, options) {
    var opts = options || {};
    var doc = opts.document || (typeof document !== 'undefined' ? document : null);
    var width = opts.width || 640;
    var height = opts.height || 260;
    var padL = 46;
    var padR = 18;
    var padT = 18;
    var padB = 34;
    var prof = profile || { points: [], maxDepth: 0, totalMinutes: 0 };
    var pts = prof.points || [];
    var maxT = 1;
    var maxD = 1;
    for (var i = 0; i < pts.length; i++) {
      if (pts[i].t > maxT) maxT = pts[i].t;
      if (pts[i].d > maxD) maxD = pts[i].d;
    }
    maxD = Math.max(maxD, 10);

    var plotW = width - padL - padR;
    var plotH = height - padT - padB;

    function x(t) {
      return padL + (t / maxT) * plotW;
    }
    function y(d) {
      return padT + (d / maxD) * plotH;
    }

    var svg = svgEl(doc, 'svg', {
      viewBox: '0 0 ' + width + ' ' + height,
      width: '100%',
      height: String(height),
      role: 'img',
      'aria-label': 'Depth-time dive profile diagram',
      class: 'profile-svg'
    });

    svg.appendChild(svgEl(doc, 'rect', {
      x: 0, y: 0, width: width, height: height, rx: 10, fill: '#0B253A'
    }));

    var gridSteps = 4;
    for (var g = 0; g <= gridSteps; g++) {
      var gy = padT + (g / gridSteps) * plotH;
      svg.appendChild(svgEl(doc, 'line', {
        x1: padL, y1: gy, x2: padL + plotW, y2: gy,
        stroke: '#0E7490', 'stroke-opacity': '0.45', 'stroke-width': '1'
      }));
      var depthLabel = svgEl(doc, 'text', {
        x: padL - 8, y: gy + 4, 'text-anchor': 'end',
        fill: '#F0F9FF', 'font-size': '11'
      });
      depthLabel.textContent = String(Math.round((g / gridSteps) * maxD)) + 'm';
      svg.appendChild(depthLabel);
    }

    var xSteps = 4;
    for (var s = 0; s <= xSteps; s++) {
      var gx = padL + (s / xSteps) * plotW;
      svg.appendChild(svgEl(doc, 'line', {
        x1: gx, y1: padT, x2: gx, y2: padT + plotH,
        stroke: '#0E7490', 'stroke-opacity': '0.3', 'stroke-width': '1'
      }));
      var timeLabel = svgEl(doc, 'text', {
        x: gx, y: height - 12, 'text-anchor': 'middle',
        fill: '#F0F9FF', 'font-size': '11'
      });
      timeLabel.textContent = String(Math.round((s / xSteps) * maxT)) + ' min';
      svg.appendChild(timeLabel);
    }

    if (pts.length > 1) {
      var linePoints = [];
      for (var p = 0; p < pts.length; p++) {
        linePoints.push(round1(x(pts[p].t)) + ',' + round1(y(pts[p].d)));
      }
      svg.appendChild(svgEl(doc, 'polyline', {
        points: linePoints.join(' '),
        fill: 'none',
        stroke: '#F59E0B',
        'stroke-width': '3',
        'stroke-linejoin': 'round',
        'stroke-linecap': 'round'
      }));

      var areaPoints = [padL + ',' + padT];
      for (var a = 0; a < pts.length; a++) {
        areaPoints.push(round1(x(pts[a].t)) + ',' + round1(y(pts[a].d)));
      }
      areaPoints.push(round1(padL + plotW) + ',' + padT);
      svg.appendChild(svgEl(doc, 'polygon', {
        points: areaPoints.join(' '),
        fill: '#0E7490',
        'fill-opacity': '0.35'
      }));

      for (var m = 0; m < pts.length; m++) {
        svg.appendChild(svgEl(doc, 'circle', {
          cx: round1(x(pts[m].t)),
          cy: round1(y(pts[m].d)),
          r: '3.5',
          fill: '#F0F9FF'
        }));
      }
    }

    return svg;
  }

  function storageAvailable() {
    try {
      if (typeof localStorage === 'undefined' || !localStorage) return false;
      var probe = '__divetable_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return true;
    } catch (e) {
      return false;
    }
  }

  function load() {
    if (!storageAvailable()) return [];
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed;
    } catch (e) {
      return [];
    }
  }

  function save(entries) {
    if (!storageAvailable()) return false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries || []));
      return true;
    } catch (e) {
      return false;
    }
  }

  function validate(entry) {
    var data = entry || {};
    var errors = {};
    var site = typeof data.site === 'string' ? data.site.trim() : '';
    var depth = Number(data.depth);
    var duration = Number(data.duration);
    var visibility = Number(data.visibility);

    if (site.length < 2 || site.length > 40) {
      errors.site = 'Site name must be 2 to 40 characters.';
    }
    if (!isFinite(depth) || depth < 6 || depth > 40) {
      errors.depth = 'Enter 6 to 40 metres.';
    }
    if (!isFinite(duration) || duration < 5 || duration > 120) {
      errors.duration = 'Enter 5 to 120 minutes.';
    }
    if (!isFinite(visibility) || visibility < 0 || visibility > 60) {
      errors.visibility = 'Enter 0 to 60 metres.';
    }

    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  function add(entry) {
    var check = validate(entry);
    if (!check.ok) {
      return { ok: false, entries: load(), error: 'Please correct the highlighted fields.' };
    }
    var entries = load();
    var record = {
      id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      site: String(entry.site).trim(),
      depth: Number(entry.depth),
      duration: Number(entry.duration),
      gasId: entry.gasId || 'air',
      visibility: Number(entry.visibility),
      notes: typeof entry.notes === 'string' ? entry.notes.slice(0, 200) : '',
      createdAt: new Date().toISOString()
    };
    entries.unshift(record);
    var saved = save(entries);
    if (!saved) {
      return { ok: false, entries: entries, error: 'Storage is unavailable in this browser.' };
    }
    return { ok: true, entries: entries };
  }

  function remove(id) {
    var entries = load();
    var next = [];
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].id !== id) next.push(entries[i]);
    }
    save(next);
    return { ok: true, entries: next };
  }

  function filterByGas(entries, gasId) {
    var list = entries || [];
    if (!gasId) return list.slice();
    var out = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].gasId === gasId) out.push(list[i]);
    }
    return out;
  }

  function totalBottomTime(entries) {
    var list = entries || [];
    var total = 0;
    for (var i = 0; i < list.length; i++) {
      var d = Number(list[i].duration);
      if (isFinite(d)) total += d;
    }
    return total;
  }

  var ui = {
    init: function (rootDocument) {
      var doc = rootDocument || (typeof document !== 'undefined' ? document : null);
      if (!doc) return;

      var calcForm = doc.getElementById('calc-form');
      var logForm = doc.getElementById('log-form');
      var logList = doc.getElementById('log-list');
      var gasFilter = doc.querySelector('[data-role="gas-filter"]');

      function setText(id, value) {
        var el = doc.getElementById(id);
        if (el) el.textContent = value;
      }

      function setFieldError(id, message) {
        var el = doc.getElementById(id);
        if (el) el.textContent = message || '';
      }

      function renderCalc(result) {
        setFieldError('calc-depth-error', result.errors.depth || '');
        setFieldError('calc-time-error', result.errors.bottomTime || '');
        setFieldError('calc-interval-error', result.errors.surfaceInterval || '');

        var statusEl = doc.getElementById('calc-status');
        if (statusEl) {
          statusEl.textContent = result.ok ? result.statusLabel : 'Check the highlighted fields.';
          statusEl.setAttribute('data-status', result.ok ? result.status : 'invalid');
        }
        setText('calc-ndl', result.ok ? String(result.ndl) + ' min' : '\u2014');
        setText('calc-margin', result.ok ? String(result.margin) + ' min' : '\u2014');
        setText('calc-mod', result.mod ? String(result.mod) + ' m' : '\u2014');
        setText('calc-stop', result.stop.minutes + ' min at ' + result.stop.depthMeters + ' m');

        var host = doc.getElementById('profile-host');
        if (host) {
          while (host.firstChild) host.removeChild(host.firstChild);
          if (result.ok) {
            var depth = Number(calcForm.elements.depth.value);
            var time = Number(calcForm.elements.bottomTime.value);
            var profile = buildProfile({ depth: depth, bottomTime: time, stop: result.stop });
            host.appendChild(renderSvg(profile, { document: doc }));
            setText('profile-total', 'Total profile: ' + profile.totalMinutes + ' min, max depth ' + profile.maxDepth + ' m');
          } else {
            setText('profile-total', 'Enter a valid depth and bottom time to draw the profile.');
          }
        }
      }

      if (calcForm) {
        calcForm.addEventListener('submit', function (event) {
          event.preventDefault();
          var depth = calcForm.elements.depth.value;
          var bottomTime = calcForm.elements.bottomTime.value;
          var gasId = calcForm.elements.gasId.value;
          var surfaceInterval = calcForm.elements.surfaceInterval.value;
          var result = evaluate({
            depth: depth === '' ? NaN : Number(depth),
            bottomTime: bottomTime === '' ? NaN : Number(bottomTime),
            gasId: gasId,
            surfaceInterval: surfaceInterval === '' ? 0 : Number(surfaceInterval)
          });
          renderCalc(result);
        });
      }

      function renderLog(entries) {
        var list = entries || [];
        var filterValue = gasFilter ? gasFilter.value : '';
        var visible = filterByGas(list, filterValue || null);

        if (logList) {
          while (logList.firstChild) logList.removeChild(logList.firstChild);
          if (visible.length === 0) {
            var empty = doc.createElement('li');
            empty.className = 'log-empty';
            empty.textContent = list.length === 0
              ? 'No dives logged yet. Add your first dive above.'
              : 'No dives match this gas filter.';
            logList.appendChild(empty);
          } else {
            for (var i = 0; i < visible.length; i++) {
              var e = visible[i];
              var li = doc.createElement('li');
              li.className = 'log-item';

              var head = doc.createElement('div');
              head.className = 'log-head';
              var title = doc.createElement('strong');
              title.textContent = e.site;
              head.appendChild(title);
              var gas = mixById(e.gasId);
              var badge = doc.createElement('span');
              badge.className = 'log-badge';
              badge.textContent = gas.label;
              head.appendChild(badge);
              li.appendChild(head);

              var meta = doc.createElement('p');
              meta.className = 'log-meta';
              meta.textContent = e.depth + ' m \u00b7 ' + e.duration + ' min \u00b7 vis ' + e.visibility + ' m';
              li.appendChild(meta);

              if (e.notes) {
                var notes = doc.createElement('p');
                notes.className = 'log-notes';
                notes.textContent = e.notes;
                li.appendChild(notes);
              }

              var del = doc.createElement('button');
              del.type = 'button';
              del.className = 'log-delete';
              del.setAttribute('data-action', 'delete');
              del.setAttribute('data-id', e.id);
              del.setAttribute('aria-label', 'Delete dive at ' + e.site);
              del.textContent = 'Delete';
              li.appendChild(del);

              logList.appendChild(li);
            }
          }
        }

        setText('log-total', 'Total bottom time: ' + totalBottomTime(visible) + ' min across ' + visible.length + ' dive' + (visible.length === 1 ? '' : 's'));
      }

      if (logList) {
        logList.addEventListener('click', function (event) {
          var target = event.target;
          while (target && target !== logList && !(target.getAttribute && target.getAttribute('data-action') === 'delete')) {
            target = target.parentNode;
          }
          if (target && target !== logList && target.getAttribute('data-action') === 'delete') {
            var id = target.getAttribute('data-id');
            var res = remove(id);
            renderLog(res.entries);
            setText('log-status', 'Dive removed.');
          }
        });
      }

      if (gasFilter) {
        gasFilter.addEventListener('change', function () {
          renderLog(load());
        });
      }

      if (logForm) {
        logForm.addEventListener('submit', function (event) {
          event.preventDefault();
          var entry = {
            site: logForm.elements.site.value,
            depth: logForm.elements.depth.value === '' ? NaN : Number(logForm.elements.depth.value),
            duration: logForm.elements.duration.value === '' ? NaN : Number(logForm.elements.duration.value),
            gasId: logForm.elements.gasId.value,
            visibility: logForm.elements.visibility.value === '' ? NaN : Number(logForm.elements.visibility.value),
            notes: logForm.elements.notes.value
          };
          var check = validate(entry);
          setFieldError('log-site-error', check.errors.site || '');
          setFieldError('log-depth-error', check.errors.depth || '');
          setFieldError('log-duration-error', check.errors.duration || '');
          setFieldError('log-visibility-error', check.errors.visibility || '');

          if (!check.ok) {
            setText('log-status', 'Please correct the highlighted fields.');
            return;
          }
          var res = add(entry);
          if (!res.ok) {
            setText('log-status', res.error || 'Could not save the dive.');
            return;
          }
          logForm.reset();
          renderLog(res.entries);
          setText('log-status', 'Dive logged at ' + entry.site + '.');
        });
      }

      renderLog(load());
    },
    renderLog: function (entries) {
      if (typeof document === 'undefined') return;
      var logList = document.getElementById('log-list');
      if (!logList) return;
      var gasFilter = document.querySelector('[data-role="gas-filter"]');
      var filterValue = gasFilter ? gasFilter.value : '';
      var visible = filterByGas(entries || [], filterValue || null);
      while (logList.firstChild) logList.removeChild(logList.firstChild);
      if (visible.length === 0) {
        var empty = document.createElement('li');
        empty.className = 'log-empty';
        empty.textContent = 'No dives logged yet.';
        logList.appendChild(empty);
      } else {
        for (var i = 0; i < visible.length; i++) {
          var e = visible[i];
          var li = document.createElement('li');
          li.className = 'log-item';
          var title = document.createElement('strong');
          title.textContent = e.site;
          li.appendChild(title);
          var meta = document.createElement('p');
          meta.className = 'log-meta';
          meta.textContent = e.depth + ' m \u00b7 ' + e.duration + ' min';
          li.appendChild(meta);
          logList.appendChild(li);
        }
      }
      var totalEl = document.getElementById('log-total');
      if (totalEl) {
        totalEl.textContent = 'Total bottom time: ' + totalBottomTime(visible) + ' min across ' + visible.length + ' dive' + (visible.length === 1 ? '' : 's');
      }
    }
  };

  var DiveTable = {
    tables: { NDL_TABLE: NDL_TABLE, GAS_MIXES: GAS_MIXES },
    calc: {
      ndlForDepth: ndlForDepth,
      modForMix: modForMix,
      safetyStop: safetyStop,
      evaluate: evaluate
    },
    profile: {
      buildProfile: buildProfile,
      renderSvg: renderSvg
    },
    log: {
      STORAGE_KEY: STORAGE_KEY,
      load: load,
      save: save,
      add: add,
      remove: remove,
      validate: validate,
      filterByGas: filterByGas,
      totalBottomTime: totalBottomTime
    },
    ui: ui
  };

  if (typeof window !== 'undefined') {
    window.DiveTable = DiveTable;
    if (typeof document !== 'undefined') {
      document.addEventListener('DOMContentLoaded', function () {
        ui.init(document);
      });
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DiveTable;
  }
})();
