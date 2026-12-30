(function () {
  'use strict';
  var D = window.Damside || {};
  var STORAGE_KEY = 'dobutsuResults';
  var PIECE_VALUE = { L: 10000, H: 300, G: 200, E: 200, C: 100 };
  var state = {
    board: [],
    hands: { bottom: {}, top: {} },
    turn: 'bottom',
    computerSide: 'top',
    selected: null,
    legalTargets: [],
    moveHistory: [],
    historyStack: [],
    positionCounts: {},
    result: null,
    lionVulnerable: null,
    container: null,
    savedResults: []
  };

  function clone(value) { return (typeof structuredClone === 'function') ? structuredClone(value) : JSON.parse(JSON.stringify(value)); }
  function opponent(side) { return side === 'bottom' ? 'top' : 'bottom'; }
  function idx(r, c) { return r * 3 + c; }
  function inBounds(r, c) { return r >= 0 && r < 4 && c >= 0 && c < 3; }
  function backRow(side) { return side === 'bottom' ? 3 : 0; }
  function opponentBackRow(side) { return side === 'bottom' ? 0 : 3; }
  function forward(side) { return side === 'bottom' ? -1 : 1; }

  function initialBoard() {
    var board = new Array(12).fill(null);
    board[idx(3, 0)] = { owner: 'bottom', type: 'E' };
    board[idx(3, 1)] = { owner: 'bottom', type: 'L' };
    board[idx(3, 2)] = { owner: 'bottom', type: 'G' };
    board[idx(2, 1)] = { owner: 'bottom', type: 'C' };
    board[idx(0, 0)] = { owner: 'top', type: 'E' };
    board[idx(0, 1)] = { owner: 'top', type: 'L' };
    board[idx(0, 2)] = { owner: 'top', type: 'G' };
    board[idx(1, 1)] = { owner: 'top', type: 'C' };
    return board;
  }

  function directions(piece, side) {
    var f = forward(side);
    if (piece.type === 'L') return [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
    if (piece.type === 'G') return [[-1,0],[1,0],[0,-1],[0,1]];
    if (piece.type === 'E') return [[-1,-1],[-1,1],[1,-1],[1,1]];
    if (piece.type === 'C') return [[f,0]];
    if (piece.type === 'H') {
      var out = [];
      for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        if (dr === f && (dc === -1 || dc === 1)) continue; // diagonal backward
        out.push([dr, dc]);
      }
      return out;
    }
    return [];
  }

  function positionKey() {
    var parts = state.board.map(function (p) { return p ? p.owner[0] + p.type : '.'; }).join('');
    parts += '|B' + Object.keys(state.hands.bottom).sort().map(function (k) { return k + state.hands.bottom[k]; }).join('');
    parts += '|T' + Object.keys(state.hands.top).sort().map(function (k) { return k + state.hands.top[k]; }).join('');
    parts += '|' + state.turn;
    return parts;
  }

  function legalMovesFor(stateObj, side) {
    side = side || stateObj.turn;
    var moves = [];
    for (var i = 0; i < 12; i++) {
      var piece = stateObj.board[i];
      if (!piece || piece.owner !== side) continue;
      var r = Math.floor(i / 3), c = i % 3;
      directions(piece, side).forEach(function (d) {
        var nr = r + d[0], nc = c + d[1];
        if (!inBounds(nr, nc)) return;
        var target = stateObj.board[idx(nr, nc)];
        if (target && target.owner === side) return;
        moves.push({ from: i, to: idx(nr, nc), drop: false, piece: piece.type });
      });
    }
    Object.keys(stateObj.hands[side]).forEach(function (type) {
      if (!stateObj.hands[side][type]) return;
      for (var j = 0; j < 12; j++) {
        if (stateObj.board[j]) continue;
        moves.push({ from: null, to: j, drop: true, piece: type });
      }
    });
    return moves;
  }

  function applyMoveToState(stateObj, move, side) {
    side = side || stateObj.turn;
    var next = clone(stateObj);
    var piece;
    if (move.drop) {
      piece = { owner: side, type: move.piece };
      next.hands[side][move.piece] -= 1;
      if (!next.hands[side][move.piece]) delete next.hands[side][move.piece];
    } else {
      piece = clone(next.board[move.from]);
      next.board[move.from] = null;
      var captured = next.board[move.to];
      if (captured) {
        var capturedType = captured.type === 'H' ? 'C' : captured.type;
        next.hands[side][capturedType] = (next.hands[side][capturedType] || 0) + 1;
      }
    }
    var tr = Math.floor(move.to / 3), tc = move.to % 3;
    if (piece.type === 'C' && !move.drop && tr === opponentBackRow(side)) piece.type = 'H';
    next.board[move.to] = piece;
    next.turn = opponent(side);
    next.selected = null;
    next.legalTargets = [];
    return next;
  }

  function detectResult(prevState, move, side) {
    var captured = !move.drop ? prevState.board[move.to] : null;
    if (captured && captured.type === 'L') return side;
    var tr = Math.floor(move.to / 3);
    if (!move.drop && prevState.board[move.from] && prevState.board[move.from].type === 'L' && tr === opponentBackRow(side)) {
      var nextState = applyMoveToState(prevState, move, side);
      var oppMoves = legalMovesFor(nextState, opponent(side));
      var canCapture = oppMoves.some(function (m) {
        return !m.drop && nextState.board[m.from] && nextState.board[m.from].owner === opponent(side) && m.to === move.to;
      });
      if (canCapture) return 'opponent-can-capture';
      return side + '-after-opponent';
    }
    return null;
  }

  function loadSaved() {
    try { state.savedResults = (D.storage && D.storage.json) ? (D.storage.json('dobutsuResults', []) || []) : []; }
    catch (e) { state.savedResults = []; }
  }

  function saveResult(winner) {
    var entry = { winner: winner, moves: state.moveHistory.length, date: new Date().toISOString() };
    state.savedResults.unshift(entry);
    if (D.storage && D.storage.setJson) D.storage.setJson('dobutsuResults', state.savedResults);
  }

  function restart() {
    state.board = initialBoard();
    state.hands = { bottom: {}, top: {} };
    state.turn = 'bottom';
    state.selected = null;
    state.legalTargets = [];
    state.moveHistory = [];
    state.historyStack = [];
    state.result = null;
    state.lionVulnerable = null;
    state.positionCounts = {};
    var key = positionKey();
    state.positionCounts[key] = 1;
    render();
  }

  function initBoard(container) {
    if (container) state.container = container;
    else if (!state.container) state.container = document.getElementById('dobutsu-board') || document.getElementById('board') || document.body;
    loadSaved();
    restart();
    return state;
  }

  function applyMove(move) {
    if (state.result) return false;
    var side = state.turn;
    var moves = legalMovesFor(state, side);
    var ok = moves.some(function (m) {
      return m.drop === move.drop && m.from === move.from && m.to === move.to && m.piece === move.piece;
    });
    if (!ok) return false;
    state.historyStack.push(clone({ board: state.board, hands: state.hands, turn: state.turn, positionCounts: state.positionCounts, moveHistory: state.moveHistory, result: state.result, lionVulnerable: state.lionVulnerable }));
    var special = detectResult(state, move, side);
    var prevState = clone(state);
    state = applyMoveToState(state, move, side);
    state.moveHistory.push((move.drop ? 'drop ' : '') + move.piece + ' ' + move.to);
    if (special === 'opponent-can-capture') state.lionVulnerable = { square: move.to, owner: side };
    else state.lionVulnerable = null;

    if (special && special !== 'opponent-can-capture') {
      state.result = side;
      saveResult(side);
    }
    var key = positionKey();
    state.positionCounts[key] = (state.positionCounts[key] || 0) + 1;
    if (state.positionCounts[key] >= 3) { state.result = 'draw'; saveResult('draw'); }

    // If lion was vulnerable and opponent did not capture it this turn, owner wins after opponent turn.
    if (state.lionVulnerable && state.turn === opponent(state.lionVulnerable.owner) === false) {}
    if (prevState.lionVulnerable && state.turn === opponent(prevState.lionVulnerable.owner)) {
      // opponent just moved; if lion still on board, opponent did not capture it
      if (state.board[prevState.lionVulnerable.square] && state.board[prevState.lionVulnerable.square].type === 'L') {
        state.result = prevState.lionVulnerable.owner;
        saveResult(prevState.lionVulnerable.owner);
      }
    }

    var nextMoves = legalMovesFor(state, state.turn);
    if (!state.result && nextMoves.length === 0) {
      state.result = opponent(state.turn);
      saveResult(opponent(state.turn));
    }
    render();
    return true;
  }

  function undo() {
    var prev = state.historyStack.pop();
    if (!prev) return false;
    state.board = prev.board;
    state.hands = prev.hands;
    state.turn = prev.turn;
    state.positionCounts = prev.positionCounts;
    state.moveHistory = prev.moveHistory;
    state.result = prev.result;
    state.lionVulnerable = prev.lionVulnerable;
    state.selected = null;
    state.legalTargets = [];
    render();
    return true;
  }

  function evaluate(stateObj, side) {
    var score = 0;
    for (var i = 0; i < 12; i++) {
      var p = stateObj.board[i];
      if (!p) continue;
      var v = PIECE_VALUE[p.type] || 0;
      score += p.owner === side ? v : -v;
    }
    Object.keys(stateObj.hands[side]).forEach(function (k) { score += (PIECE_VALUE[k] || 0) * stateObj.hands[side][k]; });
    Object.keys(stateObj.hands[opponent(side)]).forEach(function (k) { score -= (PIECE_VALUE[k] || 0) * stateObj.hands[opponent(side)][k]; });
    return score;
  }

  function minimax(stateObj, depth, alpha, beta, side, rootSide, deadline) {
    if (Date.now() > deadline) return evaluate(stateObj, rootSide);
    var moves = legalMovesFor(stateObj, side);
    if (depth === 0 || stateObj.result || moves.length === 0) return evaluate(stateObj, rootSide);
    if (side === rootSide) {
      var best = -Infinity;
      for (var i = 0; i < moves.length; i++) {
        var ns = applyMoveToState(stateObj, moves[i], side);
        var val = minimax(ns, depth - 1, alpha, beta, opponent(side), rootSide, deadline);
        if (val > best) best = val;
        if (val > alpha) alpha = val;
        if (beta <= alpha) break;
      }
      return best;
    }
    var worst = Infinity;
    for (var j = 0; j < moves.length; j++) {
      var ns2 = applyMoveToState(stateObj, moves[j], side);
      var val2 = minimax(ns2, depth - 1, alpha, beta, opponent(side), rootSide, deadline);
      if (val2 < worst) worst = val2;
      if (val2 < beta) beta = val2;
      if (beta <= alpha) break;
    }
    return worst;
  }

  function computerMove() {
    if (state.result) return null;
    if (state.turn !== state.computerSide) return null;
    var side = state.turn;
    var moves = legalMovesFor(state, side);
    if (!moves.length) return null;
    var deadline = Date.now() + 900;
    var bestMove = moves[0];
    var bestVal = -Infinity;
    for (var i = 0; i < moves.length; i++) {
      if (Date.now() > deadline) break;
      var ns = applyMoveToState(state, moves[i], side);
      var val = minimax(ns, 2, -Infinity, Infinity, opponent(side), side, deadline);
      if (val > bestVal) { bestVal = val; bestMove = moves[i]; }
    }
    applyMove(bestMove);
    return bestMove;
  }

  function render() {
    var root = state.container;
    if (!root) return;
    var html = '<div class="board-status" role="status" aria-live="polite">' + (state.result ? (state.result === 'draw' ? 'Draw' : state.result + ' wins') : (state.turn + ' to move')) + '</div>';
    html += '<svg class="board-svg" viewBox="0 0 300 400" aria-label="Dobutsu board">';
    for (var r = 0; r < 4; r++) for (var c = 0; c < 3; c++) {
      var fill = (r + c) % 2 ? '#E8DCC8' : '#F5E6CC';
      html += '<rect x="' + (c * 100) + '" y="' + (r * 100) + '" width="100" height="100" fill="' + fill + '" stroke="#B9A98A"/>';
      var p = state.board[idx(r, c)];
      if (p) html += '<text x="' + (c * 100 + 50) + '" y="' + (r * 100 + 62) + '" text-anchor="middle" font-size="34" fill="#17252A">' + p.owner[0].toUpperCase() + p.type + '</text>';
    }
    state.legalTargets.forEach(function (t) {
      var rr = Math.floor(t / 3), cc = t % 3;
      html += '<circle cx="' + (cc * 100 + 50) + '" cy="' + (rr * 100 + 50) + '" r="16" fill="none" stroke="#854D0E" stroke-width="4"/>';
    });
    html += '</svg>';
    html += '<div class="hand" aria-label="bottom hand">Bottom: ' + Object.keys(state.hands.bottom).map(function (k) { return k + '×' + state.hands.bottom[k]; }).join(' ') + '</div>';
    html += '<div class="hand" aria-label="top hand">Top: ' + Object.keys(state.hands.top).map(function (k) { return k + '×' + state.hands.top[k]; }).join(' ') + '</div>';
    root.innerHTML = html;
  }

  function history() { return state.moveHistory.slice(); }
  function savedResults() { return state.savedResults.slice(); }
  function legalMoves(side) { return legalMovesFor(state, side || state.turn); }

  window.DamsideDobutsu = {
    initBoard: initBoard,
    render: render,
    legalMoves: legalMoves,
    applyMove: applyMove,
    undo: undo,
    restart: restart,
    computerMove: computerMove,
    history: history,
    savedResults: savedResults
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = window.DamsideDobutsu;
})();
