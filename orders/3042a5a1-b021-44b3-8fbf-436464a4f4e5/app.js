(function () {
  'use strict';

  var STORAGE_KEY = 'pufflet.watches';
  var categories = ['fish', 'noFish', 'tookOff', 'enteredBurrow'];
  var counts = { fish: 0, noFish: 0, tookOff: 0, enteredBurrow: 0 };
  var watches = [];
  var memoryWatches = [];
  var sessionStart = null;
  var timerId = null;
  var elapsedSeconds = 0;

  function storageAvailable() {
    try {
      var testKey = '__pufflet_test__';
      localStorage.setItem(testKey, '1');
      localStorage.removeItem(testKey);
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadWatches() {
    if (storageAvailable()) {
      try {
        var raw = localStorage.getItem(STORAGE_KEY);
        var parsed = raw ? JSON.parse(raw) : [];
        watches = Array.isArray(parsed) ? parsed : [];
        return;
      } catch (e) {
        watches = [];
        return;
      }
    }
    watches = memoryWatches.slice();
  }

  function saveWatches() {
    if (storageAvailable()) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(watches));
        return;
      } catch (e) {
        // fall through to memory
      }
    }
    memoryWatches = watches.slice();
  }

  function formatTime(seconds) {
    var total = Math.max(0, Math.floor(seconds));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function updateCounts() {
    categories.forEach(function (cat) {
      var el = document.querySelector('[data-count="' + cat + '"]');
      if (el) el.textContent = String(counts[cat]);
    });
    updateDeliveryRate();
  }

  function updateDeliveryRate() {
    var el = document.getElementById('delivery-rate');
    if (!el) return;
    if (elapsedSeconds < 60) {
      el.textContent = '-';
      return;
    }
    var rate = (counts.fish / elapsedSeconds) * 600;
    el.textContent = rate.toFixed(1);
  }

  function tick() {
    if (sessionStart === null) return;
    elapsedSeconds = Math.floor((Date.now() - sessionStart) / 1000);
    var timer = document.getElementById('session-timer');
    if (timer) timer.textContent = formatTime(elapsedSeconds);
    updateDeliveryRate();
    timerId = setTimeout(tick, 1000);
  }

  function startWatch() {
    if (sessionStart !== null) return;
    sessionStart = Date.now() - (elapsedSeconds * 1000);
    if (elapsedSeconds === 0) {
      var timer = document.getElementById('session-timer');
      if (timer) timer.textContent = '00:00';
    }
    tick();
  }

  function stopWatch() {
    if (sessionStart !== null) {
      elapsedSeconds = Math.floor((Date.now() - sessionStart) / 1000);
    }
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
    sessionStart = null;
    var timer = document.getElementById('session-timer');
    if (timer) timer.textContent = formatTime(elapsedSeconds);
    updateDeliveryRate();
  }

  function resetCounts() {
    categories.forEach(function (cat) { counts[cat] = 0; });
    updateCounts();
  }

  function resetSession() {
    stopWatch();
    elapsedSeconds = 0;
    var timer = document.getElementById('session-timer');
    if (timer) timer.textContent = '00:00';
    resetCounts();
  }

  function handleCountClick(e) {
    var btn = e.target.closest('.count-btn');
    if (!btn) return;
    var cat = btn.getAttribute('data-category');
    var action = btn.getAttribute('data-action');
    if (categories.indexOf(cat) === -1) return;
    if (action === 'increment') {
      counts[cat] += 1;
    } else if (action === 'decrement' && counts[cat] > 0) {
      counts[cat] -= 1;
    }
    updateCounts();
  }

  function totalEvents() {
    return categories.reduce(function (sum, cat) { return sum + counts[cat]; }, 0);
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(String(str)));
    return div.innerHTML;
  }

  function renderTotals(filtered) {
    var totals = document.getElementById('totals');
    if (!totals) return;
    var sum = { fish: 0, noFish: 0, tookOff: 0, enteredBurrow: 0, duration: 0 };
    filtered.forEach(function (w) {
      sum.fish += Number(w.fish) || 0;
      sum.noFish += Number(w.noFish) || 0;
      sum.tookOff += Number(w.tookOff) || 0;
      sum.enteredBurrow += Number(w.enteredBurrow) || 0;
      sum.duration += Number(w.duration) || 0;
    });
    totals.textContent = 'Totals: ' + filtered.length + ' sessions, ' + formatTime(sum.duration) + ', fish ' + sum.fish + ', no fish ' + sum.noFish + ', took off ' + sum.tookOff + ', entered burrow ' + sum.enteredBurrow;
  }

  function renderTable() {
    var tbody = document.getElementById('watches-table');
    if (!tbody) return;
    var filter = document.getElementById('weather-filter');
    var weather = filter ? filter.value : 'all';
    var filtered = [];
    for (var i = 0; i < watches.length; i++) {
      if (weather === 'all' || watches[i].weather === weather) {
        filtered.push({ watch: watches[i], index: i });
      }
    }
    tbody.innerHTML = '';
    filtered.forEach(function (item) {
      var w = item.watch;
      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td>' + escapeHtml(w.point) + '</td>' +
        '<td>' + escapeHtml(w.weather) + '</td>' +
        '<td>' + formatTime(w.duration) + '</td>' +
        '<td>' + (Number(w.fish) || 0) + '</td>' +
        '<td>' + (Number(w.noFish) || 0) + '</td>' +
        '<td>' + (Number(w.tookOff) || 0) + '</td>' +
        '<td>' + (Number(w.enteredBurrow) || 0) + '</td>' +
        '<td><button type="button" class="delete-watch" data-index="' + item.index + '" aria-label="Delete watch for ' + escapeHtml(w.point) + '">Delete</button></td>';
      tbody.appendChild(tr);
    });
    var empty = document.getElementById('empty-state');
    if (empty) empty.hidden = filtered.length !== 0;
    var filteredWatches = filtered.map(function (item) { return item.watch; });
    renderTotals(filteredWatches);
  }

  function finishWatch(e) {
    if (e) e.preventDefault();
    var input = document.getElementById('observation-point');
    var status = document.getElementById('finish-status');
    var point = input ? input.value.trim() : '';
    if (point.length < 2 || point.length > 30) {
      if (status) status.textContent = 'Observation point must be 2-30 characters.';
      return;
    }
    if (totalEvents() === 0) {
      if (status) status.textContent = 'At least one counted event is required.';
      return;
    }
    if (sessionStart !== null) {
      elapsedSeconds = Math.floor((Date.now() - sessionStart) / 1000);
    }
    var weatherEl = document.getElementById('weather');
    var session = {
      point: point,
      weather: weatherEl ? weatherEl.value : 'clear',
      duration: elapsedSeconds,
      fish: counts.fish,
      noFish: counts.noFish,
      tookOff: counts.tookOff,
      enteredBurrow: counts.enteredBurrow
    };
    watches.push(session);
    saveWatches();
    resetSession();
    if (input) input.value = '';
    if (status) status.textContent = 'Watch saved.';
    renderTable();
  }

  function deleteWatch(index) {
    if (index < 0 || index >= watches.length) return;
    watches.splice(index, 1);
    saveWatches();
    renderTable();
  }

  function downloadCsv() {
    var rows = [['Observation point', 'Weather', 'Duration (s)', 'Fish', 'No fish', 'Took off', 'Entered burrow']];
    watches.forEach(function (w) {
      rows.push([w.point, w.weather, w.duration, w.fish, w.noFish, w.tookOff, w.enteredBurrow]);
    });
    var csv = rows.map(function (r) {
      return r.map(function (v) {
        var s = String(v);
        if (s.indexOf(',') !== -1 || s.indexOf('"') !== -1 || s.indexOf('\n') !== -1) {
          s = '"' + s.split('"').join('""') + '"';
        }
        return s;
      }).join(',');
    }).join('\n');
    var blob = new Blob([csv], { type: 'text/csv' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'pufflet-watches.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function init() {
    loadWatches();
    updateCounts();
    var countsEl = document.getElementById('counts');
    if (countsEl) countsEl.addEventListener('click', handleCountClick);
    var startBtn = document.getElementById('start-watch');
    if (startBtn) startBtn.addEventListener('click', startWatch);
    var stopBtn = document.getElementById('stop-watch');
    if (stopBtn) stopBtn.addEventListener('click', stopWatch);
    var form = document.getElementById('finish-form');
    if (form) form.addEventListener('submit', finishWatch);
    var filter = document.getElementById('weather-filter');
    if (filter) filter.addEventListener('change', renderTable);
    var csvBtn = document.getElementById('csv-download');
    if (csvBtn) csvBtn.addEventListener('click', downloadCsv);
    var table = document.getElementById('watches-table');
    if (table) table.addEventListener('click', function (e) {
      var btn = e.target.closest('.delete-watch');
      if (!btn) return;
      var idx = parseInt(btn.getAttribute('data-index'), 10);
      if (isNaN(idx)) return;
      deleteWatch(idx);
    });
    renderTable();
  }

  window.PuffletApp = { init: init };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
