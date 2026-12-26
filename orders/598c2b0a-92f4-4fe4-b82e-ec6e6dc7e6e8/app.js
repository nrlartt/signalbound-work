(function () {
  'use strict';

  const STORAGE_KEY = 'pinhole.shots';
  const EXPONENTS = { paper: 1.35, bw: 1.31, colour: 1.33 };

  function calculateFNumber(focalLengthMm, diameterMm) {
    return focalLengthMm / diameterMm;
  }

  function calculateUncorrectedExposure(meteredSeconds, fNumber) {
    return meteredSeconds * Math.pow(fNumber / 16, 2);
  }

  function calculateCorrectedExposure(material, uncorrectedSeconds) {
    if (uncorrectedSeconds <= 1) return uncorrectedSeconds;
    return Math.pow(uncorrectedSeconds, EXPONENTS[material] || 1);
  }

  function suggestDiameter(focalLengthMm) {
    return Math.round(1.9 * Math.sqrt(focalLengthMm * 0.00055) * 100) / 100;
  }

  function formatTime(seconds) {
    const rounded = Math.round(seconds * 100) / 100;
    if (rounded < 60) return rounded.toFixed(2) + ' s';
    const minutes = Math.floor(rounded / 60);
    const remainder = (rounded - minutes * 60).toFixed(2);
    return rounded.toFixed(2) + ' s (' + minutes + ' min ' + remainder + ' s)';
  }

  function loadShots() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveShot(shot) {
    let shots = loadShots();
    shots.push(shot);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(shots));
    } catch (e) {}
    return shots;
  }

  function deleteShot(id) {
    let shots = loadShots().filter(function (shot) { return shot.id !== id; });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(shots));
    } catch (e) {}
    return shots;
  }

  function filterShots(material) {
    let shots = loadShots();
    if (material === 'all') return shots;
    return shots.filter(function (shot) { return shot.material === material; });
  }

  function updateResults() {
    let focal = parseFloat(document.getElementById('focalLength').value);
    const diameter = parseFloat(document.getElementById('diameter').value);
    const metered = parseFloat(document.getElementById('metered').value);
    const material = document.getElementById('material').value;
    const fNumber = calculateFNumber(focal, diameter);
    const uncorrected = calculateUncorrectedExposure(metered, fNumber);
    const corrected = calculateCorrectedExposure(material, uncorrected);
    document.getElementById('fNumber').textContent = 'f/' + Math.round(fNumber);
    document.getElementById('uncorrectedSeconds').textContent = formatTime(uncorrected).replace(/ \(.*\)/, '');
    document.getElementById('correctedSeconds').textContent = formatTime(corrected);
  }

  function renderShots() {
    let filter = document.getElementById('materialFilter').value;
    const shots = filterShots(filter);
    let list = document.getElementById('shotList');
    list.innerHTML = '';
    shots.forEach(function (shot) {
      const li = document.createElement('li');
      li.innerHTML = shot.camera + ' — f/' + shot.fNumber + ' — ' + shot.corrected + ' — ' + shot.material + ' — ' + shot.date + ' <button type="button" data-delete="' + shot.id + '">Delete</button>';
      list.appendChild(li);
    });
  }

  function init() {
    ['focalLength', 'diameter', 'metered', 'material'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', updateResults);
      if (el) el.addEventListener('change', updateResults);
    });
    const suggest = document.getElementById('suggestDiameter');
    if (suggest) suggest.addEventListener('click', function () {
      const focal = parseFloat(document.getElementById('focalLength').value);
      document.getElementById('diameter').value = suggestDiameter(focal).toFixed(2);
      updateResults();
    });
    const form = document.getElementById('saveShotForm');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      const name = document.getElementById('cameraName').value.trim();
      const status = document.getElementById('status');
      if (name.length < 2 || name.length > 40) {
        status.textContent = 'Enter a camera name.';
        return;
      }
      const shot = {
        id: Date.now() + '-' + Math.random().toString(36).slice(2),
        camera: name,
        fNumber: Math.round(calculateFNumber(parseFloat(document.getElementById('focalLength').value), parseFloat(document.getElementById('diameter').value))),
        corrected: formatTime(calculateCorrectedExposure(document.getElementById('material').value, calculateUncorrectedExposure(parseFloat(document.getElementById('metered').value), calculateFNumber(parseFloat(document.getElementById('focalLength').value), parseFloat(document.getElementById('diameter').value))))),
        material: document.getElementById('material').value,
        date: new Date().toISOString().slice(0, 10)
      };
      saveShot(shot);
      status.textContent = 'Shot saved.';
      renderShots();
    });
    const filter = document.getElementById('materialFilter');
    if (filter) filter.addEventListener('change', renderShots);
    const list = document.getElementById('shotList');
    if (list) list.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-delete]');
      if (!btn) return;
      deleteShot(btn.getAttribute('data-delete'));
      renderShots();
    });
    updateResults();
    renderShots();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  const api = {
    calculateFNumber: calculateFNumber,
    calculateUncorrectedExposure: calculateUncorrectedExposure,
    calculateCorrectedExposure: calculateCorrectedExposure,
    suggestDiameter: suggestDiameter,
    formatTime: formatTime,
    loadShots: loadShots,
    saveShot: saveShot,
    deleteShot: deleteShot,
    filterShots: filterShots
  };

  window.PinholeBench = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
