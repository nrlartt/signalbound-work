(function () {
  'use strict';
  var STORAGE_KEY = 'everclipEstate';
  var state = null;
  var storageNotice = '';
  var memoryOnly = false;

  function uid() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  }

  function seedData() {
    var terraces = [
      { id: 'terrace-north', name: 'North Terrace', area: 120, maxSculptures: 4 },
      { id: 'terrace-south', name: 'South Terrace', area: 95, maxSculptures: 3 },
      { id: 'terrace-east', name: 'East Terrace', area: 140, maxSculptures: 5 },
      { id: 'terrace-west', name: 'West Terrace', area: 80, maxSculptures: 3 }
    ];
    var sculptures = [
      { id: uid(), name: 'Atlas Sphere', shape: 'sphere', species: 'box', terraceId: 'terrace-north', height: 1.2, lastPruningDate: '2025-01-01', archived: false },
      { id: uid(), name: 'Cone Sentinel', shape: 'cone', species: 'yew', terraceId: 'terrace-north', height: 1.8, lastPruningDate: '2024-12-15', archived: false },
      { id: uid(), name: 'Peacock Crest', shape: 'peacock', species: 'privet', terraceId: 'terrace-south', height: 1.5, lastPruningDate: '2025-01-10', archived: false },
      { id: uid(), name: 'Spiral Ascent', shape: 'spiral', species: 'box', terraceId: 'terrace-south', height: 2.0, lastPruningDate: '2024-12-20', archived: false },
      { id: uid(), name: 'Roundel Pair', shape: 'sphere', species: 'privet', terraceId: 'terrace-east', height: 1.0, lastPruningDate: '2025-01-05', archived: false },
      { id: uid(), name: 'Yew Obelisk', shape: 'cone', species: 'yew', terraceId: 'terrace-east', height: 2.2, lastPruningDate: '2024-11-30', archived: false },
      { id: uid(), name: 'Strutting Bird', shape: 'peacock', species: 'box', terraceId: 'terrace-east', height: 1.6, lastPruningDate: '2025-01-12', archived: false },
      { id: uid(), name: 'Twisted Column', shape: 'spiral', species: 'privet', terraceId: 'terrace-west', height: 1.7, lastPruningDate: '2024-12-28', archived: false },
      { id: uid(), name: 'Low Globe', shape: 'sphere', species: 'box', terraceId: 'terrace-west', height: 0.8, lastPruningDate: '2025-01-15', archived: false },
      { id: uid(), name: 'Tall Cone', shape: 'cone', species: 'yew', terraceId: 'terrace-north', height: 2.4, lastPruningDate: '2024-12-01', archived: false }
    ];
    return { terraces: terraces, sculptures: sculptures };
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        state = JSON.parse(raw);
        storageNotice = '';
        memoryOnly = false;
        return state;
      }
    } catch (error) {
      memoryOnly = true;
      storageNotice = 'Browser storage is unavailable; estate data is kept in memory only.';
    }
    state = seedData();
    return state;
  }

  function save() {
    if (!state) return false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      storageNotice = '';
      memoryOnly = false;
      return true;
    } catch (error) {
      memoryOnly = true;
      storageNotice = 'Browser storage is unavailable; estate data is kept in memory only.';
      return false;
    }
  }

  function getState() {
    return state;
  }

  function setState(nextState) {
    state = nextState;
    return state;
  }

  function init() {
    if (!state) load();
    return state;
  }

  var api = {
    init: init,
    load: load,
    save: save,
    getState: getState,
    setState: setState,
    uid: uid,
    get storageNotice() { return storageNotice; },
    seedData: seedData
  };

  window.EverclipEstate = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
