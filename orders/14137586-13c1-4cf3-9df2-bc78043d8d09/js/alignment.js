(function () {
  'use strict';

  var BrassData = window.BrassData || {};
  var keys = (BrassData.storageKeys || { scopes: 'brasswell.scopes', alignments: 'brasswell.alignments' });
  var sampleScopes = Array.isArray(BrassData.sampleScopes) ? BrassData.sampleScopes.slice() : [];
  var Brasswell = window.Brasswell || {};

  function readJson(key, fallback) {
    if (typeof Brasswell.readJson === 'function') return Brasswell.readJson(key, fallback);
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    if (typeof Brasswell.writeJson === 'function') return Brasswell.writeJson(key, value);
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function setStatus(message, type) {
    if (typeof Brasswell.setStatus === 'function') {
      Brasswell.setStatus(message, type);
      return;
    }
    var status = document.getElementById('status');
    if (status) {
      status.textContent = message;
      status.classList.remove('error', 'success');
      if (type) status.classList.add(type);
    }
  }

  var sessions = [];
  var scopes = [];
  var scopeSelect = null;
  var dateInput = null;
  var upperInput = null;
  var lowerInput = null;
  var list = null;
  var emptyState = null;
  var latestStatus = null;
  var chart = null;

  function loadScopes() {
    var stored = readJson(keys.scopes, null);
    scopes = Array.isArray(stored) ? stored : sampleScopes.slice();
  }

  function loadSessions() {
    var stored = readJson(keys.alignments, null);
    sessions = Array.isArray(stored) ? stored : [];
  }

  function saveSessions() {
    if (writeJson(keys.alignments, sessions)) {
      setStatus('Alignment session saved.', 'success');
    } else {
      setStatus('Alignment session could not be saved locally.', 'error');
    }
  }

  function scopeName(id) {
    var found = scopes.filter(function (scope) { return scope.id === id; })[0];
    return found ? found.name : 'Unknown periscope';
  }

  function populateScopes() {
    if (!scopeSelect) return;
    scopeSelect.innerHTML = '';
    scopes.forEach(function (scope) {
      var option = document.createElement('option');
      option.value = scope.id;
      option.textContent = scope.name;
      scopeSelect.appendChild(option);
    });
  }

  function sessionStatus(upper, lower) {
    return Math.abs(upper) <= 0.5 && Math.abs(lower) <= 0.5 ? 'aligned' : 'needs adjustment';
  }

  function latestForScope(id) {
    var matches = sessions.filter(function (session) { return session.scopeId === id; });
    return matches.length ? matches[matches.length - 1] : null;
  }

  function updateLatestStatus() {
    if (!latestStatus || !scopeSelect) return;
    var session = latestForScope(scopeSelect.value);
    if (!session) {
      latestStatus.textContent = 'No alignment session recorded yet.';
      latestStatus.classList.remove('error', 'success');
      return;
    }
    latestStatus.textContent = scopeName(session.scopeId) + ': ' + session.status + ' on ' + session.date + ' (upper ' + session.upperError + '°, lower ' + session.lowerError + '°).';
    latestStatus.classList.remove('error', 'success');
    latestStatus.classList.add(session.status === 'aligned' ? 'success' : 'error');
  }

  function renderChart() {
    if (!chart) return;
    while (chart.firstChild) chart.removeChild(chart.firstChild);
    var baseline = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    baseline.setAttribute('x1', '20');
    baseline.setAttribute('y1', '90');
    baseline.setAttribute('x2', '300');
    baseline.setAttribute('y2', '90');
    baseline.setAttribute('class', 'mirror');
    chart.appendChild(baseline);
    sessions.forEach(function (session, index) {
      var x = 30 + index * 24;
      if (x > 290) return;
      var upperY = 90 - session.upperError * 12;
      var lowerY = 90 - session.lowerError * 12;
      var upper = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      upper.setAttribute('cx', String(x));
      upper.setAttribute('cy', String(upperY));
      upper.setAttribute('r', '4');
      upper.setAttribute('fill', '#172554');
      chart.appendChild(upper);
      var lower = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      lower.setAttribute('cx', String(x));
      lower.setAttribute('cy', String(lowerY));
      lower.setAttribute('r', '4');
      lower.setAttribute('fill', '#365314');
      chart.appendChild(lower);
    });
  }

  function renderSessions() {
    if (!list) return;
    list.innerHTML = '';
    sessions.forEach(function (session) {
      var card = document.createElement('article');
      card.className = 'card';
      card.innerHTML =
        '<h3>' + scopeName(session.scopeId) + '</h3>' +
        '<p>Date: ' + session.date + '</p>' +
        '<p>Upper error: ' + session.upperError + '°</p>' +
        '<p>Lower error: ' + session.lowerError + '°</p>' +
        '<p>Status: ' + session.status + '</p>' +
        '<button type="button" class="danger" data-delete-alignment="' + session.id + '">Delete session</button>';
      list.appendChild(card);
    });
    if (emptyState) emptyState.hidden = sessions.length !== 0;
    renderChart();
    updateLatestStatus();
  }

  function addSession(event) {
    event.preventDefault();
    var scopeId = scopeSelect ? scopeSelect.value : '';
    var date = dateInput ? dateInput.value : '';
    var upper = Number(upperInput ? upperInput.value : '');
    var lower = Number(lowerInput ? lowerInput.value : '');
    if (!scopeId) {
      setStatus('Select a periscope.', 'error');
      return;
    }
    if (!date) {
      setStatus('Enter a session date.', 'error');
      return;
    }
    if (!Number.isFinite(upper) || upper < -5 || upper > 5) {
      setStatus('Enter an upper mirror error from -5 to +5 degrees.', 'error');
      return;
    }
    if (!Number.isFinite(lower) || lower < -5 || lower > 5) {
      setStatus('Enter a lower mirror error from -5 to +5 degrees.', 'error');
      return;
    }
    sessions.push({
      id: 'alignment-' + Date.now(),
      scopeId: scopeId,
      date: date,
      upperError: upper,
      lowerError: lower,
      status: sessionStatus(upper, lower)
    });
    if (dateInput) dateInput.value = '';
    if (upperInput) upperInput.value = '';
    if (lowerInput) lowerInput.value = '';
    saveSessions();
    renderSessions();
  }

  function deleteSession(id) {
    sessions = sessions.filter(function (session) { return session.id !== id; });
    if (writeJson(keys.alignments, sessions)) {
      setStatus('Alignment session deleted.', 'success');
    } else {
      setStatus('Alignment session could not be updated locally.', 'error');
    }
    renderSessions();
  }

  function bindEvents() {
    var form = document.getElementById('alignment-form');
    if (form) form.addEventListener('submit', addSession);
    if (list) {
      list.addEventListener('click', function (event) {
        var target = event.target;
        if (target && target.getAttribute && target.getAttribute('data-delete-alignment')) {
          deleteSession(target.getAttribute('data-delete-alignment'));
        }
      });
    }
    if (scopeSelect) scopeSelect.addEventListener('change', updateLatestStatus);
  }

  function init() {
    scopeSelect = document.getElementById('alignment-scope');
    dateInput = document.getElementById('alignment-date');
    upperInput = document.getElementById('upper-error');
    lowerInput = document.getElementById('lower-error');
    list = document.getElementById('alignment-list');
    emptyState = document.getElementById('alignment-empty');
    latestStatus = document.getElementById('latest-status');
    chart = document.getElementById('alignment-chart');
    loadScopes();
    loadSessions();
    populateScopes();
    bindEvents();
    renderSessions();
  }

  var api = {
    loadScopes: loadScopes,
    loadSessions: loadSessions,
    saveSessions: saveSessions,
    renderSessions: renderSessions,
    addSession: addSession,
    deleteSession: deleteSession,
    getSessions: function () { return sessions.slice(); }
  };

  window.BrasswellAlignment = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
