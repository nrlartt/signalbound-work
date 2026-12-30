(function () {
  'use strict';

  var POOLS_KEY = 'steamhollow-pools';
  var pools = [];

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function loadPools() {
    var saved = window.Steamhollow.storage.get(POOLS_KEY);
    if (Array.isArray(saved)) return saved;
    if (window.SpringData && Array.isArray(window.SpringData.pools)) return clone(window.SpringData.pools);
    return [];
  }

  function savePools() {
    return window.Steamhollow.storage.set(POOLS_KEY, pools);
  }

  function poolId(name) {
    return 'pool-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function renderPools() {
    var list = document.getElementById('pool-list');
    var filter = document.getElementById('pool-filter');
    if (!list) return;
    var setting = filter ? filter.value : 'all';
    var visible = pools.filter(function (pool) {
      return setting === 'all' || pool.setting === setting;
    });
    list.innerHTML = '';
    if (visible.length === 0) {
      window.Steamhollow.status('pool-status', 'No pools match this filter.', 'empty');
      return;
    }
    visible.forEach(function (pool) {
      var item = document.createElement('article');
      item.className = 'pool-item';
      item.innerHTML =
        '<h3></h3>' +
        '<p>Preferred range: <strong></strong> °C · Capacity: <strong></strong> · Setting: <strong></strong></p>' +
        '<p><span class="badge"></span></p>' +
        '<button type="button" class="toggle-pool"></button>';
      item.querySelector('h3').textContent = pool.name;
      var strongs = item.querySelectorAll('strong');
      strongs[0].textContent = pool.minTemp + '–' + pool.maxTemp;
      strongs[1].textContent = pool.capacity;
      strongs[2].textContent = pool.setting;
      var badge = item.querySelector('.badge');
      badge.textContent = pool.open ? 'Open' : 'Closed';
      badge.classList.add(pool.open ? 'open' : 'closed');
      var button = item.querySelector('.toggle-pool');
      button.textContent = pool.open ? 'Close pool' : 'Open pool';
      button.setAttribute('data-pool-id', pool.id);
      button.addEventListener('click', function () {
        togglePool(pool.id);
      });
      list.appendChild(item);
    });
    window.Steamhollow.status('pool-status', visible.length + ' pool' + (visible.length === 1 ? '' : 's') + ' shown.', '');
  }

  function togglePool(id) {
    var pool = pools.filter(function (item) { return item.id === id; })[0];
    if (!pool) return;
    pool.open = !pool.open;
    var saved = savePools();
    renderPools();
    if (!saved) {
      window.Steamhollow.status('pool-status', 'Pool updated, but it could not be saved locally.', 'error');
    }
  }

  function addPool(event) {
    event.preventDefault();
    var name = document.getElementById('pool-name').value.trim();
    var minTemp = Number(document.getElementById('pool-min').value);
    var maxTemp = Number(document.getElementById('pool-max').value);
    var capacity = Number(document.getElementById('pool-capacity').value);
    var setting = document.getElementById('pool-setting').value;

    if (!name) {
      window.Steamhollow.status('pool-status', 'Enter a pool name.', 'error');
      return;
    }
    if (!Number.isFinite(minTemp) || !Number.isFinite(maxTemp) || minTemp < 0 || maxTemp > 60 || minTemp >= maxTemp) {
      window.Steamhollow.status('pool-status', 'Enter a valid temperature range from 0 to 60 °C.', 'error');
      return;
    }
    if (!Number.isFinite(capacity) || capacity < 1 || !Number.isInteger(capacity)) {
      window.Steamhollow.status('pool-status', 'Enter a whole capacity of at least 1.', 'error');
      return;
    }
    if (['forest', 'rock', 'indoor'].indexOf(setting) === -1) {
      window.Steamhollow.status('pool-status', 'Choose a valid setting.', 'error');
      return;
    }

    pools.push({
      id: poolId(name),
      name: name,
      minTemp: minTemp,
      maxTemp: maxTemp,
      capacity: capacity,
      setting: setting,
      open: true
    });

    var saved = savePools();
    window.Steamhollow.resetForm('add-pool-form');
    renderPools();
    if (!saved) {
      window.Steamhollow.status('pool-status', 'Pool added, but it could not be saved locally.', 'error');
    } else {
      window.Steamhollow.status('pool-status', 'Pool added.', '');
    }
  }

  function init() {
    window.Steamhollow.status('pool-status', 'Loading pools…', 'loading');
    try {
      pools = loadPools();
    } catch (error) {
      pools = [];
      window.Steamhollow.status('pool-status', 'Could not load saved pools.', 'error');
      return;
    }
    var filter = document.getElementById('pool-filter');
    if (filter) filter.addEventListener('change', renderPools);
    var form = document.getElementById('add-pool-form');
    if (form) form.addEventListener('submit', addPool);
    renderPools();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { loadPools: loadPools, savePools: savePools };
  }
})();
