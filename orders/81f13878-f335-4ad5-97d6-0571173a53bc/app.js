(function () {
  'use strict';
  var STORAGE_KEY = 'reedbank.care';
  var memoryEntries = [];
  var entries = [];
  var filterName = '';
  var audioCtx = null;
  var activeNodes = [];
  var initialized = false;

  var LAYOUT = {
    C:  ['C4','E4','G4','C5','E5','G5','C6','E6','G6','C7'],
    D:  ['D4','F#4','A4','D5','F#5','A5','D6','F#6','A6','D7'],
    E:  ['E4','G#4','B4','E5','G#5','B5','E6','G#6','B6','E7'],
    F:  ['F4','A4','C5','F5','A5','C6','F6','A6','C7','F7'],
    G:  ['G4','B4','D5','G5','B5','D6','G6','B6','D7','G7'],
    A:  ['A4','C#5','E5','A5','C#6','E6','A6','C#7','E7','A7'],
    Bb: ['Bb4','D5','F5','Bb5','D6','F6','Bb6','D7','F7','Bb7']
  };
  var DRAW = {
    C:  ['D4','G4','B4','D5','F5','A5','B5','D6','F6','A6'],
    D:  ['E4','A4','C#5','E5','G5','B5','C#6','E6','G6','B6'],
    E:  ['F#4','B4','D#5','F#5','A5','C#6','D#6','F#6','A6','C#7'],
    F:  ['G4','C5','E5','G5','Bb5','D6','E6','G6','Bb6','D7'],
    G:  ['A4','D5','F#5','A5','C6','E6','F#6','A6','C7','E7'],
    A:  ['B4','E5','G#5','B5','D6','F#6','G#6','B6','D7','F#7'],
    Bb: ['C5','F5','A5','C6','Eb6','G6','A6','C7','Eb7','G7']
  };

  var NOTE_FREQ = {
    'C4':261.63,'D4':293.66,'E4':329.63,'F4':349.23,'G4':392.00,'A4':440.00,'B4':493.88,
    'Bb4':466.16,'C#4':277.18,'F#4':369.99,'G#4':415.30,'A#4':466.16,'D#4':311.13,
    'C5':523.25,'D5':587.33,'E5':659.25,'F5':698.46,'G5':783.99,'A5':880.00,'B5':987.77,
    'Bb5':932.33,'C#5':554.37,'F#5':739.99,'G#5':830.61,'A#5':932.33,'D#5':622.25,
    'C6':1046.50,'D6':1174.66,'E6':1318.51,'F6':1396.91,'G6':1567.98,'A6':1760.00,'B6':1975.53,
    'Bb6':1864.66,'C#6':1108.73,'F#6':1479.98,'G#6':1661.22,'A#6':1864.66,'D#6':1244.51,
    'C7':2093.00,'D7':2349.32,'E7':2637.02,'F7':2793.83,'G7':3135.96,'A7':3520.00,'B7':3951.07,
    'Bb7':3729.31,'C#7':2217.46,'F#7':2959.96,'G#7':3322.44,'A#7':3729.31,'D#7':2489.02,
    'Eb6':1244.51,'Eb7':2489.02
  };

  function storageAvailable() {
    try {
      var t = '__rb_test__';
      window.localStorage.setItem(t, t);
      window.localStorage.removeItem(t);
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadEntries() {
    if (storageAvailable()) {
      try {
        var raw = window.localStorage.getItem(STORAGE_KEY);
        entries = raw ? JSON.parse(raw) : [];
      } catch (e) {
        entries = [];
      }
    } else {
      entries = memoryEntries.slice();
    }
  }

  function saveEntries() {
    if (storageAvailable()) {
      try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); } catch (e) {}
    } else {
      memoryEntries = entries.slice();
    }
  }

  function setStatus(msg) {
    var el = document.getElementById('status');
    if (el) el.textContent = msg;
  }

  function playNote(note) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      stopAll();
      var freq = NOTE_FREQ[note] || 440;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.frequency.value = freq;
      osc.type = 'triangle';
      gain.gain.value = 0.25;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      activeNodes.push({ osc: osc, gain: gain });
      setTimeout(function () { stopAll(); }, 2000);
    } catch (e) {
      setStatus('Audio unavailable.');
    }
  }

  function stopAll() {
    activeNodes.forEach(function (n) {
      try { n.osc.stop(); } catch (e) {}
    });
    activeNodes = [];
  }

  function renderHoles() {
    var key = document.getElementById('key-select').value;
    var blows = LAYOUT[key];
    var draws = DRAW[key];
    var group = document.getElementById('hole-group');
    group.innerHTML = '';
    for (var i = 0; i < 10; i++) {
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', 20 + i * 50);
      rect.setAttribute('y', 20);
      rect.setAttribute('width', 40);
      rect.setAttribute('height', 80);
      rect.setAttribute('rx', 6);
      rect.setAttribute('class', 'hole');
      rect.setAttribute('data-hole', String(i + 1));
      rect.addEventListener('click', (function (h) { return function () { playNote(blows[h - 1]); }; })(i + 1));
      var text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', 40 + i * 50);
      text.setAttribute('y', 60);
      text.setAttribute('class', 'hole-label');
      text.textContent = String(i + 1);
      g.appendChild(rect);
      g.appendChild(text);
      group.appendChild(g);
    }
    var container = document.getElementById('hole-notes');
    container.innerHTML = '';
    for (var j = 0; j < 10; j++) {
      var div = document.createElement('div');
      div.className = 'hole-note';
      div.innerHTML = '<strong>Hole ' + (j + 1) + '</strong>' +
        '<span>Blow: ' + blows[j] + '</span><br><span>Draw: ' + draws[j] + '</span>' +
        '<button type="button" data-blow="' + (j + 1) + '">Play blow</button>' +
        '<button type="button" data-draw="' + (j + 1) + '">Play draw</button>';
      container.appendChild(div);
    }
    container.querySelectorAll('[data-blow]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var h = parseInt(btn.getAttribute('data-blow'), 10);
        playNote(blows[h - 1]);
      });
    });
    container.querySelectorAll('[data-draw]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var h = parseInt(btn.getAttribute('data-draw'), 10);
        playNote(draws[h - 1]);
      });
    });
  }

  function playBlow(hole) {
    var key = document.getElementById('key-select').value;
    playNote(LAYOUT[key][hole - 1]);
  }

  function playDraw(hole) {
    var key = document.getElementById('key-select').value;
    playNote(DRAW[key][hole - 1]);
  }

  function renderHoleCounts() {
    var counts = {};
    for (var i = 1; i <= 10; i++) counts[i] = 0;
    entries.forEach(function (e) { if (counts[e.hole] !== undefined) counts[e.hole]++; });
    var el = document.getElementById('hole-counts');
    if (!el) return;
    el.textContent = 'Hole counts: ' + Object.keys(counts).map(function (h) { return h + ':' + counts[h]; }).join('  ');
  }

  function renderCareLog() {
    var list = document.getElementById('care-log');
    if (!list) return;
    list.innerHTML = '';
    var filtered = filterName ? entries.filter(function (e) { return e.name === filterName; }) : entries;
    if (filtered.length === 0) {
      var li = document.createElement('li');
      li.textContent = 'No care entries.';
      list.appendChild(li);
      return;
    }
    filtered.forEach(function (e) {
      var li = document.createElement('li');
      li.textContent = e.name + ' — hole ' + e.hole + ' ' + e.reed + ' ' + e.action;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Delete';
      btn.addEventListener('click', function () { deleteCareEntry(e.id); });
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  function saveCareEntry(entry) {
    var id = Date.now() + '-' + Math.random().toString(36).slice(2);
    var rec = { id: id, name: entry.name, hole: entry.hole, reed: entry.reed, action: entry.action };
    entries.push(rec);
    saveEntries();
    renderCareLog();
    renderHoleCounts();
    setStatus('Care entry saved.');
    var form = document.getElementById('care-form');
    if (form) {
      var inputs = form.querySelectorAll('input, select');
      inputs.forEach(function (inp) { if (inp.type !== 'submit' && inp.type !== 'reset') inp.value = inp.tagName === 'SELECT' ? inp.options[0].value : ''; });
    }
  }

  function deleteCareEntry(id) {
    entries = entries.filter(function (e) { return e.id !== id; });
    saveEntries();
    renderCareLog();
    renderHoleCounts();
    setStatus('Entry deleted.');
  }

  function setCareFilter(name) {
    filterName = name || '';
    renderCareLog();
  }

  function bindEvents() {
    var keySelect = document.getElementById('key-select');
    if (keySelect) keySelect.addEventListener('change', renderHoles);

    var form = document.getElementById('care-form');
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var name = document.getElementById('harmonica-name').value.trim();
        var hole = parseInt(document.getElementById('hole-number').value, 10);
        var reed = document.getElementById('reed-type').value;
        var action = document.getElementById('action-taken').value;
        if (name.length < 2 || name.length > 40) { setStatus('Name must be 2-40 characters.'); return; }
        if (isNaN(hole) || hole < 1 || hole > 10) { setStatus('Hole must be 1-10.'); return; }
        saveCareEntry({ name: name, hole: hole, reed: reed, action: action });
      });
    }

    var resetBtn = document.getElementById('reset-form');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        var form2 = document.getElementById('care-form');
        if (form2) {
          form2.querySelectorAll('input, select').forEach(function (inp) {
            if (inp.id === 'harmonica-name') inp.value = '';
            if (inp.id === 'hole-number') inp.value = '';
            if (inp.id === 'reed-type') inp.value = 'blow';
            if (inp.id === 'action-taken') inp.value = 'cleaned';
          });
        }
      });
    }

    var filterInput = document.getElementById('care-filter');
    if (filterInput) {
      filterInput.addEventListener('input', function () { setCareFilter(filterInput.value.trim()); });
    }

    var clearBtn = document.getElementById('clear-filter');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (filterInput) filterInput.value = '';
        setCareFilter('');
      });
    }
  }

  function init() {
    loadEntries();
    renderHoles();
    renderCareLog();
    renderHoleCounts();
    if (!initialized) {
      bindEvents();
      initialized = true;
    }
    setStatus('Ready.');
  }

  var Reedbank = {
    init: init,
    playBlow: playBlow,
    playDraw: playDraw,
    saveCareEntry: saveCareEntry,
    deleteCareEntry: deleteCareEntry,
    setCareFilter: setCareFilter,
    renderCareLog: renderCareLog,
    renderHoleCounts: renderHoleCounts,
    setStatus: setStatus
  };

  if (typeof window !== 'undefined') {
    window.Reedbank = Reedbank;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Reedbank;
  }
})();
