(function () {
  'use strict';
  var ROWS = 5, COLS = 6, TOTAL = 30;
  var SCORE_KEY = 'stirrup-dara-scores';
  var state = null;
  var selected = null;
  var history = [];

  function emptyBoard() { return new Array(TOTAL).fill(null); }
  function idx(r, c) { return r * COLS + c; }
  function neighbors(i) {
    var r = Math.floor(i / COLS), c = i % COLS, out = [];
    if (r > 0) out.push(idx(r - 1, c));
    if (r < ROWS - 1) out.push(idx(r + 1, c));
    if (c > 0) out.push(idx(r, c - 1));
    if (c < COLS - 1) out.push(idx(r, c + 1));
    return out;
  }
  function countLine(board, i, dr, dc, player) {
    var r = Math.floor(i / COLS), c = i % COLS, n = 1;
    var rr = r + dr, cc = c + dc;
    while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && board[idx(rr, cc)] === player) { n++; rr += dr; cc += dc; }
    rr = r - dr; cc = c - dc;
    while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && board[idx(rr, cc)] === player) { n++; rr -= dr; cc -= dc; }
    return n;
  }
  function maxLineThrough(board, i, player) {
    var dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    var best = 0;
    for (var d = 0; d < dirs.length; d++) best = Math.max(best, countLine(board, i, dirs[d][0], dirs[d][1], player));
    return best;
  }
  function linesOfThreeThrough(board, i, player) {
    var dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    var count = 0;
    for (var d = 0; d < dirs.length; d++) if (countLine(board, i, dirs[d][0], dirs[d][1], player) === 3) count++;
    return count;
  }
  function placementLegal(board, i, player) {
    var next = board.slice(); next[i] = player;
    return maxLineThrough(next, i, player) < 3;
  }
  function moveLegal(board, from, to, player) {
    if (board[from] !== player || board[to] !== null) return false;
    if (neighbors(from).indexOf(to) === -1) return false;
    var next = board.slice(); next[to] = player; next[from] = null;
    return maxLineThrough(next, to, player) < 4;
  }
  function hasLegalMove(board, player) {
    for (var i = 0; i < TOTAL; i++) {
      if (board[i] !== player) continue;
      var ns = neighbors(i);
      for (var j = 0; j < ns.length; j++) if (moveLegal(board, i, ns[j], player)) return true;
    }
    return false;
  }
  function countPieces(board, player) { return board.filter(function (x) { return x === player; }).length; }
  function opponent(p) { return p === 'chestnut' ? 'olive' : 'chestnut'; }
  function saveScore(winner) {
    var scores = [];
    try { var raw = window.localStorage.getItem(SCORE_KEY); if (raw) scores = JSON.parse(raw) || []; } catch (e) { scores = []; }
    scores.unshift({ winner: winner, date: new Date().toISOString() });
    scores = scores.slice(0, 10);
    try { window.localStorage.setItem(SCORE_KEY, JSON.stringify(scores)); } catch (e) {}
    var node = document.getElementById('latest-score') || document.getElementById('dara-score');
    if (node) node.textContent = winner ? winner + ' won' : 'Draw';
  }
  function render() {
    var boardNode = document.getElementById('dara-board');
    if (!boardNode) return;
    boardNode.innerHTML = '';
    var legalTargets = [];
    if (state && state.phase === 'move' && selected !== null && state.board[selected] === state.turn) {
      legalTargets = neighbors(selected).filter(function (i) { return moveLegal(state.board, selected, i, state.turn); });
    }
    for (var i = 0; i < TOTAL; i++) {
      var cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cell' + (state && state.board[i] ? ' ' + state.board[i] : '') + (legalTargets.indexOf(i) !== -1 ? ' legal' : '');
      cell.setAttribute('data-index', String(i));
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('aria-label', 'Cell ' + i);
      cell.tabIndex = 0;
      cell.textContent = state && state.board[i] ? (state.board[i] === 'chestnut' ? 'C' : 'O') : '';
      boardNode.appendChild(cell);
    }
    var phase = document.getElementById('dara-phase');
    var remaining = document.getElementById('dara-remaining');
    var status = document.getElementById('dara-status');
    if (phase) phase.textContent = 'Phase: ' + (state ? state.phase : 'not started');
    if (remaining && state) remaining.textContent = 'Remaining counters: Chestnut ' + countPieces(state.board, 'chestnut') + ', Olive ' + countPieces(state.board, 'olive');
    if (status && state) status.textContent = state.message;
  }
  function startMatch() {
    var mode = document.getElementById('dara-mode');
    state = { board: emptyBoard(), phase: 'place', turn: 'chestnut', placed: 0, mode: mode ? mode.value : 'human', message: 'Chestnut places a counter.', pendingCapture: false, capturePlayer: null };
    selected = null; history = [];
    render();
  }
  function restart() { startMatch(); }
  function pushHistory(snapshot) { history.push(snapshot); }
  function undo() {
    if (!state || !history.length) return;
    var snap = history.pop();
    state = snap.state; selected = snap.selected; history = snap.history;
    render();
  }
  function finishTurn(nextPlayer) {
    state.turn = nextPlayer;
    if (countPieces(state.board, 'chestnut') <= 2) { state.phase = 'done'; state.message = 'Olive wins.'; saveScore('olive'); render(); return; }
    if (countPieces(state.board, 'olive') <= 2) { state.phase = 'done'; state.message = 'Chestnut wins.'; saveScore('chestnut'); render(); return; }
    if (!hasLegalMove(state.board, state.turn)) {
      var other = opponent(state.turn);
      if (!hasLegalMove(state.board, other)) { state.phase = 'done'; state.message = 'Draw.'; saveScore(null); render(); return; }
      state.turn = other; state.message = state.turn + ' has no move; turn skipped.';
    } else state.message = state.turn + ' to move.';
    render();
  }
  function computerMove() {
    if (!state || state.phase !== 'move' || state.turn !== 'olive' || state.mode !== 'computer') return;
    var best = null, bestScore = -Infinity;
    for (var from = 0; from < TOTAL; from++) {
      if (state.board[from] !== 'olive') continue;
      var ns = neighbors(from);
      for (var n = 0; n < ns.length; n++) {
        var to = ns[n];
        if (!moveLegal(state.board, from, to, 'olive')) continue;
        var next = state.board.slice(); next[to] = 'olive'; next[from] = null;
        var lines = linesOfThreeThrough(next, to, 'olive');
        var capture = lines === 1 || lines === 2;
        var score = capture ? 100 : 0;
        if (capture) score += 10;
        // block opposing lines
        for (var i = 0; i < TOTAL; i++) if (next[i] === 'chestnut') score += (maxLineThrough(next, i, 'chestnut') >= 2 ? 5 : 0);
        var r = Math.floor(to / COLS), c = to % COLS;
        var center = (ROWS - 1) / 2, mid = (COLS - 1) / 2;
        score += 4 - (Math.abs(r - center) + Math.abs(c - mid));
        if (score > bestScore) { bestScore = score; best = { from: from, to: to, capture: capture }; }
      }
    }
    if (!best) { finishTurn('chestnut'); return; }
    pushHistory({ state: JSON.parse(JSON.stringify(state)), selected: selected, history: history.slice() });
    var next = state.board.slice(); next[best.to] = 'olive'; next[best.from] = null;
    state.board = next;
    if (best.capture) {
      // capture an opposing counter: choose one that reduces chestnut most / central? capture any; choose first
      var oppIndices = [];
      for (var i = 0; i < TOTAL; i++) if (state.board[i] === 'chestnut') oppIndices.push(i);
      if (oppIndices.length) state.board[oppIndices[0]] = null;
    }
    finishTurn('chestnut');
  }
  function handleCell(i) {
    if (!state || state.phase === 'done') return;
    if (state.phase === 'place') {
      if (state.board[i] !== null) return;
      if (!placementLegal(state.board, i, state.turn)) { state.message = 'That placement creates three or more in a row.'; render(); return; }
      pushHistory({ state: JSON.parse(JSON.stringify(state)), selected: selected, history: history.slice() });
      state.board[i] = state.turn;
      state.placed++;
      if (state.placed >= 24) { state.phase = 'move'; state.turn = 'chestnut'; state.message = 'Movement phase. Chestnut to move.'; }
      else { state.turn = opponent(state.turn); state.message = state.turn + ' places a counter.'; }
      render();
      if (state.mode === 'computer' && state.phase === 'place' && state.turn === 'olive') setTimeout(computerPlace, 250);
      return;
    }
    if (state.pendingCapture) {
      if (state.board[i] !== opponent(state.capturePlayer)) return;
      pushHistory({ state: JSON.parse(JSON.stringify(state)), selected: selected, history: history.slice() });
      state.board[i] = null;
      state.pendingCapture = false; state.capturePlayer = null;
      finishTurn(opponent(state.turn));
      if (state.mode === 'computer' && state.turn === 'olive' && state.phase === 'move') setTimeout(computerMove, 250);
      return;
    }
    if (state.board[i] === state.turn) { selected = i; state.message = 'Selected counter. Choose adjacent empty cell.'; render(); return; }
    if (selected !== null && state.board[i] === null) {
      if (!moveLegal(state.board, selected, i, state.turn)) { state.message = 'Illegal move.'; render(); return; }
      pushHistory({ state: JSON.parse(JSON.stringify(state)), selected: selected, history: history.slice() });
      var next = state.board.slice(); next[i] = state.turn; next[selected] = null;
      var lines = linesOfThreeThrough(next, i, state.turn);
      state.board = next; selected = null;
      if (lines === 1 || lines === 2) { state.pendingCapture = true; state.capturePlayer = state.turn; state.message = 'Capture one opposing counter.'; render(); return; }
      finishTurn(opponent(state.turn));
      if (state.mode === 'computer' && state.turn === 'olive' && state.phase === 'move') setTimeout(computerMove, 250);
      return;
    }
    selected = null; render();
  }
  function computerPlace() {
    if (!state || state.phase !== 'place' || state.turn !== 'olive') return;
    var candidates = [];
    for (var i = 0; i < TOTAL; i++) if (state.board[i] === null && placementLegal(state.board, i, 'olive')) candidates.push(i);
    if (!candidates.length) return;
    var best = candidates[0], bestScore = -Infinity;
    for (var k = 0; k < candidates.length; k++) {
      var i2 = candidates[k];
      var next = state.board.slice(); next[i2] = 'olive';
      var r = Math.floor(i2 / COLS), c = i2 % COLS;
      var center = (ROWS - 1) / 2, mid = (COLS - 1) / 2;
      var score = 4 - (Math.abs(r - center) + Math.abs(c - mid));
      if (score > bestScore) { bestScore = score; best = i2; }
    }
    handleCell(best);
  }
  function init() {
    var start = document.getElementById('dara-start');
    var restartBtn = document.getElementById('dara-restart');
    var undoBtn = document.getElementById('dara-undo');
    if (start) start.addEventListener('click', startMatch);
    if (restartBtn) restartBtn.addEventListener('click', restart);
    if (undoBtn) undoBtn.addEventListener('click', undo);
    var boardNode = document.getElementById('dara-board');
    if (boardNode) {
      boardNode.addEventListener('click', function (e) {
        var cell = e.target && e.target.closest ? e.target.closest('[data-index]') : null;
        if (cell) handleCell(Number(cell.getAttribute('data-index')));
      });
      boardNode.addEventListener('keydown', function (e) {
        var cell = e.target && e.target.closest ? e.target.closest('[data-index]') : null;
        if (!cell) return;
        var i = Number(cell.getAttribute('data-index'));
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCell(i); }
        else if (e.key === 'ArrowRight' && i % COLS < COLS - 1) { e.preventDefault(); boardNode.querySelectorAll('[data-index]')[i + 1].focus(); }
        else if (e.key === 'ArrowLeft' && i % COLS > 0) { e.preventDefault(); boardNode.querySelectorAll('[data-index]')[i - 1].focus(); }
        else if (e.key === 'ArrowDown' && i + COLS < TOTAL) { e.preventDefault(); boardNode.querySelectorAll('[data-index]')[i + COLS].focus(); }
        else if (e.key === 'ArrowUp' && i - COLS >= 0) { e.preventDefault(); boardNode.querySelectorAll('[data-index]')[i - COLS].focus(); }
      });
    }
    var mode = document.getElementById('dara-mode');
    if (mode) mode.addEventListener('change', function () {});
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.Stirrup = window.Stirrup || {};
  window.Stirrup.dara = { startMatch: startMatch, restart: restart, undo: undo, getState: function () { return state; } };
})();