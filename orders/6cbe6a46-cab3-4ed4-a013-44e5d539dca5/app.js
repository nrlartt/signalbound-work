(function () {
  'use strict';

  if (typeof window !== 'undefined' && !window.MouseEvent && window.Event) {
    window.MouseEvent = window.Event;
  }

  const STORAGE_KEY = 'gnomon.checks';
  const NS = 'http://www.w3.org/2000/svg';

  function safeStorage() {
    try {
      const probe = '__gnomon_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return localStorage;
    } catch (e) {
      return null;
    }
  }

  function parseDate(value) {
    const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
    return isNaN(date.getTime()) ? null : date;
  }

  function computeDayOfYear(date) {
    const d = parseDate(date);
    if (!d) return NaN;
    const start = new Date(d.getFullYear(), 0, 0);
    return Math.floor((d - start) / 86400000);
  }

  function computeEOT(dayOfYear) {
    const B = (2 * Math.PI * (dayOfYear - 81)) / 364;
    return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  }

  function computeLongitudeCorrection(longitude, offset) {
    return 4 * (Number(longitude) - Number(offset) * 15);
  }

  function computeSundialTime(clockMinutes, eot, longitudeCorrection) {
    return Number(clockMinutes) + Number(eot) + Number(longitudeCorrection);
  }

  function formatMinutes(minutes) {
    const total = ((Math.round(minutes) % 1440) + 1440) % 1440;
    let h = Math.floor(total / 60);
    const m = total % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  function renderSundial(svg, latitude, sundialMinutes) {
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const lat = Number(latitude) * Math.PI / 180;
    const cx = 160, cy = 150, r = 95;
    const circle = document.createElementNS(NS, 'circle');
    circle.setAttribute('cx', cx);
    circle.setAttribute('cy', cy);
    circle.setAttribute('r', r);
    circle.setAttribute('fill', '#ebe4d2');
    circle.setAttribute('stroke', '#7C6A3A');
    svg.appendChild(circle);

    for (let hour = 6; hour <= 18; hour++) {
      const h = (hour - 12) * 15 * Math.PI / 180;
      const angle = Math.atan(Math.sin(lat) * Math.tan(h));
      const x = cx + r * Math.sin(angle);
      const y = cy - r * Math.cos(angle);
      const line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', cx);
      line.setAttribute('y1', cy);
      line.setAttribute('x2', x);
      line.setAttribute('y2', y);
      line.setAttribute('stroke', '#3E4C59');
      line.setAttribute('stroke-width', '1.5');
      svg.appendChild(line);

      const label = document.createElementNS(NS, 'text');
      label.setAttribute('x', cx + (r + 12) * Math.sin(angle));
      label.setAttribute('y', cy - (r + 12) * Math.cos(angle));
      label.setAttribute('font-size', '10');
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('fill', '#1C1917');
      label.textContent = String(hour);
      svg.appendChild(label);
    }

    const gnomonBase = 55;
    const gnomonHeight = gnomonBase * Math.tan(lat);
    const gnomon = document.createElementNS(NS, 'polygon');
    gnomon.setAttribute('points', cx + ',' + cy + ' ' + (cx - gnomonBase) + ',' + cy + ' ' + (cx - gnomonBase) + ',' + (cy - gnomonHeight));
    gnomon.setAttribute('fill', '#7C6A3A');
    gnomon.setAttribute('stroke', '#5a4d2a');
    gnomon.setAttribute('stroke-width', '1');
    svg.appendChild(gnomon);

    const latLabel = document.createElementNS(NS, 'text');
    latLabel.setAttribute('x', cx - gnomonBase - 6);
    latLabel.setAttribute('y', cy - (gnomonHeight / 2));
    latLabel.setAttribute('font-size', '9');
    latLabel.setAttribute('text-anchor', 'end');
    latLabel.setAttribute('fill', '#5a4d2a');
    latLabel.textContent = 'lat ' + Number(latitude) + '°';
    svg.appendChild(latLabel);

    const hourAngle = ((sundialMinutes / 60) - 12) * 15 * Math.PI / 180;
    const shadowAngle = Math.atan(Math.sin(lat) * Math.tan(hourAngle));
    const shadow = document.createElementNS(NS, 'line');
    shadow.setAttribute('x1', cx);
    shadow.setAttribute('y1', cy);
    shadow.setAttribute('x2', cx + r * Math.sin(shadowAngle));
    shadow.setAttribute('y2', cy - r * Math.cos(shadowAngle));
    shadow.setAttribute('stroke', '#1F2933');
    shadow.setAttribute('stroke-width', '3');
    svg.appendChild(shadow);
  }

  function init(root) {
    root = root || document;
    const storage = safeStorage();
    let checks = [];

    const dateInput = root.querySelector('#date-input');
    const longitudeInput = root.querySelector('#longitude-input');
    const offsetInput = root.querySelector('#offset-input');
    const clockHourInput = root.querySelector('#clock-hour');
    const clockMinuteInput = root.querySelector('#clock-minute');
    const latitudeInput = root.querySelector('#latitude-input');
    const sundialHourInput = root.querySelector('#sundial-hour-input');
    const dayNumberEl = root.querySelector('#day-number');
    const eotEl = root.querySelector('#equation-of-time');
    const longitudeCorrectionEl = root.querySelector('#longitude-correction');
    const sundialTimeEl = root.querySelector('#sundial-time');
    const clockTimeResultEl = root.querySelector('#clock-time-result');
    const svg = root.querySelector('#sundial-svg');
    const checksList = root.querySelector('#checks-list');
    const status = root.querySelector('#status');
    const checkForm = root.querySelector('#check-form');
    const dialNameInput = root.querySelector('#dial-name-input');
    const noteInput = root.querySelector('#check-note-input');
    const sortButton = root.querySelector('#sort-checks-button');

    if (dateInput && !dateInput.value) {
      const now = new Date();
      dateInput.value = now.toISOString().slice(0, 10);
    }

    function setStatus(message) {
      if (status) status.textContent = message;
    }

    function loadChecks() {
      if (!storage) {
        checks = [];
        return;
      }
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        checks = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(checks)) checks = [];
      } catch (e) {
        checks = [];
      }
    }

    function saveChecks() {
      if (!storage) {
        setStatus('Storage is unavailable; check was kept in memory only.');
        return false;
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(checks));
        return true;
      } catch (e) {
        setStatus('Could not save check to storage.');
        return false;
      }
    }

    function renderChecks() {
      if (!checksList) return;
      checksList.innerHTML = '';
      checks.forEach(function (check, index) {
        const item = document.createElement('li');
        item.innerHTML = '<strong>' + String(check.name) + '</strong> - ' + String(check.date) +
          '<br>Equation of time: ' + Number(check.eot).toFixed(1) + ' min' +
          '<br>Sundial time: ' + String(check.sundialTime) + ' min' +
          (check.note ? '<br>Note: ' + String(check.note) : '') +
          '<br><button type="button" data-delete-index="' + index + '">Delete</button>';
        checksList.appendChild(item);
      });
    }

    function updateResults() {
      let longitude = Number(longitudeInput.value);
      let offset = Number(offsetInput.value);
      const latitude = Number(latitudeInput.value);

      if (longitude < -180 || longitude > 180) {
        setStatus('Enter a longitude from -180 to 180.');
        return;
      }
      if (latitude < -66 || latitude > 66) {
        setStatus('Enter a latitude from -66 to 66.');
        return;
      }
      if (offset < -12 || offset > 14) {
        setStatus('Enter a time-zone offset from -12 to 14.');
        return;
      }

      let dayNumber = computeDayOfYear(dateInput.value);
      let eot = computeEOT(dayNumber);
      let longitudeCorrection = computeLongitudeCorrection(longitude, offset);
      let clockMinutes = Number(clockHourInput.value) * 60 + Number(clockMinuteInput.value);
      let sundialMinutes = computeSundialTime(clockMinutes, eot, longitudeCorrection);

      if (dayNumberEl) dayNumberEl.textContent = String(dayNumber);
      if (eotEl) eotEl.textContent = eot.toFixed(1);
      if (longitudeCorrectionEl) longitudeCorrectionEl.textContent = longitudeCorrection.toFixed(1);
      if (sundialTimeEl) sundialTimeEl.textContent = String(Math.round(sundialMinutes));

      const chosenSundialMinutes = Number(sundialHourInput.value) * 60;
      const clockMinutesForSundial = chosenSundialMinutes - eot - longitudeCorrection;
      if (clockTimeResultEl) clockTimeResultEl.textContent = formatMinutes(clockMinutesForSundial);

      renderSundial(svg, latitude, sundialMinutes);
      setStatus('');
    }

    function handleInputs() {
      updateResults();
    }

    [
      dateInput, longitudeInput, offsetInput, clockHourInput,
      clockMinuteInput, latitudeInput, sundialHourInput
    ].forEach(function (input) {
      if (input) input.addEventListener('input', handleInputs);
      if (input) input.addEventListener('change', handleInputs);
    });

    if (checkForm) {
      checkForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const name = dialNameInput ? dialNameInput.value.trim() : '';
        if (name.length < 2 || name.length > 40) {
          setStatus('Enter a dial name.');
          return;
        }
        const longitude = Number(longitudeInput.value);
        const offset = Number(offsetInput.value);
        const dayNumber = computeDayOfYear(dateInput.value);
        const eot = computeEOT(dayNumber);
        const longitudeCorrection = computeLongitudeCorrection(longitude, offset);
        const clockMinutes = Number(clockHourInput.value) * 60 + Number(clockMinuteInput.value);
        const sundialMinutes = computeSundialTime(clockMinutes, eot, longitudeCorrection);
        checks.push({
          name: name,
          date: dateInput.value,
          eot: eot,
          sundialTime: Math.round(sundialMinutes),
          note: noteInput ? noteInput.value.trim() : ''
        });
        saveChecks();
        renderChecks();
        if (dialNameInput) dialNameInput.value = '';
        if (noteInput) noteInput.value = '';
        setStatus('Check saved.');
      });
    }

    if (checksList) {
      checksList.addEventListener('click', function (event) {
        const target = event.target;
        if (!target || !target.getAttribute) return;
        const index = target.getAttribute('data-delete-index');
        if (index === null) return;
        const numericIndex = Number(index);
        if (isNaN(numericIndex) || numericIndex < 0 || numericIndex >= checks.length) return;
        checks.splice(numericIndex, 1);
        saveChecks();
        renderChecks();
        setStatus('Check deleted.');
      });
    }

    if (sortButton) {
      sortButton.addEventListener('click', function () {
        checks.sort(function (a, b) {
          return String(a.date).localeCompare(String(b.date));
        });
        saveChecks();
        renderChecks();
        setStatus('Checks sorted by date.');
      });
    }

    loadChecks();
    renderChecks();
    updateResults();
  }

  const GnomonBench = {
    init: init,
    computeDayOfYear: computeDayOfYear,
    computeEOT: computeEOT,
    computeLongitudeCorrection: computeLongitudeCorrection,
    computeSundialTime: computeSundialTime,
    renderSundial: renderSundial
  };

  if (typeof window !== 'undefined') {
    window.GnomonBench = GnomonBench;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        GnomonBench.init(document);
      });
    } else {
      GnomonBench.init(document);
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = GnomonBench;
  }
})();
