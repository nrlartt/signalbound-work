(function () {
  'use strict';

  var BrassData = window.BrassData || {};
  var keys = (BrassData.storageKeys || { scopes: 'brasswell.scopes' });
  var sampleScopes = Array.isArray(BrassData.sampleScopes) ? BrassData.sampleScopes.slice() : [];
  var materials = Array.isArray(BrassData.materials) ? BrassData.materials.slice() : ['oak', 'bamboo', 'brass'];
  var Brasswell = window.Brasswell || {};

  function readJson(key, fallback) {
    if (typeof Brasswell.readJson === 'function') return Brasswell.readJson(key, fallback);
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    if (typeof Brasswell.writeJson === 'function') return Brasswell.writeJson(key, value);
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function setStatus(message, type) {
    if (typeof Brasswell.setStatus === 'function') {
      Brasswell.setStatus(message, type);
      return;
    }
    var status = document.getElementById('status');
    if (status) {
      status.textContent = message;
      status.classList.remove('error', 'success');
      if (type) status.classList.add(type);
    }
  }

  var scopes = [];
  var searchInput = null;
  var materialFilter = null;
  var list = null;
  var emptyState = null;

  function loadScopes() {
    var stored = readJson(keys.scopes, null);
    scopes = Array.isArray(stored) ? stored : sampleScopes.slice();
  }

  function saveScopes() {
    if (writeJson(keys.scopes, scopes)) {
      setStatus('Periscope catalog saved locally.', 'success');
    } else {
      setStatus('Periscope catalog could not be saved locally.', 'error');
    }
  }

  function matches(scope) {
    var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    var material = materialFilter ? materialFilter.value : 'all';
    if (query && String(scope.name || '').toLowerCase().indexOf(query) === -1) return false;
    if (material !== 'all' && scope.material !== material) return false;
    return true;
  }

  function renderScopes() {
    if (!list) return;
    list.innerHTML = '';
    var visible = scopes.filter(matches);
    visible.forEach(function (scope) {
      var card = document.createElement('article');
      card.className = 'card';
      card.innerHTML =
        '<h3>' + String(scope.name || 'Unnamed periscope') + '</h3>' +
        '<p>Height: ' + Number(scope.height || 0) + ' in</p>' +
        '<p>Tube material: ' + String(scope.material || 'unknown') + '</p>' +
        '<p>Mirror angle: ' + Number(scope.mirrorAngle || 0) + ' degrees</p>';
      list.appendChild(card);
    });
    if (emptyState) emptyState.hidden = visible.length !== 0;
  }

  function addScope(event) {
    event.preventDefault();
    var form = event.target;
    var name = form.querySelector('#scope-name');
    var height = form.querySelector('#scope-height');
    var material = form.querySelector('#scope-material');
    var angle = form.querySelector('#scope-angle');
    if (!name || !name.value.trim()) {
      setStatus('Enter a periscope name.', 'error');
      return;
    }
    var heightValue = Number(height ? height.value : '');
    var angleValue = Number(angle ? angle.value : '');
    if (!Number.isFinite(heightValue) || heightValue < 1) {
      setStatus('Enter a height of at least 1 inch.', 'error');
      return;
    }
    if (!Number.isFinite(angleValue) || angleValue < 0 || angleValue > 90) {
      setStatus('Enter a mirror angle from 0 to 90 degrees.', 'error');
      return;
    }
    scopes.push({
      id: 'scope-' + Date.now(),
      name: name.value.trim(),
      height: heightValue,
      material: material ? material.value : 'oak',
      mirrorAngle: angleValue
    });
    if (form && typeof form.reset === 'function') {
      form.reset();
    } else {
      if (name) name.value = '';
      if (height) height.value = '';
      if (material) material.value = 'oak';
    }
    if (angle) angle.value = '45';
    renderScopes();
    saveScopes();
    setStatus('Periscope added to the catalog.', 'success');
  }

  function updateOffset() {
    var input = document.getElementById('mirror-distance');
    var result = document.getElementById('offset-result');
    if (!input || !result) return;
    var distance = Number(input.value);
    if (!Number.isFinite(distance) || distance < 0) {
      result.textContent = 'Offset: invalid distance';
      return;
    }
    result.textContent = 'Offset: ' + distance + ' (same as mirror separation for 45 degree parallel mirrors)';
  }

  function bindEvents() {
    var form = document.getElementById('add-scope-form');
    if (form) form.addEventListener('submit', addScope);
    if (searchInput) searchInput.addEventListener('input', renderScopes);
    if (materialFilter) materialFilter.addEventListener('change', renderScopes);
    var distanceInput = document.getElementById('mirror-distance');
    if (distanceInput) distanceInput.addEventListener('input', updateOffset);
    var saveButton = document.getElementById('save-scopes');
    if (saveButton) saveButton.addEventListener('click', saveScopes);
  }

  function init() {
    searchInput = document.getElementById('scope-search');
    materialFilter = document.getElementById('material-filter');
    list = document.getElementById('scope-list');
    emptyState = document.getElementById('scope-empty');
    loadScopes();
    bindEvents();
    renderScopes();
    updateOffset();
  }

  var api = {
    loadScopes: loadScopes,
    saveScopes: saveScopes,
    renderScopes: renderScopes,
    addScope: addScope,
    updateOffset: updateOffset,
    getScopes: function () { return scopes.slice(); }
  };

  window.BrasswellScopes = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
