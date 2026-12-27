(function () {
  'use strict';

  var YardData = (window.YardData && typeof window.YardData === 'object') ? window.YardData : { bells: [], gear: [], seals: [] };
  var bells = Array.isArray(YardData.bells) ? YardData.bells : [];
  var gear = Array.isArray(YardData.gear) ? YardData.gear : [];
  var sampleSeals = Array.isArray(YardData.seals) ? YardData.seals : [];

  var STORAGE = {
    seals: 'drydock.seals',
    dives: 'drydock.dives',
    loans: 'drydock.loans'
  };

  function readStorage(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function ensureSeed() {
    if (localStorage.getItem(STORAGE.seals) === null) {
      writeStorage(STORAGE.seals, sampleSeals.slice());
    }
    if (localStorage.getItem(STORAGE.dives) === null) {
      writeStorage(STORAGE.dives, []);
    }
    if (localStorage.getItem(STORAGE.loans) === null) {
      writeStorage(STORAGE.loans, []);
    }
  }

  function getSeals() { return readStorage(STORAGE.seals, sampleSeals.slice()); }
  function getDives() { return readStorage(STORAGE.dives, []); }
  function getLoans() { return readStorage(STORAGE.loans, []); }

  function setStatus(message, type) {
    var status = document.getElementById('status');
    if (!status) return;
    status.textContent = message;
    status.classList.remove('error', 'success');
    if (type) status.classList.add(type);
  }

  function bellById(id) {
    return bells.find(function (bell) { return bell.id === id; });
  }

  function gearById(id) {
    return gear.find(function (item) { return item.id === id; });
  }

  function latestSeal(bellId) {
    var seals = getSeals().filter(function (seal) { return seal.bellId === bellId; });
    if (!seals.length) return null;
    return seals.reduce(function (latest, seal) {
      return (!latest || String(seal.date) > String(latest.date)) ? seal : latest;
    }, null);
  }

  function isReady(bell) {
    if (!bell || bell.status !== 'Ready') return false;
    var seal = latestSeal(bell.id);
    return !seal || (seal.result !== 'Leak' && seal.result !== 'Replace');
  }

  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  function sealBadge(result) {
    var color = result === 'Pass' ? '#166534' : '#991b1b';
    var fill = result === 'Pass' ? '#dcfce7' : '#fee2e2';
    return '<span class="badge ' + String(result).toLowerCase() + '">' +
      '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false">' +
      '<circle cx="7" cy="7" r="6" fill="' + fill + '" stroke="' + color + '" stroke-width="1.5"></circle>' +
      '<text x="7" y="10" text-anchor="middle" font-size="8" font-weight="700" fill="' + color + '">' + String(result).charAt(0) + '</text>' +
      '</svg>' + result + '</span>';
  }

  function renderIndex() {
    var ready = bells.filter(isReady).length;
    var activeLoans = getLoans().filter(function (loan) { return !loan.returned; }).length;
    var sealCount = getSeals().length;
    var readyEl = document.getElementById('ready-bells');
    var loanEl = document.getElementById('loaned-gear');
    var sealEl = document.getElementById('seal-count');
    if (readyEl) readyEl.textContent = String(ready);
    if (loanEl) loanEl.textContent = String(activeLoans);
    if (sealEl) sealEl.textContent = String(sealCount);
    setStatus('Yard data loaded.', 'success');
  }

  function populateBells(selectId) {
    var select = document.getElementById(selectId);
    if (!select) return;
    select.innerHTML = '';
    bells.forEach(function (bell) {
      var option = document.createElement('option');
      option.value = bell.id;
      option.textContent = bell.name + ' (' + bell.status + ')';
      select.appendChild(option);
    });
  }

  function populateGear(selectId) {
    var select = document.getElementById(selectId);
    if (!select) return;
    select.innerHTML = '';
    gear.forEach(function (item) {
      var option = document.createElement('option');
      option.value = item.id;
      option.textContent = item.name + ' - ' + item.kind;
      select.appendChild(option);
    });
  }

  function renderSeals() {
    var tbody = document.getElementById('seal-rows');
    var empty = document.getElementById('seal-empty');
    if (!tbody) return;
    var seals = getSeals();
    tbody.innerHTML = '';
    if (!seals.length) {
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    seals.forEach(function (seal) {
      var bell = bellById(seal.bellId);
      var row = document.createElement('tr');
      row.innerHTML = '<td>' + (bell ? bell.name : seal.bellId) + '</td><td>' + sealBadge(seal.result) + '</td><td>' + seal.date + '</td>';
      tbody.appendChild(row);
    });
  }

  function handleSealSubmit(event) {
    event.preventDefault();
    var bellId = document.getElementById('seal-bell').value;
    var result = document.getElementById('seal-result').value;
    var date = document.getElementById('seal-date').value;
    if (!bellId || !result || !date) {
      setStatus('Complete all seal check fields.', 'error');
      return;
    }
    var seals = getSeals();
    seals.push({ id: 'seal-' + Date.now(), bellId: bellId, result: result, date: date });
    if (writeStorage(STORAGE.seals, seals)) {
      renderSeals();
      setStatus('Seal check recorded.', 'success');
      event.target.reset();
    } else {
      setStatus('Could not save seal check.', 'error');
    }
  }

  function renderDives() {
    var container = document.getElementById('dive-cards');
    var empty = document.getElementById('dive-empty');
    if (!container) return;
    var dives = getDives();
    container.innerHTML = '';
    if (!dives.length) {
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    var byBell = {};
    dives.forEach(function (dive) {
      if (!byBell[dive.bellId]) byBell[dive.bellId] = [];
      byBell[dive.bellId].push(dive);
    });
    Object.keys(byBell).forEach(function (bellId) {
      var bell = bellById(bellId);
      var card = document.createElement('article');
      card.className = 'card dive-card';
      var items = byBell[bellId].map(function (dive) {
        return '<li>Crew ' + dive.crew + ', ' + dive.depth + ' m, ' + dive.date + '</li>';
      }).join('');
      card.innerHTML = '<h3>' + (bell ? bell.name : bellId) + '</h3><ul>' + items + '</ul>';
      container.appendChild(card);
    });
  }

  function handleDiveSubmit(event) {
    event.preventDefault();
    var bellId = document.getElementById('dive-bell').value;
    var crew = Number(document.getElementById('dive-crew').value);
    var depth = Number(document.getElementById('dive-depth').value);
    var date = document.getElementById('dive-date').value;
    var bell = bellById(bellId);

    if (!bell || !isReady(bell)) {
      setStatus('Bell is not ready.', 'error');
      return;
    }
    if (!Number.isInteger(crew) || crew < 1 || crew > 6) {
      setStatus('Enter a crew size from 1 to 6.', 'error');
      return;
    }
    if (!Number.isInteger(depth) || depth < 1 || depth > 60) {
      setStatus('Enter 1 to 60 metres.', 'error');
      return;
    }
    if (depth > bell.depthRatingM) {
      setStatus('Depth is above the bell rating.', 'error');
      return;
    }
    if (!date) {
      setStatus('Enter a dive date.', 'error');
      return;
    }

    var dives = getDives();
    dives.push({ id: 'dive-' + Date.now(), bellId: bellId, crew: crew, depth: depth, date: date });
    if (writeStorage(STORAGE.dives, dives)) {
      renderDives();
      setStatus('Dive logged.', 'success');
      event.target.reset();
    } else {
      setStatus('Could not save dive.', 'error');
    }
  }

  function activeLoanForGear(gearId) {
    return getLoans().some(function (loan) { return loan.gearId === gearId && !loan.returned; });
  }

  function handleLoanSubmit(event) {
    event.preventDefault();
    var borrower = document.getElementById('loan-borrower').value.trim();
    var gearId = document.getElementById('loan-gear').value;
    var due = document.getElementById('loan-due').value;

    if (borrower.length < 2 || borrower.length > 40) {
      setStatus('Enter a borrower name.', 'error');
      return;
    }
    if (activeLoanForGear(gearId)) {
      setStatus('Gear already on loan.', 'error');
      return;
    }
    if (!due) {
      setStatus('Enter a due date.', 'error');
      return;
    }

    var loans = getLoans();
    loans.push({ id: 'loan-' + Date.now(), borrower: borrower, gearId: gearId, due: due, returned: false });
    if (writeStorage(STORAGE.loans, loans)) {
      renderLoans();
      setStatus('Gear loan recorded.', 'success');
      event.target.reset();
    } else {
      setStatus('Could not save loan.', 'error');
    }
  }

  function renderLoans() {
    var tbody = document.getElementById('loan-rows');
    var empty = document.getElementById('loan-empty');
    var chart = document.getElementById('loan-chart');
    if (!tbody) return;
    var loans = getLoans();
    tbody.innerHTML = '';
    if (!loans.length) {
      if (empty) empty.hidden = false;
    } else {
      if (empty) empty.hidden = true;
    }

    loans.forEach(function (loan) {
      var item = gearById(loan.gearId);
      var overdue = !loan.returned && loan.due < today();
      var row = document.createElement('tr');
      if (loan.returned) row.className = 'loan-row returned';
      row.innerHTML =
        '<td>' + loan.borrower + '</td>' +
        '<td>' + (item ? item.name : loan.gearId) + '</td>' +
        '<td>' + loan.due + '</td>' +
        '<td>' + (loan.returned ? 'Returned' : (overdue ? '<span class="badge overdue">Overdue</span>' : 'On loan')) + '</td>' +
        '<td>' + (loan.returned ? '-' : '<button type="button" data-action="return-loan" data-id="' + loan.id + '">Mark returned</button>') + '</td>';
      tbody.appendChild(row);
    });

    if (chart) {
      var counts = { Helmet: 0, Hose: 0, Weight: 0 };
      loans.forEach(function (loan) {
        var item = gearById(loan.gearId);
        if (item && Object.prototype.hasOwnProperty.call(counts, item.kind)) counts[item.kind] += 1;
      });
      var max = Math.max(1, counts.Helmet, counts.Hose, counts.Weight);
      var bars = Object.keys(counts).map(function (kind) {
        var height = Math.round((counts[kind] / max) * 100);
        return '<g>' +
          '<rect x="0" y="' + (120 - height) + '" width="60" height="' + height + '" fill="#1E3A8A" rx="6"></rect>' +
          '<text x="30" y="' + (112 - height) + '" text-anchor="middle" fill="#1f2937" font-size="12">' + counts[kind] + '</text>' +
          '<text x="30" y="145" text-anchor="middle" fill="#57534E" font-size="12">' + kind + '</text>' +
          '</g>';
      }).join('');
      chart.innerHTML = '<svg viewBox="0 0 240 160" role="img" aria-label="Loans per gear kind" width="100%" height="160">' +
        '<line x1="10" y1="120" x2="230" y2="120" stroke="#d6d3d1" stroke-width="2"></line>' + bars.replace(/<g>/g, function (_, i) { return '<g transform="translate(' + (20 + i * 70) + ',0)">'; }) +
        '</svg>';
    }
  }

  function handleLoanClick(event) {
    var button = event.target.closest('[data-action="return-loan"]');
    if (!button) return;
    var id = button.getAttribute('data-id');
    var loans = getLoans();
    var loan = loans.find(function (item) { return item.id === id; });
    if (!loan) return;
    loan.returned = true;
    if (writeStorage(STORAGE.loans, loans)) {
      renderLoans();
      setStatus('Loan marked returned.', 'success');
    } else {
      setStatus('Could not update loan.', 'error');
    }
  }

  function init() {
    try { ensureSeed(); } catch (error) {}
    var page = document.body ? document.body.dataset.page : '';

    if (page === 'index') {
      renderIndex();
    } else if (page === 'seals') {
      populateBells('seal-bell');
      renderSeals();
      var sealForm = document.getElementById('seal-form');
      if (sealForm) sealForm.addEventListener('submit', handleSealSubmit);
      setStatus('Seal checks loaded.', 'success');
    } else if (page === 'dives') {
      populateBells('dive-bell');
      renderDives();
      var diveForm = document.getElementById('dive-form');
      if (diveForm) diveForm.addEventListener('submit', handleDiveSubmit);
      setStatus('Dive log loaded.', 'success');
    } else if (page === 'loans') {
      populateGear('loan-gear');
      renderLoans();
      var loanForm = document.getElementById('loan-form');
      if (loanForm) loanForm.addEventListener('submit', handleLoanSubmit);
      var loanRows = document.getElementById('loan-rows');
      if (loanRows) loanRows.addEventListener('click', handleLoanClick);
      setStatus('Equipment loans loaded.', 'success');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
