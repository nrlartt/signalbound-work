(function () {
  'use strict';

  const STORAGE_KEY = 'tickline.repairs';
  const G = 9.80665;

  function safeStorage() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const testKey = '__tickline_test__';
      localStorage.setItem(testKey, '1');
      localStorage.removeItem(testKey);
      return localStorage;
    } catch (error) {
      return null;
    }
  }

  const storage = safeStorage();
  let repairs = [];

  function calculatePendulum(bpm) {
    let value = Number(bpm);
    if (!Number.isFinite(value) || value < 30 || value > 180) {
      return { ok: false, message: 'Enter 30 to 180 beats per minute.' };
    }
    const period = 60 / value;
    let length = G * Math.pow(period / (2 * Math.PI), 2);
    return {
      ok: true,
      bpm: value,
      period: period,
      lengthM: length,
      lengthMm: Math.round(length * 1000),
      message: ''
    };
  }

  function calculateDrift(errorSecondsPerDay) {
    let value = Number(errorSecondsPerDay);
    if (!Number.isFinite(value) || value < -120 || value > 120) {
      return { ok: false, message: 'Enter -120 to 120 seconds per day.' };
    }
    const status = value > 0 ? 'Fast' : value < 0 ? 'Slow' : 'On time';
    return {
      ok: true,
      error: value,
      status: status,
      sevenDays: value * 7,
      thirtyDays: value * 30,
      message: ''
    };
  }

  function validateClockName(name) {
    const value = String(name == null ? '' : name).trim();
    return value.length >= 2 && value.length <= 40;
  }

  function loadRepairs() {
    if (!storage) {
      return repairs;
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      repairs = Array.isArray(parsed) ? parsed : [];
      return repairs;
    } catch (error) {
      repairs = [];
      return repairs;
    }
  }

  function saveRepair(record) {
    const next = {
      id: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + '-' + Math.random().toString(16).slice(2),
      name: String(record.name || '').trim(),
      bpm: Number(record.bpm),
      length: Number(record.length),
      dailyError: Number(record.dailyError),
      date: String(record.date || '')
    };
    repairs = repairs.concat(next);
    if (storage) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(repairs));
      } catch (error) {
        // Keep in-memory state when storage is unavailable.
      }
    }
    return next;
  }

  function deleteRepair(id) {
    repairs = repairs.filter(function (record) { return record.id !== id; });
    if (storage) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(repairs));
      } catch (error) {
        // Keep in-memory state when storage is unavailable.
      }
    }
    return repairs;
  }

  function sortRepairsByDate(records) {
    const source = Array.isArray(records) ? records : repairs;
    return source.slice().sort(function (a, b) {
      return String(a.date || '').localeCompare(String(b.date || ''));
    });
  }

  function setMessage(id, text) {
    const element = document.getElementById(id);
    if (element) element.textContent = text;
  }

  function renderRepairs() {
    let list = document.getElementById('repair-list');
    if (!list) return;
    list.innerHTML = '';
    if (!repairs.length) {
      const empty = document.createElement('li');
      empty.textContent = 'No repairs saved yet.';
      list.appendChild(empty);
      return;
    }
    repairs.forEach(function (record) {
      const item = document.createElement('li');
      const text = document.createElement('span');
      text.textContent = record.name + ' | ' + record.bpm + ' bpm | ' + Number(record.length).toFixed(3) + ' m | ' + record.dailyError + ' s/day | ' + record.date;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Delete';
      button.dataset.id = record.id;
      button.setAttribute('data-action', 'delete-repair');
      item.appendChild(text);
      item.appendChild(button);
      list.appendChild(item);
    });
  }

  function handlePendulum() {
    let result = calculatePendulum(document.getElementById('bpm').value);
    if (!result.ok) {
      setMessage('pendulum-message', result.message);
      return;
    }
    document.getElementById('period-output').textContent = result.period.toFixed(6) + ' s';
    document.getElementById('length-m-output').textContent = result.lengthM.toFixed(3) + ' m';
    document.getElementById('length-mm-output').textContent = result.lengthMm + ' mm';
    const rod = document.getElementById('pendulum-rod');
    const bob = document.getElementById('pendulum-bob');
    const label = document.getElementById('pendulum-length-label');
    if (rod && bob && label) {
      const y = 20 + Math.min(150, result.lengthM * 40);
      rod.setAttribute('y2', String(y));
      bob.setAttribute('cy', String(y));
      label.textContent = result.lengthM.toFixed(3) + ' m';
    }
    setMessage('pendulum-message', '');
  }

  function handleDrift() {
    const result = calculateDrift(document.getElementById('drift-error').value);
    if (!result.ok) {
      setMessage('drift-message', result.message);
      return;
    }
    document.getElementById('drift-status').textContent = result.status;
    document.getElementById('drift-seven-days').textContent = 'After 7 days: ' + result.sevenDays.toFixed(1) + ' s';
    document.getElementById('drift-thirty-days').textContent = 'After 30 days: ' + result.thirtyDays.toFixed(1) + ' s';
    setMessage('drift-message', '');
  }

  function handleSaveRepair(event) {
    event.preventDefault();
    const name = document.getElementById('clock-name').value;
    if (!validateClockName(name)) {
      setMessage('repair-message', 'Enter a clock name.');
      return;
    }
    const bpm = Number(document.getElementById('repair-bpm').value);
    const length = Number(document.getElementById('repair-length').value);
    const dailyError = Number(document.getElementById('repair-error').value);
    const date = document.getElementById('repair-date').value;
    if (!Number.isFinite(bpm) || bpm < 30 || bpm > 180 || !Number.isFinite(length) || !Number.isFinite(dailyError) || dailyError < -120 || dailyError > 120 || !date) {
      setMessage('repair-message', 'Check repair values.');
      return;
    }
    saveRepair({ name: name, bpm: bpm, length: length, dailyError: dailyError, date: date });
    renderRepairs();
    setMessage('repair-message', 'Repair saved.');
  }

  function handleSort() {
    repairs = sortRepairsByDate(repairs);
    if (storage) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(repairs));
      } catch (error) {
        // Keep in-memory state when storage is unavailable.
      }
    }
    renderRepairs();
    setMessage('repair-message', 'Repairs sorted by date.');
  }

  function init() {
    loadRepairs();
    const calculateButton = document.getElementById('calculate-pendulum');
    const driftButton = document.getElementById('estimate-drift');
    const form = document.getElementById('repair-form');
    const sortButton = document.getElementById('sort-repairs-button');
    const list = document.getElementById('repair-list');
    if (calculateButton) calculateButton.addEventListener('click', handlePendulum);
    if (driftButton) driftButton.addEventListener('click', handleDrift);
    if (form) form.addEventListener('submit', handleSaveRepair);
    if (sortButton) sortButton.addEventListener('click', handleSort);
    if (list) {
      list.addEventListener('click', function (event) {
        const target = event.target;
        if (target && target.dataset && target.dataset.action === 'delete-repair') {
          deleteRepair(target.dataset.id);
          renderRepairs();
          setMessage('repair-message', 'Repair deleted.');
        }
      });
    }
    renderRepairs();
  }

  const TicklineBench = {
    STORAGE_KEY: STORAGE_KEY,
    init: init,
    calculatePendulum: calculatePendulum,
    calculateDrift: calculateDrift,
    validateClockName: validateClockName,
    loadRepairs: loadRepairs,
    saveRepair: saveRepair,
    deleteRepair: deleteRepair,
    sortRepairsByDate: sortRepairsByDate
  };

  if (typeof window !== 'undefined') {
    window.TicklineBench = TicklineBench;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = TicklineBench;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})();
