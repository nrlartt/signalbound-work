(function () {
  'use strict';

  var memoryStore = {};
  var storageBackend = 'memory';
  var activeStorage = null;

  function detectStorage(storage, name) {
    try {
      if (!storage) return false;
      var testKey = '__sealpress_storage_test__';
      storage.setItem(testKey, '1');
      storage.removeItem(testKey);
      storageBackend = name;
      activeStorage = storage;
      return true;
    } catch (error) {
      return false;
    }
  }

  if (!detectStorage(window.localStorage, 'local')) {
    detectStorage(window.sessionStorage, 'session');
  }

  function storageSet(key, value) {
    var serialized = JSON.stringify(value);
    if (activeStorage) {
      try {
        activeStorage.setItem(key, serialized);
        return true;
      } catch (error) {
        activeStorage = null;
        storageBackend = 'memory';
      }
    }
    memoryStore[key] = serialized;
    return true;
  }

  function storageGet(key) {
    var raw = null;
    if (activeStorage) {
      try {
        raw = activeStorage.getItem(key);
      } catch (error) {
        activeStorage = null;
        storageBackend = 'memory';
        raw = memoryStore[key];
      }
    } else {
      raw = memoryStore[key];
    }
    if (raw === null || raw === undefined) {
      return null;
    }
    try {
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  }

  function storageRemove(key) {
    if (activeStorage) {
      try {
        activeStorage.removeItem(key);
      } catch (error) {
        activeStorage = null;
        storageBackend = 'memory';
      }
    }
    delete memoryStore[key];
  }

  function factorForDiameter(diameter) {
    var d = Number(diameter);
    if (d === 20) return 1.2;
    if (d === 25) return 1.8;
    if (d === 30) return 2.6;
    return 0;
  }

  function waxGrams(quantity, diameter) {
    var q = Number(quantity);
    var factor = factorForDiameter(diameter);
    if (!factor || !isFinite(q) || q < 1) return 0;
    return Math.ceil(q * factor * 1.1 * 10) / 10;
  }

  function priceEuros(quantity) {
    var q = Number(quantity);
    if (!isFinite(q) || q < 0) return '0.00';
    return (q * 2.5).toFixed(2);
  }

  var SealStudio = {
    storageBackend: storageBackend,
    colours: [
      { id: 'burgundy', name: 'Burgundy', hex: '#881337' },
      { id: 'forest', name: 'Forest', hex: '#14532D' },
      { id: 'gold', name: 'Gold', hex: '#A16207' },
      { id: 'ink', name: 'Ink', hex: '#292524' },
      { id: 'parchment', name: 'Parchment', hex: '#FEF3C7' },
      { id: 'rose', name: 'Rose', hex: '#BE123C' }
    ],
    motifs: [
      { id: 'moon', name: 'Moon' },
      { id: 'leaf', name: 'Leaf' },
      { id: 'bee', name: 'Bee' },
      { id: 'key', name: 'Key' },
      { id: 'rose', name: 'Rose' }
    ],
    supplies: {
      burgundy: 120,
      forest: 95,
      gold: 80,
      ink: 110,
      parchment: 100,
      rose: 75
    },
    designs: [],
    orders: [],
    restocks: [],
    movements: [],
    storageSet: storageSet,
    storageGet: storageGet,
    storageRemove: storageRemove,
    factorForDiameter: factorForDiameter,
    waxGrams: waxGrams,
    priceEuros: priceEuros
  };

  window.SealStudio = SealStudio;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SealStudio;
  }
})();
