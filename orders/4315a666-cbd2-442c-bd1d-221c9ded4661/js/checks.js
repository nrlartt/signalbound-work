(function () {
  'use strict';

  var CHECKS_KEY = 'steamhollow-checks';
  var POOLS_KEY = 'steamhollow-pools';
  var checks = [];

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function getPools() {
    var saved = window.Steamhollow.storage.get(POOLS_KEY);
    if (Array.isArray(saved)) return saved;
    if (window.SpringData && Array.isArray(window.SpringData.pools)) return clone(window.SpringData.pools);
    return [];
  }

  function loadChecks() {
    var saved = window.Steamhollow.storage.get(CHECKS_KEY);
    return Array.isArray(saved) ? saved : [];
  }

  function saveChecks() {
    return window.Steamhollow.storage.set(CHECKS_KEY, checks);
  }

  function poolById(id) {
    return getPools().filter(function (pool) { return pool.id === id; })[0] || null;
  }

  function isFlagged(check) {
    var pool = poolById(check.pool);
    if (!pool) return true;
    return check.temperature < pool.minTemp || check.temperature > pool.maxTemp || check.ph < 6.5 || check.ph > 8.5;
  }

  function validateCheck(data) {
    if (!data.pool || !poolById(data.pool)) return 'Choose a valid pool.';
    if (!data.date) return 'Enter a date.';
    if (!data.time) return 'Enter a time.';
    if (!Number.isFinite(data.temperature) || data.temperature < 0 || data.temperature > 60) return 'Temperature must be from 0 to 60 °C.';
    if (!Number.isFinite(data.ph) || data.ph < 0 || data.ph > 14) return 'pH must be from 0 to 14.';
    return '';
  }

  function populatePools() {
    var pools = getPools();
    ['check-pool', 'chart-pool'].forEach(function (id) {
      var select = document.getElementById(id);
      if (!select) return;
      var previous = select.value;
      select.innerHTML = '';
      pools.forEach(function (pool) {
        var option = document.createElement('option');
        option.value = pool.id;
        option.textContent = pool.name;
        select.appendChild(option);
      });
      if (previous && pools.some(function (pool) { return pool.id === previous; })) select.value = previous;
    });
  }

  function renderChart() {
    var select = document.getElementById('chart-pool');
    var svg = document.getElementById('readings-chart');
    if (!svg) return;
    var poolId = select ? select.value : '';
    var poolChecks = checks.filter(function (check) { return check.pool === poolId; })
      .sort(function (a, b) { return (a.date + 'T' + a.time).localeCompare(b.date + 'T' + b.time); });
    svg.innerHTML = '';
    if (poolChecks.length === 0) {
      window.Steamhollow.status('chart-status', 'No readings for this pool yet.', 'empty');
      return;
    }
    var width = 720, height = 260, padding = 32;
    var min = Math.min.apply(null, poolChecks.map(function (c) { return c.temperature; }));
    var max = Math.max.apply(null, poolChecks.map(function (c) { return c.temperature; }));
    if (min === max) { min -= 1; max += 1; }
    var points = poolChecks.map(function (check, index) {
      var x = padding + (index * (width - padding * 2)) / Math.max(1, poolChecks.length - 1);
      var y = height - padding - ((check.temperature - min) / (max - min)) * (height - padding * 2);
      return x + ',' + y;
    }).join(' ');
    var polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    polyline.setAttribute('points', points);
    polyline.setAttribute('fill', 'none');
    polyline.setAttribute('stroke', '#0F766E');
    polyline.setAttribute('stroke-width', '3');
    svg.appendChild(polyline);
    poolChecks.forEach(function (check, index) {
      var coords = points.split(' ')[index].split(',');
      var circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', coords[0]);
      circle.setAttribute('cy', coords[1]);
      circle.setAttribute('r', '4');
      circle.setAttribute('fill', isFlagged(check) ? '#9A3412' : '#0F766E');
      svg.appendChild(circle);
    });
    window.Steamhollow.status('chart-status', poolChecks.length + ' reading' + (poolChecks.length === 1 ? '' : 's') + ' charted.', '');
  }

  function deleteCheck(id) {
    checks = checks.filter(function (check) { return check.id !== id; });
    var saved = saveChecks();
    renderChecks();
    if (!saved) window.Steamhollow.status('check-status', 'Reading deleted, but it could not be saved locally.', 'error');
  }

  function renderChecks() {
    var list = document.getElementById('reading-list');
    if (!list) return;
    list.innerHTML = '';
    if (checks.length === 0) {
      window.Steamhollow.status('check-status', 'No readings recorded yet.', 'empty');
      renderChart();
      return;
    }
    checks.slice().sort(function (a, b) { return (b.date + 'T' + b.time).localeCompare(a.date + 'T' + a.time); }).forEach(function (check) {
      var pool = poolById(check.pool);
      var item = document.createElement('article');
      item.className = 'reading-item';
      var flagged = isFlagged(check);
      item.innerHTML =
        '<h3></h3>' +
        '<p>Pool: <strong></strong> · ' + check.date + ' ' + check.time + '</p>' +
        '<p>Temperature: <strong></strong> °C · pH: <strong></strong>' + (flagged ? ' · <span class="badge closed">Flagged</span>' : '') + '</p>' +
        '<button type="button" class="danger delete-reading delete-check" data-action="delete-reading" data-reading-id="' + check.id + '">Delete</button>';
      item.querySelector('h3').textContent = pool ? pool.name : check.pool;
      var strongs = item.querySelectorAll('strong');
      strongs[0].textContent = pool ? pool.name : check.pool;
      strongs[1].textContent = check.temperature;
      strongs[2].textContent = check.ph;
      item.querySelector('button').addEventListener('click', function () { deleteCheck(check.id); });
      list.appendChild(item);
    });
    window.Steamhollow.status('check-status', checks.length + ' reading' + (checks.length === 1 ? '' : 's') + ' recorded.', '');
    renderChart();
  }

  function addCheck(event) {
    event.preventDefault();
    var data = {
      id: 'check-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
      pool: document.getElementById('check-pool').value,
      date: document.getElementById('check-date').value,
      time: document.getElementById('check-time').value,
      temperature: Number(document.getElementById('check-temp').value),
      ph: Number(document.getElementById('check-ph').value)
    };
    var error = validateCheck(data);
    if (error) {
      window.Steamhollow.status('check-status', error, 'error');
      return;
    }
    checks.push(data);
    var saved = saveChecks();
    window.Steamhollow.resetForm('check-form');
    populatePools();
    renderChecks();
    if (!saved) {
      window.Steamhollow.status('check-status', 'Reading recorded, but it could not be saved locally.', 'error');
    }
  }

  function init() {
    window.Steamhollow.status('check-status', 'Loading checks…', 'loading');
    try {
      checks = loadChecks();
    } catch (error) {
      checks = [];
      window.Steamhollow.status('check-status', 'Could not load saved checks.', 'error');
      return;
    }
    populatePools();
    var form = document.getElementById('check-form');
    if (form) form.addEventListener('submit', addCheck);
    var chartSelect = document.getElementById('chart-pool');
    if (chartSelect) chartSelect.addEventListener('change', renderChart);
    renderChecks();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { loadChecks: loadChecks, saveChecks: saveChecks, validateCheck: validateCheck, isFlagged: isFlagged };
  }
})();
