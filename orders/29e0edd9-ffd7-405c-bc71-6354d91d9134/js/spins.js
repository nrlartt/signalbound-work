(function () {
  'use strict';

  var W = window.Whirligig || {};
  var storage = W.storage || {
    get: function (key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } },
    set: function (key, value) { try { window.localStorage.setItem(key, value); return true; } catch (e) { return false; } }
  };

  var TopData = window.TopData || { tops: [], storageKeys: { tops: 'whirligig.tops', spins: 'whirligig.spins' } };
  var keys = TopData.storageKeys || {};
  var topsKey = keys.tops || 'whirligig.tops';
  var spinsKey = keys.spins || 'whirligig.spins';

  var tops = [];
  var spins = [];

  var formEl = document.getElementById('spin-form');
  var topSelectEl = document.getElementById('spin-top');
  var timeEl = document.getElementById('spin-time');
  var surfaceEl = document.getElementById('spin-surface');
  var dateEl = document.getElementById('spin-date');
  var statusEl = document.getElementById('spins-status');
  var bestEl = document.getElementById('best-times');
  var bestEmptyEl = document.getElementById('best-empty');
  var chartSelectEl = document.getElementById('chart-top');
  var chartEl = document.getElementById('spin-chart');
  var chartEmptyEl = document.getElementById('chart-empty');
  var listEl = document.getElementById('spin-list');
  var emptyEl = document.getElementById('spins-empty');

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function loadTops() {
    var raw = storage.get(topsKey);
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return clone(TopData.tops || []);
  }

  function loadSpins() {
    var raw = storage.get(spinsKey);
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return [];
  }

  function saveSpins() {
    var ok = storage.set(spinsKey, JSON.stringify(spins));
    if (!ok && statusEl) {
      statusEl.textContent = 'Spin saved for this session; browser storage is unavailable.';
      statusEl.className = 'status error';
    }
    return ok;
  }

  function topName(id) {
    for (var i = 0; i < tops.length; i++) {
      if (tops[i].id === id) return tops[i].name;
    }
    return id;
  }

  function populateTopSelects() {
    if (topSelectEl) {
      topSelectEl.innerHTML = '';
      tops.forEach(function (top) {
        var option = document.createElement('option');
        option.value = top.id;
        option.textContent = top.name;
        topSelectEl.appendChild(option);
      });
    }
    if (chartSelectEl) {
      var previous = chartSelectEl.value;
      chartSelectEl.innerHTML = '';
      tops.forEach(function (top) {
        var option = document.createElement('option');
        option.value = top.id;
        option.textContent = top.name;
        chartSelectEl.appendChild(option);
      });
      if (previous) chartSelectEl.value = previous;
    }
  }

  function bestByTop() {
    var result = {};
    spins.forEach(function (spin) {
      if (!result[spin.topId] || spin.time > result[spin.topId].time) result[spin.topId] = spin;
    });
    return result;
  }

  function renderBest() {
    if (!bestEl) return;
    var best = bestByTop();
    bestEl.innerHTML = '';
    var ids = Object.keys(best);
    ids.forEach(function (id) {
      var card = document.createElement('article');
      card.className = 'top-card';
      card.innerHTML = '<h3></h3><p class="meta"></p>';
      card.querySelector('h3').textContent = topName(id);
      var meta = card.querySelector('.meta');
      var badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = best[id].time + ' s best';
      var surface = document.createElement('span');
      surface.textContent = best[id].surface;
      meta.appendChild(badge);
      meta.appendChild(surface);
      bestEl.appendChild(card);
    });
    if (bestEmptyEl) bestEmptyEl.hidden = ids.length !== 0;
  }

  function renderChart() {
    if (!chartEl) return;
    var id = chartSelectEl ? chartSelectEl.value : '';
    var items = spins.filter(function (spin) { return spin.topId === id; });
    chartEl.innerHTML = '';
    if (!items.length) {
      if (chartEmptyEl) chartEmptyEl.hidden = false;
      return;
    }
    if (chartEmptyEl) chartEmptyEl.hidden = true;
    var max = items.reduce(function (value, spin) { return Math.max(value, spin.time); }, 1);
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 320 ' + (items.length * 28 + 12));
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', items.length * 28 + 12);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Spin times for ' + topName(id));
    items.forEach(function (spin, index) {
      var y = index * 28 + 4;
      var width = Math.max(4, Math.round((spin.time / max) * 250));
      var bar = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bar.setAttribute('x', '60');
      bar.setAttribute('y', String(y));
      bar.setAttribute('width', String(width));
      bar.setAttribute('height', '18');
      bar.setAttribute('rx', '9');
      bar.setAttribute('fill', '#1D4ED8');
      svg.appendChild(bar);
      var label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('x', '4');
      label.setAttribute('y', String(y + 13));
      label.setAttribute('font-size', '11');
      label.setAttribute('fill', '#1F2937');
      label.textContent = spin.time + 's';
      svg.appendChild(label);
    });
    chartEl.appendChild(svg);
  }

  function renderList() {
    if (!listEl) return;
    listEl.innerHTML = '';
    spins.slice().reverse().forEach(function (spin) {
      var card = document.createElement('article');
      card.className = 'top-card';
      card.innerHTML = '<h3></h3><p class="meta"></p>';
      card.querySelector('h3').textContent = topName(spin.topId);
      var meta = card.querySelector('.meta');
      var time = document.createElement('span');
      time.className = 'badge';
      time.textContent = spin.time + ' seconds';
      var surface = document.createElement('span');
      surface.textContent = spin.surface;
      var date = document.createElement('span');
      date.textContent = spin.date;
      meta.appendChild(time);
      meta.appendChild(surface);
      meta.appendChild(date);
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'danger';
      button.textContent = 'Delete';
      button.setAttribute('data-delete', spin.id);
      card.appendChild(button);
      listEl.appendChild(card);
    });
    if (emptyEl) emptyEl.hidden = spins.length !== 0;
  }

  function render() {
    renderBest();
    renderChart();
    renderList();
    if (statusEl) {
      statusEl.textContent = 'Showing ' + spins.length + ' spin tests.';
      statusEl.className = 'status';
    }
  }

  function resetForm(form) {
    if (!form) return;
    if (typeof form.reset === 'function') {
      form.reset();
      return;
    }
    var fields = form.querySelectorAll('input, select, textarea');
    for (var i = 0; i < fields.length; i++) {
      var field = fields[i];
      if (field.type === 'checkbox' || field.type === 'radio') {
        field.checked = !!field.defaultChecked;
      } else if (field.tagName === 'SELECT') {
        var selectedIndex = 0;
        for (var j = 0; j < field.options.length; j++) {
          if (field.options[j].defaultSelected) {
            selectedIndex = j;
            break;
          }
        }
        field.selectedIndex = selectedIndex;
      } else {
        field.value = field.defaultValue || '';
      }
    }
  }

  function addSpin(event) {
    event.preventDefault();
    var topId = topSelectEl ? topSelectEl.value : '';
    var time = Number(timeEl ? timeEl.value : '');
    var surface = surfaceEl ? surfaceEl.value : '';
    var date = dateEl ? dateEl.value : '';
    if (!topId || !Number.isFinite(time) || time < 1 || time > 300 || !surface || !date) {
      if (statusEl) {
        statusEl.textContent = 'Enter a valid top, spin time from 1 to 300, surface, and date.';
        statusEl.className = 'status error';
      }
      return;
    }
    spins.push({
      id: 'spin-' + Date.now(),
      topId: topId,
      time: time,
      surface: surface,
      date: date
    });
    saveSpins();
    resetForm(formEl);
    if (topSelectEl && tops.length) topSelectEl.value = tops[0].id;
    render();
    if (statusEl && statusEl.className.indexOf('error') === -1) {
      statusEl.textContent = 'Spin test saved. Showing ' + spins.length + ' spin tests.';
      statusEl.className = 'status success';
    }
  }

  function deleteSpin(id) {
    spins = spins.filter(function (spin) { return spin.id !== id; });
    saveSpins();
    render();
    if (statusEl && statusEl.className.indexOf('error') === -1) {
      statusEl.textContent = 'Spin test deleted. Showing ' + spins.length + ' spin tests.';
      statusEl.className = 'status success';
    }
  }

  function init() {
    tops = loadTops();
    spins = loadSpins();
    populateTopSelects();
    if (formEl) formEl.addEventListener('submit', addSpin);
    if (chartSelectEl) chartSelectEl.addEventListener('change', renderChart);
    if (listEl) {
      listEl.addEventListener('click', function (event) {
        var target = event.target;
        if (target && target.getAttribute && target.getAttribute('data-delete')) {
          deleteSpin(target.getAttribute('data-delete'));
        }
      });
    }
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  if (typeof module !== 'undefined' && module.exports) module.exports = { init: init };
})();
