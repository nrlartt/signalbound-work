(function () {
  'use strict';

  function saturationVaporPressure(tempC) {
    return 0.61078 * Math.exp((17.27 * tempC) / (tempC + 237.3));
  }

  function actualVaporPressure(airTempC, rhPct) {
    return saturationVaporPressure(airTempC) * (rhPct / 100);
  }

  function vpdKpa(airTempC, leafOffsetC, rhPct) {
    var leafTempC = airTempC + leafOffsetC;
    return saturationVaporPressure(leafTempC) - actualVaporPressure(airTempC, rhPct);
  }

  function vpdStatus(kpa) {
    if (kpa < 0.4) return 'Too humid';
    if (kpa > 1.2) return 'Too dry';
    return 'Optimal';
  }

  function storageGet(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function storageRemove(key) {
    try {
      window.localStorage.removeItem(key);
      return true;
    } catch (e) {
      return false;
    }
  }

  var api = {
    init: function (page) {
      return page || document.body.getAttribute('data-page') || '';
    },
    vpd: {
      saturationVaporPressure: saturationVaporPressure,
      actualVaporPressure: actualVaporPressure,
      vpdKpa: vpdKpa,
      status: vpdStatus
    },
    storage: {
      get: storageGet,
      set: storageSet,
      remove: storageRemove
    }
  };

  if (typeof window !== 'undefined') window.HydroApp = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
