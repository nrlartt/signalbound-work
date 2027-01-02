'use strict';
var MonolithLogic = (function () {
  const modes = Object.freeze({
    focus: Object.freeze({ name: 'Focus', seconds: 1500 }),
    short: Object.freeze({ name: 'Short Break', seconds: 300 }),
    long: Object.freeze({ name: 'Long Break', seconds: 900 })
  });
  function validMode(mode) {
    return typeof mode === 'string' && Object.prototype.hasOwnProperty.call(modes, mode);
  }
  function initial(mode) {
    const selected = validMode(mode) ? mode : 'focus';
    return { mode: selected, phase: 'ready', remaining: modes[selected].seconds * 1000, deadline: null };
  }
  function tick(state, now) {
    if (state.phase !== 'running') return state;
    const remaining = Math.max(0, Math.min(state.remaining, state.deadline - now));
    if (remaining === 0) return { mode: state.mode, phase: 'complete', remaining: 0, deadline: null };
    return { ...state, remaining: remaining };
  }
  function start(state, now) {
    if (state.phase === 'running') return state;
    const ready = state.phase === 'complete' ? initial(state.mode) : state;
    return { ...ready, phase: 'running', deadline: now + ready.remaining };
  }
  function pause(state, now) {
    const current = tick(state, now);
    if (current.phase !== 'running') return current;
    return { ...current, phase: 'paused', deadline: null };
  }
  function format(milliseconds) {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  }
  function emptyHistory() { return { count: 0, sessions: [] }; }
  function record(history, mode, endedAt) {
    if (!validMode(mode) || !Number.isFinite(endedAt)) return history;
    return { count: history.count + 1, sessions: [{ mode: mode, endedAt: endedAt }, ...history.sessions].slice(0, 5) };
  }
  function readHistory(raw) {
    if (raw === null || raw === undefined) return emptyHistory();
    const data = JSON.parse(raw);
    if (!data || !Number.isSafeInteger(data.count) || data.count < 0 || !Array.isArray(data.sessions) || data.sessions.length !== Math.min(5, data.count)) throw new Error('Invalid session history');
    const sessions = data.sessions.map(function (item) {
      if (!item || !validMode(item.mode) || !Number.isSafeInteger(item.endedAt) || item.endedAt < 0 || item.endedAt > 8640000000000000) throw new Error('Invalid session entry');
      return { mode: item.mode, endedAt: item.endedAt };
    });
    return { count: data.count, sessions: sessions };
  }
  return { modes: modes, initial: initial, tick: tick, start: start, pause: pause, format: format, emptyHistory: emptyHistory, record: record, readHistory: readHistory };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = MonolithLogic;
