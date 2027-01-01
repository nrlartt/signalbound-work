(function (root) {
  'use strict';

  var FAVORITES_KEY = 'meridian_favorites';
  var SCENARIOS_KEY = 'meridian_scenarios';

  function toNumber(value, fallback) {
    var n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function calcYield(principal, apyPercent, freq, years) {
    var p = Math.max(0, toNumber(principal, 0));
    var r = Math.max(0, toNumber(apyPercent, 0)) / 100;
    var n = Math.max(1, Math.floor(toNumber(freq, 1)));
    var t = Math.max(0, toNumber(years, 0));
    var total = p * Math.pow(1 + r / n, n * t);
    return { total: total, yield: total - p };
  }

  function formatMoney(value) {
    var n = toNumber(value, 0);
    return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });
  }

  function buildCurvePoints(principal, apyPercent, freq, years, width, height, padding) {
    var p = Math.max(0, toNumber(principal, 0));
    var r = Math.max(0, toNumber(apyPercent, 0)) / 100;
    var n = Math.max(1, Math.floor(toNumber(freq, 1)));
    var t = Math.max(0, toNumber(years, 0));
    var steps = 40;
    var values = [];
    for (var i = 0; i <= steps; i++) {
      var year = t * (i / steps);
      values.push(p * Math.pow(1 + r / n, n * year));
    }
    var minV = Math.min.apply(null, values);
    var maxV = Math.max.apply(null, values);
    if (maxV === minV) { maxV = minV + 1; }
    var innerW = width - padding * 2;
    var innerH = height - padding * 2;
    var points = [];
    for (var j = 0; j < values.length; j++) {
      var x = padding + (innerW * j) / steps;
      var y = padding + innerH - (innerH * (values[j] - minV)) / (maxV - minV);
      points.push(x.toFixed(2) + ',' + y.toFixed(2));
    }
    return { points: points.join(' '), start: values[0], end: values[values.length - 1] };
  }

  function loadFavorites() {
    try {
      var raw = localStorage.getItem(FAVORITES_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveFavorites(list) {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.isArray(list) ? list : []));
  }

  function toggleFavorite(id) {
    var favs = loadFavorites();
    var idx = favs.indexOf(id);
    if (idx >= 0) {
      favs.splice(idx, 1);
    } else {
      favs.push(id);
    }
    saveFavorites(favs);
    return favs;
  }

  function loadScenarios() {
    try {
      var raw = localStorage.getItem(SCENARIOS_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveScenario(scenario) {
    var list = loadScenarios();
    list.unshift(scenario);
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify(list));
    return list;
  }

  function compositeScore(w1, w2, w3) {
    var a = Math.max(0, Math.min(100, toNumber(w1, 0)));
    var b = Math.max(0, Math.min(100, toNumber(w2, 0)));
    var c = Math.max(0, Math.min(100, toNumber(w3, 0)));
    var total = a + b + c;
    if (total === 0) { return 0; }
    // Higher maturity weight and lower exposure weight should be interpreted by the rubric:
    // maturity contributes positively, oracle contributes positively, slashing/peg exposure contributes as risk (inverted).
    var maturity = a;
    var oracle = b;
    var exposureRisk = 100 - c;
    var weighted = (maturity * a + oracle * b + exposureRisk * c) / total;
    return Math.round(weighted * 10) / 10;
  }

  root.MeridianLogic = {
    FAVORITES_KEY: FAVORITES_KEY,
    SCENARIOS_KEY: SCENARIOS_KEY,
    toNumber: toNumber,
    calcYield: calcYield,
    formatMoney: formatMoney,
    buildCurvePoints: buildCurvePoints,
    loadFavorites: loadFavorites,
    saveFavorites: saveFavorites,
    toggleFavorite: toggleFavorite,
    loadScenarios: loadScenarios,
    saveScenario: saveScenario,
    compositeScore: compositeScore
  };
})(typeof window !== 'undefined' ? window : this);
