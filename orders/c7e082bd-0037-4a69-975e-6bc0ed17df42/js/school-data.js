(function () {
  'use strict';

  var materials = [
    { id: 'plywood', name: 'Plywood', density: 550 },
    { id: 'birch', name: 'Birch', density: 670 },
    { id: 'balsa', name: 'Balsa', density: 160 }
  ];

  var stages = [
    { id: 'trace', name: 'Trace the template' },
    { id: 'rough-cut', name: 'Rough cut' },
    { id: 'shape', name: 'Shape the wings' },
    { id: 'airfoil', name: 'Carve the airfoil' },
    { id: 'elbow', name: 'Form the elbow' },
    { id: 'smooth', name: 'Smooth and sand' },
    { id: 'balance', name: 'Final balancing' }
  ];

  var storageKeys = {
    designs: 'meridian.designs',
    throws: 'meridian.throws'
  };

  function hasStorage() {
    return typeof window !== 'undefined' && !!window.localStorage;
  }

  function storageAvailable() {
    try {
      if (!hasStorage()) return false;
      var key = '__meridian_storage_test__';
      window.localStorage.setItem(key, '1');
      window.localStorage.removeItem(key);
      return true;
    } catch (error) {
      return false;
    }
  }

  function load(key, fallback) {
    if (!storageAvailable()) return fallback;
    try {
      var raw = window.localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function save(key, value) {
    if (!storageAvailable()) return false;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function remove(key) {
    if (!storageAvailable()) return false;
    try {
      window.localStorage.removeItem(key);
      return true;
    } catch (error) {
      return false;
    }
  }

  var MeridianData = {
    materials: materials,
    stages: stages,
    storageKeys: storageKeys,
    storageAvailable: storageAvailable,
    load: load,
    save: save,
    remove: remove
  };

  if (typeof window !== 'undefined') {
    window.MeridianData = MeridianData;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MeridianData;
  }
})();
