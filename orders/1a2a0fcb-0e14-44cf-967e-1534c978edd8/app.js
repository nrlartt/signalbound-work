(function () {
  'use strict';

  const STORAGE_KEY = 'dronewell.sessions';
  const TONE_TIMEOUT = 60000;
  const DEFAULT_PITCH = 466;

  const state = {
    root: null,
    sessions: [],
    storageAvailable: true,
    editingId: null,
    filter: '',
    audioContext: null,
    oscillators: { bass: null, tenorLeft: null, tenorRight: null },
    gains: { bass: null, tenorLeft: null, tenorRight: null },
    timeoutId: null,
    initialized: false
  };

  function $(selector, root) { return (root || state.root || document).querySelector(selector); }
  function $all(selector, root) { return Array.from((root || state.root || document).querySelectorAll(selector)); }

  function setStatus(message) {
    let el = $('#status-message');
    if (el) el.textContent = message;
  }

  function readStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      state.storageAvailable = false;
      return [];
    }
  }

  function writeStorage(sessions) {
    state.sessions = sessions;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
      state.storageAvailable = true;
    } catch (e) {
      state.storageAvailable = false;
    }
  }

  function isValidSession(entry) {
    if (!entry || typeof entry !== 'object') return false;
    const tune = String(entry.tune || '').trim();
    const minutes = Number(entry.minutes);
    const comfort = Number(entry.comfort);
    return tune.length >= 2 && tune.length <= 50 &&
      Number.isInteger(minutes) && minutes >= 1 && minutes <= 180 &&
      Number.isInteger(comfort) && comfort >= 1 && comfort <= 5;
  }

  function currentWeekStart() {
    const now = new Date();
    const day = now.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const start = new Date(now);
    start.setDate(now.getDate() + diff);
    start.setHours(0, 0, 0, 0);
    return start;
  }

  function isCurrentWeek(isoDate) {
    return new Date(isoDate) >= currentWeekStart();
  }

  function renderSessions() {
    const list = $('#session-list');
    const empty = $('#empty-state');
    if (!list) return;
    const filter = state.filter.trim().toLowerCase();
    const visible = state.sessions.filter(function (s) {
      return !filter || String(s.tune).toLowerCase().indexOf(filter) !== -1;
    });
    list.innerHTML = '';
    visible.forEach(function (s) {
      const li = document.createElement('li');
      li.innerHTML =
        '<strong></strong> <span></span> <span></span>' +
        '<div class="session-actions">' +
        '<button type="button" data-action="edit" data-id="' + s.id + '">Edit</button>' +
        '<button type="button" data-action="delete" data-id="' + s.id + '">Delete</button>' +
        '</div>';
      const strong = li.querySelector('strong');
      const spans = li.querySelectorAll('span');
      strong.textContent = s.tune;
      spans[0].textContent = s.minutes + ' min';
      spans[1].textContent = 'comfort ' + s.comfort + '/5';
      list.appendChild(li);
    });
    if (empty) empty.hidden = visible.length !== 0;

    const total = visible.reduce(function (sum, s) {
      return isCurrentWeek(s.date) ? sum + Number(s.minutes) : sum;
    }, 0);
    const totalEl = $('#week-total');
    if (totalEl) totalEl.textContent = 'Total this week: ' + total + ' minutes';
  }

  function loadSessions() {
    setStatus('Loading sessions...');
    try {
      state.sessions = readStorage();
      renderSessions();
      setStatus(state.storageAvailable ? 'Sessions loaded.' : 'Storage blocked; using memory only.');
    } catch (e) {
      setStatus('Could not load sessions. Try again.');
    }
  }

  function addSession(entry) {
    if (!isValidSession(entry)) throw new Error('Invalid session');
    let session = {
      id: 's' + Date.now() + Math.random().toString(36).slice(2),
      tune: String(entry.tune).trim(),
      minutes: Number(entry.minutes),
      comfort: Number(entry.comfort),
      date: new Date().toISOString()
    };
    writeStorage(state.sessions.concat([session]));
    renderSessions();
    return session;
  }

  function updateSession(id, entry) {
    if (!isValidSession(entry)) throw new Error('Invalid session');
    const index = state.sessions.findIndex(function (s) { return s.id === id; });
    if (index === -1) throw new Error('Session not found');
    const updated = Object.assign({}, state.sessions[index], {
      tune: String(entry.tune).trim(),
      minutes: Number(entry.minutes),
      comfort: Number(entry.comfort)
    });
    const next = state.sessions.slice();
    next[index] = updated;
    writeStorage(next);
    renderSessions();
    return updated;
  }

  function deleteSession(id) {
    writeStorage(state.sessions.filter(function (s) { return s.id !== id; }));
    renderSessions();
  }

  function setWeekFilter(tuneName) {
    state.filter = tuneName || '';
    let input = $('#week-filter');
    if (input) input.value = state.filter;
    renderSessions();
  }

  function getPitch() {
    const input = $('#pitch-input');
    let value = Number(input ? input.value : DEFAULT_PITCH);
    if (!Number.isFinite(value) || value < 440 || value > 480) value = DEFAULT_PITCH;
    return Math.round(value);
  }

  function ensureAudio() {
    if (state.audioContext) return state.audioContext;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) throw new Error('Web Audio not supported');
    state.audioContext = new Ctx();
    return state.audioContext;
  }

  function makeDrone(frequency, gainNode) {
    const ctx = state.audioContext;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    gain.gain.value = Number($('#volume-input').value) / 100;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    return { osc: osc, gain: gain };
  }

  function highlightDrone(id, active) {
    const el = $('#' + id);
    if (!el) return;
    if (active) el.classList.add('drone-active');
    else el.classList.remove('drone-active');
  }

  function stopAll() {
    Object.keys(state.oscillators).forEach(function (key) {
      const node = state.oscillators[key];
      if (node) {
        try { node.stop(); } catch (e) {}
        try { node.disconnect(); } catch (e) {}
      }
      state.oscillators[key] = null;
      state.gains[key] = null;
    });
    highlightDrone('bass-drone', false);
    highlightDrone('tenor-left', false);
    highlightDrone('tenor-right', false);
    if (state.timeoutId) {
      clearTimeout(state.timeoutId);
      state.timeoutId = null;
    }
    setStatus('All tones stopped.');
  }

  function startTimeout() {
    if (state.timeoutId) clearTimeout(state.timeoutId);
    state.timeoutId = setTimeout(stopAll, TONE_TIMEOUT);
  }

  function startDrone(kind) {
    try {
      ensureAudio();
      if (state.audioContext.state === 'suspended') state.audioContext.resume();
      const pitch = getPitch();
      let volume = Number($('#volume-input').value) / 100;
      if (kind === 'bass') {
        if (!$('#toggle-bass').checked) { setStatus('Bass toggle is off.'); return; }
        if (state.oscillators.bass) { try { state.oscillators.bass.stop(); } catch (e) {} }
        let drone = makeDrone(pitch, null);
        state.oscillators.bass = drone.osc;
        state.gains.bass = drone.gain;
        drone.gain.gain.value = volume;
        highlightDrone('bass-drone', true);
      } else if (kind === 'tenor') {
        if (!$('#toggle-tenor-left').checked && !$('#toggle-tenor-right').checked) {
          setStatus('Tenor toggles are off.'); return;
        }
        if ($('#toggle-tenor-left').checked) {
          if (state.oscillators.tenorLeft) { try { state.oscillators.tenorLeft.stop(); } catch (e) {} }
          let drone = makeDrone(pitch * 2, null);
          state.oscillators.tenorLeft = drone.osc;
          state.gains.tenorLeft = drone.gain;
          drone.gain.gain.value = volume;
          highlightDrone('tenor-left', true);
        }
        if ($('#toggle-tenor-right').checked) {
          if (state.oscillators.tenorRight) { try { state.oscillators.tenorRight.stop(); } catch (e) {} }
          const drone = makeDrone(pitch * 2, null);
          state.oscillators.tenorRight = drone.osc;
          state.gains.tenorRight = drone.gain;
          drone.gain.gain.value = volume;
          highlightDrone('tenor-right', true);
        }
      }
      startTimeout();
      setStatus('Tone started at ' + pitch + ' Hz.');
    } catch (e) {
      setStatus('Could not start tone: ' + (e && e.message ? e.message : 'unsupported browser.'));
    }
  }

  function updateVolume() {
    const volume = Number($('#volume-input').value) / 100;
    Object.keys(state.gains).forEach(function (key) {
      if (state.gains[key]) state.gains[key].gain.value = volume;
    });
  }

  function bindEvents(root) {
    const pitchInput = $('#pitch-input', root);
    if (pitchInput) {
      pitchInput.addEventListener('input', function () {
        const value = getPitch();
        const display = $('#pitch-value', root);
        if (display) display.textContent = value + ' Hz';
      });
    }
    const volumeInput = $('#volume-input', root);
    if (volumeInput) volumeInput.addEventListener('input', updateVolume);

    $all('button', root).forEach(function (button) {
      button.addEventListener('click', function () {
        const action = button.getAttribute('data-action');
        if (action === 'start-bass') startDrone('bass');
        else if (action === 'start-tenor') startDrone('tenor');
        else if (action === 'stop-all') stopAll();
        else if (action === 'retry-load') loadSessions();
        else if (action === 'edit') {
          const id = button.getAttribute('data-id');
          const session = state.sessions.find(function (s) { return s.id === id; });
          if (!session) return;
          state.editingId = id;
          $('#tune-input').value = session.tune;
          $('#minutes-input').value = session.minutes;
          $('#comfort-input').value = session.comfort;
          $('#save-session').textContent = 'Update session';
          setStatus('Editing session.');
        } else if (action === 'delete') {
          deleteSession(button.getAttribute('data-id'));
          setStatus('Session deleted.');
        }
      });
    });

    const form = $('#session-form', root);
    if (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        const entry = {
          tune: $('#tune-input').value,
          minutes: $('#minutes-input').value,
          comfort: $('#comfort-input').value
        };
        try {
          if (state.editingId) {
            updateSession(state.editingId, entry);
            state.editingId = null;
            $('#save-session').textContent = 'Save session';
            setStatus('Session updated.');
          } else {
            addSession(entry);
            setStatus('Session saved.');
          }
          form.reset();
          $('#comfort-input').value = '3';
        } catch (e) {
          setStatus('Invalid session: tune 2-50 chars, minutes 1-180, comfort 1-5.');
        }
      });
    }

    const filterInput = $('#week-filter', root);
    if (filterInput) {
      filterInput.addEventListener('input', function () {
        setWeekFilter(filterInput.value);
      });
    }
  }

  function init(rootDocument) {
    state.root = rootDocument || document;
    if (state.initialized) return window.DronewellApp;
    state.initialized = true;
    bindEvents(state.root);
    loadSessions();
    return window.DronewellApp;
  }

  const api = {
    init: init,
    startDrone: startDrone,
    stopAll: stopAll,
    addSession: addSession,
    updateSession: updateSession,
    deleteSession: deleteSession,
    setWeekFilter: setWeekFilter
  };

  window.DronewellApp = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(document); });
  } else {
    init(document);
  }
})();
