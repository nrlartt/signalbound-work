(function () {
  'use strict';

  var game = window.DriftGame;
  var state = null;
  var rising = false;
  var timerId = null;
  var lastTime = 0;

  function el(id) { return document.getElementById(id); }

  function updatePostcard() {
    var card = game.resultPostcard(state || game.createGame('daytime'));
    el('postcard-level').textContent = card.level || 'No flight completed yet';
    el('postcard-score').textContent = 'Score: ' + card.score;
    el('postcard-status').textContent = 'Status: ' + card.status;
    var list = el('postcard-cards');
    list.innerHTML = '';
    (card.cards || []).forEach(function (id) {
      var item = document.createElement('li');
      item.textContent = id;
      list.appendChild(item);
    });
  }

  function updateUI() {
    if (!state) return;
    var gauge = el('score-gauge');
    gauge.setAttribute('aria-valuenow', String(state.score));
    gauge.textContent = 'Score: ' + state.score;
    var statusText = 'Ready to fly.';
    if (state.status === 'running') statusText = 'Flying...';
    else if (state.status === 'paused') statusText = 'Paused.';
    else if (state.status === 'finished') statusText = 'Flight complete.';
    else if (state.status === 'crashed') statusText = 'Crashed.';
    el('status').textContent = statusText;
    var canvas = el('game-canvas');
    var ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    if (ctx) game.render(ctx, state);
    updatePostcard();
  }

  function tick(dt) {
    if (!state) return;
    game.update(state, dt, { rise: rising });
    updateUI();
  }

  function cancelLoop() {
    if (timerId) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  }

  function scheduleLoop() {
    if (timerId) return;
    timerId = window.setTimeout(function () {
      timerId = null;
      if (!state || state.status !== 'running' || state.paused) return;
      var now = Date.now();
      if (!lastTime) lastTime = now;
      var dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      tick(dt);
      if (state && state.status === 'running' && !state.paused) {
        scheduleLoop();
      }
    }, 16);
    if (timerId && typeof timerId.unref === 'function') {
      timerId.unref();
    }
  }

  function startFlight() {
    var levelId = el('level-select').value;
    state = game.createGame(levelId);
    state.status = 'running';
    rising = false;
    lastTime = 0;
    cancelLoop();
    updateUI();
    scheduleLoop();
  }

  function restartFlight() {
    cancelLoop();
    startFlight();
  }

  function setRising(value) {
    rising = !!value;
    if (state && state.status === 'running' && !state.paused) {
      tick(0.05);
    }
  }

  function togglePause() {
    if (!state) return;
    if (state.status === 'finished' || state.status === 'crashed') return;
    state.paused = !state.paused;
    if (state.paused) {
      state.status = 'paused';
      cancelLoop();
    } else {
      state.status = 'running';
      lastTime = 0;
      scheduleLoop();
    }
    updateUI();
  }

  document.addEventListener('DOMContentLoaded', function () {
    el('start-button').addEventListener('click', startFlight);
    el('restart-button').addEventListener('click', restartFlight);

    var riseButton = el('rise-button');
    riseButton.addEventListener('mousedown', function () { setRising(true); });
    riseButton.addEventListener('mouseup', function () { setRising(false); });
    riseButton.addEventListener('mouseleave', function () { setRising(false); });
    riseButton.addEventListener('touchstart', function (e) {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      setRising(true);
    });
    riseButton.addEventListener('touchend', function () { setRising(false); });
    riseButton.addEventListener('touchcancel', function () { setRising(false); });

    el('pause-button').addEventListener('click', togglePause);
    el('print-button').addEventListener('click', function () {
      try {
        if (window.print) window.print();
      } catch (e) {
        // Printing may be unavailable in sandboxed previews.
      }
    });

    document.addEventListener('keydown', function (e) {
      var code = e.code || e.key;
      if (code === 'Space' || code === 'ArrowUp' || code === ' ' || code === 'Up') {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        setRising(true);
      } else if (code === 'KeyP' || code === 'p' || code === 'P') {
        togglePause();
      } else if (code === 'KeyR' || code === 'r' || code === 'R') {
        restartFlight();
      }
    });
    document.addEventListener('keyup', function (e) {
      var code = e.code || e.key;
      if (code === 'Space' || code === 'ArrowUp' || code === ' ' || code === 'Up') {
        setRising(false);
      }
    });

    window.addEventListener('beforeunload', function () {
      cancelLoop();
    });

    state = game.createGame('daytime');
    updateUI();
  });
})();
