(function () {
  'use strict';

  var STORAGE_KEY = 'semaphore.practice';
  var positions = {
    A: [0, 45], B: [0, 90], C: [0, 135], D: [0, 180], E: [45, 90],
    F: [45, 135], G: [45, 180], H: [90, 135], I: [90, 180], J: [135, 180],
    K: [0, 225], L: [0, 270], M: [0, 315], N: [45, 225], O: [45, 270],
    P: [45, 315], Q: [90, 225], R: [90, 270], S: [90, 315], T: [135, 225],
    U: [135, 270], V: [135, 315], W: [180, 225], X: [180, 270],
    Y: [180, 315], Z: [225, 270], ' ': [0, 0]
  };

  var practices = [];
  var sequence = [];
  var currentIndex = 0;
  var filterLetter = '';

  function safeStorage() {
    try {
      var testKey = '__semaphore_test__';
      localStorage.setItem(testKey, '1');
      localStorage.removeItem(testKey);
      return localStorage;
    } catch (e) {
      return null;
    }
  }

  function loadPractices() {
    var storage = safeStorage();
    if (storage) {
      try {
        practices = JSON.parse(storage.getItem(STORAGE_KEY) || '[]');
      } catch (e) {
        practices = [];
      }
    }
    if (!Array.isArray(practices)) practices = [];
    renderPractices();
    return practices;
  }

  function savePractices() {
    var storage = safeStorage();
    if (storage) {
      try { storage.setItem(STORAGE_KEY, JSON.stringify(practices)); } catch (e) {}
    }
  }

  function makeSignalSvg(leftAngle, rightAngle, small) {
    var size = small ? 64 : 180;
    var cx = size / 2;
    var cy = size * 0.55;
    var arm = size * 0.34;
    var flag = size * 0.12;
    function armPath(angle, side) {
      var rad = (angle - 90) * Math.PI / 180;
      var x = cx + Math.cos(rad) * arm * side;
      var y = cy + Math.sin(rad) * arm;
      var fx = cx + Math.cos(rad) * (arm + flag) * side;
      var fy = cy + Math.sin(rad) * (arm + flag);
      return '<line x1="' + cx + '" y1="' + cy + '" x2="' + x + '" y2="' + y + '" stroke="#1C1917" stroke-width="4" stroke-linecap="round" />' +
        '<rect x="' + (x - flag / 2) + '" y="' + (y - flag / 2) + '" width="' + flag + '" height="' + flag + '" fill="#FACC15" stroke="#B91C1C" stroke-width="2" transform="rotate(' + angle + ' ' + x + ' ' + y + ')" />';
    }
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="Semaphore ' + leftAngle + ' and ' + rightAngle + ' degrees">' +
      '<circle cx="' + cx + '" cy="' + (cy - size * 0.18) + '" r="' + (size * 0.1) + '" fill="#1E3A5F" />' +
      '<rect x="' + (cx - size * 0.08) + '" y="' + (cy - size * 0.08) + '" width="' + (size * 0.16) + '" height="' + (size * 0.35) + '" fill="#1E3A5F" />' +
      armPath(leftAngle, -1) + armPath(rightAngle, 1) +
      '</svg>';
  }

  function renderLetter(char) {
    var value = String(char || ' ').toUpperCase();
    if (value !== ' ' && !positions[value]) value = 'A';
    var pair = positions[value];
    var display = document.getElementById('signal-display');
    if (display) display.innerHTML = makeSignalSvg(pair[0], pair[1], false);
    var label = document.getElementById('angle-labels');
    if (label) label.textContent = 'Left arm: ' + pair[0] + ' degrees. Right arm: ' + pair[1] + ' degrees.';
    return pair;
  }

  function encodeMessage(text) {
    var value = String(text || '');
    var error = document.getElementById('message-error');
    if (!/^[A-Za-z ]{1,40}$/.test(value)) {
      if (error) error.textContent = 'Use letters and spaces only.';
      sequence = [];
      currentIndex = 0;
      renderSequence();
      return false;
    }
    if (error) error.textContent = '';
    sequence = value.toUpperCase().split('').map(function (char) {
      return { char: char, pair: positions[char] };
    });
    currentIndex = 0;
    renderSequence();
    updateCurrent();
    return true;
  }

  function renderSequence() {
    var container = document.getElementById('sequence-display');
    if (!container) return;
    if (!sequence.length) {
      container.innerHTML = '';
      return;
    }
    container.innerHTML = sequence.map(function (item, index) {
      return '<div data-index="' + index + '">' + makeSignalSvg(item.pair[0], item.pair[1], true) + '</div>';
    }).join('');
  }

  function updateCurrent() {
    var el = document.getElementById('current-character');
    if (!el) return;
    if (!sequence.length) {
      el.textContent = 'Current character: none';
      return;
    }
    var item = sequence[currentIndex];
    el.textContent = 'Current character: ' + (item.char === ' ' ? 'Space' : item.char) + ' (' + (currentIndex + 1) + ' of ' + sequence.length + ')';
  }

  function savePractice(name, message) {
    var cleanName = String(name || '').trim();
    if (cleanName.length < 2 || cleanName.length > 40) return false;
    if (!/^[A-Za-z ]{1,40}$/.test(message || '')) return false;
    practices.push({
      id: Date.now() + '-' + Math.random().toString(36).slice(2),
      name: cleanName,
      message: String(message),
      count: String(message).length,
      date: new Date().toISOString().slice(0, 10)
    });
    savePractices();
    renderPractices();
    return true;
  }

  function deletePractice(id) {
    practices = practices.filter(function (item) { return item.id !== id; });
    savePractices();
    renderPractices();
  }

  function filterPractices(letter) {
    filterLetter = String(letter || '').toUpperCase().slice(0, 1);
    renderPractices();
    return practices.filter(function (item) {
      return !filterLetter || item.message.toUpperCase().indexOf(filterLetter) !== -1;
    });
  }

  function renderPractices() {
    var list = document.getElementById('practice-list');
    if (!list) return;
    var visible = filterLetter
      ? practices.filter(function (item) { return item.message.toUpperCase().indexOf(filterLetter) !== -1; })
      : practices;
    list.innerHTML = visible.map(function (item) {
      return '<li><span>' + item.name + ' — ' + item.message + ' (' + item.count + ' chars, ' + item.date + ')</span><button type="button" data-delete="' + item.id + '">Delete</button></li>';
    }).join('');
  }

  function init() {
    var picker = document.getElementById('letter-picker');
    if (picker) {
      picker.addEventListener('change', function () { renderLetter(picker.value); });
      renderLetter(picker.value);
    }

    var encodeButton = document.getElementById('encode-button');
    if (encodeButton) {
      encodeButton.addEventListener('click', function () {
        var input = document.getElementById('message-input');
        encodeMessage(input ? input.value : '');
      });
    }

    var prevButton = document.getElementById('prev-button');
    if (prevButton) {
      prevButton.addEventListener('click', function () {
        if (!sequence.length) return;
        currentIndex = (currentIndex - 1 + sequence.length) % sequence.length;
        updateCurrent();
      });
    }

    var nextButton = document.getElementById('next-button');
    if (nextButton) {
      nextButton.addEventListener('click', function () {
        if (!sequence.length) return;
        currentIndex = (currentIndex + 1) % sequence.length;
        updateCurrent();
      });
    }

    var saveButton = document.getElementById('save-practice');
    if (saveButton) {
      saveButton.addEventListener('click', function () {
        var status = document.getElementById('practice-status');
        var messageInput = document.getElementById('message-input');
        var message = messageInput ? messageInput.value : '';
        if (!/^[A-Za-z ]{1,40}$/.test(message)) {
          if (status) status.textContent = 'Use letters and spaces only.';
          return;
        }
        var name = (typeof window !== 'undefined' && window.prompt) ? window.prompt('Practice name (2 to 40 characters):') : '';
        if (name === null) return;
        if (!savePractice(name, message)) {
          if (status) status.textContent = 'Enter a practice name.';
          return;
        }
        if (status) status.textContent = 'Practice saved.';
      });
    }

    var filterInput = document.getElementById('filter-letter');
    if (filterInput) {
      filterInput.addEventListener('input', function () {
        filterPractices(filterInput.value);
      });
    }

    var list = document.getElementById('practice-list');
    if (list) {
      list.addEventListener('click', function (event) {
        var target = event.target;
        if (target && target.getAttribute('data-delete')) {
          deletePractice(target.getAttribute('data-delete'));
        }
      });
    }

    loadPractices();
  }

  var api = {
    init: init,
    renderLetter: renderLetter,
    encodeMessage: encodeMessage,
    loadPractices: loadPractices,
    savePractice: savePractice,
    deletePractice: deletePractice,
    filterPractices: filterPractices
  };

  if (typeof window !== 'undefined') {
    window.SemaphoreBench = api;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})();
