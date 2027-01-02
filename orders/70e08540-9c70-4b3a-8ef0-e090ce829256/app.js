'use strict';
document.addEventListener('DOMContentLoaded', function () {
  const logic = MonolithLogic;
  const timeSource = { now: function () { return Date.now(); } };
  window.monolithClock = timeSource;
  const byId = function (id) { return document.getElementById(id); };
  const modeButtons = Array.from(document.querySelectorAll('[data-mode]'));
  const startButton = byId('start');
  const pauseButton = byId('pause');
  const resetButton = byId('reset');
  const themeButton = byId('theme');
  const clock = byId('clock');
  const stateLabel = byId('state');
  const sessionList = byId('sessions');
  const warning = byId('storage-warning');
  let timer = logic.initial('focus');
  let history = logic.emptyHistory();
  let interval = null;
  let theme = 'light';
  let historyLoaded = false;
  let pending = [];
  let themeDirty = false;
  let historyDirty = false;
  let corrupt = false;

  function storageError() {
    warning.hidden = false;
    byId('storage-message').textContent = corrupt ? 'Saved history could not be read. New sessions are kept here until you replace the damaged history.' : 'Device storage is unavailable. Changes are kept in this tab only.';
    byId('retry').textContent = corrupt ? 'Replace damaged history' : 'Retry saving';
    byId('privacy').textContent = 'Changes not saved';
  }
  function storageReady() {
    warning.hidden = true;
    byId('privacy').textContent = 'Saved on this device';
  }
  function loadHistory() {
    const raw = localStorage.getItem('monolithFocus.history');
    let stored;
    try { stored = logic.readHistory(raw); }
    catch (error) { corrupt = true; throw error; }
    pending.forEach(function (item) { stored = logic.record(stored, item.mode, item.endedAt); });
    history = stored;
    historyLoaded = true;
    pending = [];
  }
  function save() {
    try {
      if (themeDirty) {
        localStorage.setItem('monolithFocus.theme', theme);
        themeDirty = false;
      }
      if (!historyLoaded) loadHistory();
      if (historyDirty) {
        localStorage.setItem('monolithFocus.history', JSON.stringify(history));
        historyDirty = false;
      }
      storageReady();
    } catch (error) { storageError(); }
    renderHistory();
  }
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', theme);
    const dark = theme === 'dark';
    themeButton.setAttribute('aria-pressed', String(dark));
    const label = dark ? 'Switch to light theme' : 'Switch to dark theme';
    themeButton.setAttribute('aria-label', label);
    themeButton.setAttribute('title', label);
  }
  function renderHistory() {
    byId('completed').textContent = String(history.count);
    byId('empty').hidden = history.sessions.length !== 0;
    sessionList.hidden = history.sessions.length === 0;
    sessionList.textContent = '';
    history.sessions.forEach(function (entry) {
      let mode = logic.modes[entry.mode];
      const row = document.createElement('li');
      row.className = 'session-row';
      row.setAttribute('data-mode', entry.mode);
      const name = document.createElement('span');
      name.className = 'session-name';
      name.textContent = mode.name;
      const duration = document.createElement('span');
      duration.className = 'session-duration';
      duration.textContent = (mode.seconds / 60) + ' min';
      const time = document.createElement('time');
      const date = new Date(entry.endedAt);
      time.setAttribute('datetime', date.toISOString());
      time.textContent = date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
      row.appendChild(name);
      row.appendChild(duration);
      row.appendChild(time);
      sessionList.appendChild(row);
    });
  }
  function renderTimer() {
    let mode = logic.modes[timer.mode];
    const running = timer.phase === 'running';
    const display = logic.format(timer.remaining);
    const percent = Math.min(100, Math.max(0, 100 * (1 - timer.remaining / (mode.seconds * 1000))));
    if (clock.textContent !== display) clock.textContent = display;
    byId('progress-fill').style.width = percent.toFixed(2) + '%';
    byId('progress').setAttribute('aria-valuenow', String(Math.floor(percent)));
    const labels = {
      ready: timer.mode === 'focus' ? 'Ready to focus' : 'Ready for a break',
      running: timer.mode === 'focus' ? 'Focusing' : 'Taking a break',
      paused: 'Paused',
      complete: mode.name + ' complete'
    };
    if (stateLabel.textContent !== labels[timer.phase]) stateLabel.textContent = labels[timer.phase];
    byId('timer').setAttribute('data-state', timer.phase);
    byId('duration').textContent = (mode.seconds / 60) + ' min · ' + mode.name;
    const moveFocus = running ? document.activeElement === startButton : document.activeElement === pauseButton;
    startButton.hidden = running;
    pauseButton.hidden = !running;
    byId('start-label').textContent = timer.phase === 'paused' ? 'Resume' : 'Start';
    if (moveFocus) (running ? pauseButton : startButton).focus();
    modeButtons.forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-mode') === timer.mode));
    });
    document.title = timer.phase === 'ready' ? 'Monolith Focus — Pomodoro Timer' : display + ' · ' + mode.name + ' — Monolith Focus';
  }
  function stopInterval() {
    if (interval !== null) { clearInterval(interval); interval = null; }
  }
  function update(next) {
    const previous = timer;
    timer = next;
    if (timer.phase !== 'running') stopInterval();
    if (previous.phase === 'running' && timer.phase === 'complete') {
      const endedAt = previous.deadline;
      history = logic.record(history, previous.mode, endedAt);
      if (!historyLoaded) pending.push({ mode: previous.mode, endedAt: endedAt });
      historyDirty = true;
      save();
    }
    renderTimer();
  }
  function tick() {
    if (timer.phase === 'running') update(logic.tick(timer, timeSource.now()));
  }
  function start() {
    if (timer.phase === 'running') return;
    update(logic.start(timer, timeSource.now()));
    interval = setInterval(tick, 250);
  }
  function pause() {
    if (timer.phase === 'running') update(logic.pause(timer, timeSource.now()));
  }
  function reset() {
    tick();
    update(logic.initial(timer.mode));
  }
  function toggle() { if (timer.phase === 'running') pause(); else start(); }

  startButton.addEventListener('click', start);
  pauseButton.addEventListener('click', pause);
  resetButton.addEventListener('click', reset);
  modeButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      const mode = button.getAttribute('data-mode');
      if (mode === timer.mode) return;
      tick();
      update(logic.initial(mode));
    });
  });
  themeButton.addEventListener('click', function () {
    theme = theme === 'light' ? 'dark' : 'light';
    themeDirty = true;
    applyTheme();
    save();
  });
  byId('retry').addEventListener('click', function () {
    if (corrupt) {
      corrupt = false;
      historyLoaded = true;
      pending = [];
      historyDirty = true;
    }
    themeDirty = true;
    save();
  });
  document.addEventListener('keydown', function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.defaultPrevented) return;
    const target = event.target;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    if (event.code === 'Space' || event.key === ' ') {
      event.preventDefault();
      toggle();
    } else if (event.key === 'r' || event.key === 'R' || event.code === 'KeyR') {
      event.preventDefault();
      reset();
    }
  });
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('focus', tick);
  try {
    const storedTheme = localStorage.getItem('monolithFocus.theme');
    if (storedTheme === 'dark' || storedTheme === 'light') theme = storedTheme;
    else if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches) theme = 'dark';
    loadHistory();
    storageReady();
  } catch (error) { storageError(); }
  applyTheme();
  renderHistory();
  renderTimer();
});
