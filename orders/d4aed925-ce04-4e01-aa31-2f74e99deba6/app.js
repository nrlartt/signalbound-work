(function () {
  'use strict';

  const STORAGE_KEY = 'blowline.sightings';
  const SPECIES = ['Minke', 'Humpback', 'Fin', 'Unknown'];
  const SEA_STATES = ['Calm', 'Moderate', 'Rough'];

  let sightings = [];

  function storageAvailable() {
    try {
      const key = '__blowline_test__';
      localStorage.setItem(key, '1');
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      return false;
    }
  }

  function loadSightings() {
    if (!storageAvailable()) return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function saveSightings(records) {
    if (!storageAvailable()) return false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      return true;
    } catch (error) {
      return false;
    }
  }

  function estimateDistance(seconds) {
    const value = Number(seconds);
    if (!Number.isFinite(value) || value < 2 || value > 60) {
      return 'Enter 2 to 60 seconds.';
    }
    return (value / 10).toFixed(1) + ' km (rough estimate)';
  }

  function validateSighting(record) {
    if (!record || typeof record !== 'object') return { ok: false, message: 'Invalid sighting.' };
    if (SPECIES.indexOf(record.species) === -1) return { ok: false, message: 'Choose a valid species.' };
    let count = Number(record.count);
    if (!Number.isInteger(count) || count < 1 || count > 20) return { ok: false, message: 'Enter 1 to 20 whales.' };
    if (SEA_STATES.indexOf(record.seaState) === -1) return { ok: false, message: 'Choose a valid sea state.' };
    if (typeof record.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(record.date)) return { ok: false, message: 'Choose a valid date.' };
    return { ok: true };
  }

  function addSighting(record) {
    const validation = validateSighting(record);
    const status = document.getElementById('sighting-status');
    if (!validation.ok) {
      if (status) status.textContent = validation.message;
      return false;
    }
    const stored = Object.assign({}, record, { id: String(Date.now()) + '-' + Math.random().toString(36).slice(2) });
    sightings.push(stored);
    saveSightings(sightings);
    if (status) status.textContent = 'Sighting logged.';
    renderSightings();
    return true;
  }

  function deleteSighting(id) {
    sightings = sightings.filter(function (item) { return item.id !== id; });
    saveSightings(sightings);
    renderSightings();
  }

  function renderSightings() {
    let list = document.getElementById('sighting-list');
    let filter = document.getElementById('filter-species');
    const totalSightings = document.getElementById('total-sightings');
    const totalWhales = document.getElementById('total-whales');
    if (!list) return;

    const selected = filter ? filter.value : 'All';
    const visible = selected === 'All' ? sightings : sightings.filter(function (item) { return item.species === selected; });

    if (visible.length === 0) {
      list.textContent = sightings.length === 0 ? 'No sightings logged yet.' : 'No sightings match this filter.';
    } else {
      list.innerHTML = '';
      visible.forEach(function (item) {
        const row = document.createElement('div');
        row.className = 'sighting-row';
        const details = document.createElement('div');
        details.textContent = item.species + ' - ' + item.count + ' whale(s) - ' + item.seaState + ' - ' + item.date;
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Delete';
        button.dataset.id = item.id;
        button.setAttribute('aria-label', 'Delete ' + item.species + ' sighting');
        row.appendChild(details);
        row.appendChild(button);
        list.appendChild(row);
      });
    }

    if (totalSightings) totalSightings.textContent = String(sightings.length);
    if (totalWhales) totalWhales.textContent = String(sightings.reduce(function (sum, item) { return sum + Number(item.count); }, 0));
  }

  function bindControls() {
    const distanceForm = document.getElementById('distance-form');
    let distanceResult = document.getElementById('distance-result');
    if (distanceForm) {
      distanceForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const input = document.getElementById('blow-seconds');
        const result = estimateDistance(input ? input.value : '');
        if (distanceResult) distanceResult.textContent = result;
      });
    }

    const sightingForm = document.getElementById('sighting-form');
    if (sightingForm) {
      sightingForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const species = document.getElementById('species');
        const count = document.getElementById('whale-count');
        const seaState = document.getElementById('sea-state');
        const date = document.getElementById('sighting-date');
        addSighting({
          species: species ? species.value : '',
          count: count ? count.value : '',
          seaState: seaState ? seaState.value : '',
          date: date ? date.value : ''
        });
      });
    }

    const filter = document.getElementById('filter-species');
    if (filter) filter.addEventListener('change', renderSightings);

    const list = document.getElementById('sighting-list');
    if (list) {
      list.addEventListener('click', function (event) {
        const target = event.target;
        if (target && target.matches('button[data-id]')) {
          deleteSighting(target.dataset.id);
        }
      });
    }
  }

  function init() {
    sightings = loadSightings();
    const dateInput = document.getElementById('sighting-date');
    if (dateInput && !dateInput.value) {
      dateInput.value = new Date().toISOString().slice(0, 10);
    }
    bindControls();
    renderSightings();
    const distanceResult = document.getElementById('distance-result');
    if (distanceResult) distanceResult.textContent = estimateDistance(12);
  }

  const api = {
    init: init,
    estimateDistance: estimateDistance,
    loadSightings: loadSightings,
    saveSightings: saveSightings,
    renderSightings: renderSightings,
    deleteSighting: deleteSighting,
    addSighting: addSighting
  };

  window.Blowline = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();