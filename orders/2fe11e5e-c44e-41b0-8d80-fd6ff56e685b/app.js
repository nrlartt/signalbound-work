(function () {
  'use strict';

  const STORAGE_KEY = 'tankline.care';
  let entries = [];

  function loadEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      entries = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(entries)) entries = [];
    } catch (e) {
      entries = [];
    }
  }

  function saveEntries() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch (e) {
      // localStorage may be unavailable; keep the in-memory log usable.
    }
  }

  function drawTank() {
    const box = document.getElementById('tankSvg');
    if (!box) return;
    box.innerHTML = '<svg viewBox="0 0 240 150" role="img" aria-label="Aquarium tank with plants"><rect x="20" y="20" width="200" height="110" rx="12" fill="#E0F2FE" stroke="#0284C7" stroke-width="4"/><rect x="24" y="95" width="192" height="31" rx="8" fill="#A8A29E"/><path d="M55 95 C45 70 50 45 60 35 C70 45 75 70 65 95 Z" fill="#3F6212"/><path d="M95 95 C85 65 90 40 100 30 C110 40 115 65 105 95 Z" fill="#3F6212"/><path d="M145 95 C135 68 140 42 150 32 C160 42 165 68 155 95 Z" fill="#3F6212"/><circle cx="185" cy="70" r="8" fill="#EA580C"/><circle cx="170" cy="55" r="6" fill="#EA580C"/></svg>';
  }

  function checkTemperature() {
    const input = document.getElementById('temperature');
    let result = document.getElementById('tempResult');
    if (!input || !result) return;
    const value = Number(input.value);
    if (!Number.isFinite(value) || value < 10 || value > 35) {
      result.textContent = 'Enter 10 to 35 C.';
      return;
    }
    result.textContent = value >= 22 && value <= 26 ? 'In range' : 'Adjust temperature';
    drawTank();
  }

  function calculateWater() {
    const volumeInput = document.getElementById('volume');
    const percentInput = document.getElementById('percent');
    const result = document.getElementById('waterResult');
    if (!volumeInput || !percentInput || !result) return;
    const volume = Number(volumeInput.value);
    const percent = Number(percentInput.value);
    if (!Number.isFinite(volume) || volume < 10 || volume > 500 || !Number.isFinite(percent) || percent < 5 || percent > 50) {
      result.textContent = 'Enter valid values.';
      return;
    }
    result.textContent = (volume * percent / 100).toFixed(1) + ' litres';
  }

  function renderCare() {
    const list = document.getElementById('careList');
    const total = document.getElementById('careTotal');
    let filterSelect = document.getElementById('careFilter');
    if (!list || !total) return;
    const filter = filterSelect ? filterSelect.value : 'All';
    const visible = entries
      .map(function (entry, index) { return { entry: entry, index: index }; })
      .filter(function (item) { return filter === 'All' || item.entry.care === filter; });

    list.innerHTML = '';
    if (visible.length === 0) {
      const empty = document.createElement('li');
      empty.textContent = 'No care entries.';
      list.appendChild(empty);
    } else {
      visible.forEach(function (item) {
        const li = document.createElement('li');
        const text = document.createElement('span');
        text.textContent = item.entry.tank + ' - ' + item.entry.care + ' - ' + item.entry.date;
        let button = document.createElement('button');
        button.type = 'button';
        button.dataset.action = 'delete';
        button.dataset.index = String(item.index);
        button.textContent = 'Delete';
        li.appendChild(text);
        li.appendChild(button);
        list.appendChild(li);
      });
    }
    total.textContent = 'Total: ' + entries.length + ' care entries';
  }

  function logCare() {
    const tankInput = document.getElementById('tankName');
    const careSelect = document.getElementById('careType');
    const dateInput = document.getElementById('careDate');
    const error = document.getElementById('careError');
    if (!tankInput || !careSelect || !dateInput || !error) return;
    const tank = tankInput.value.trim();
    if (tank.length < 2 || tank.length > 40) {
      error.textContent = 'Enter a tank name.';
      return;
    }
    error.textContent = '';
    entries.push({ tank: tank, care: careSelect.value, date: dateInput.value });
    saveEntries();
    renderCare();
  }

  function deleteCare(index) {
    const numericIndex = Number(index);
    if (!Number.isInteger(numericIndex) || numericIndex < 0 || numericIndex >= entries.length) return;
    entries.splice(numericIndex, 1);
    saveEntries();
    renderCare();
  }

  function init() {
    loadEntries();
    const checkButton = document.getElementById('checkTemp');
    const waterButton = document.getElementById('calcWater');
    const logButton = document.getElementById('logCare');
    const filterSelect = document.getElementById('careFilter');
    const careList = document.getElementById('careList');

    if (checkButton) checkButton.addEventListener('click', checkTemperature);
    if (waterButton) waterButton.addEventListener('click', calculateWater);
    if (logButton) logButton.addEventListener('click', logCare);
    if (filterSelect) filterSelect.addEventListener('change', renderCare);
    if (careList) {
      careList.addEventListener('click', function (event) {
        const button = event.target.closest('button[data-action="delete"]');
        if (!button) return;
        deleteCare(button.dataset.index);
      });
    }

    checkTemperature();
    calculateWater();
    renderCare();
  }

  const api = {
    init: init,
    checkTemperature: checkTemperature,
    calculateWater: calculateWater,
    logCare: logCare,
    renderCare: renderCare,
    deleteCare: deleteCare,
    drawTank: drawTank
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.TanklineApp = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
