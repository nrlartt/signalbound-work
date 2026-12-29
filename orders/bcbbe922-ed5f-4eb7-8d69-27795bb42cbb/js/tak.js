(function () {
  'use strict';
  const SIZE = 5;
  const PLAYERS = ['W', 'B'];
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const STORAGE = window.Iridescence && window.Iridescence.storage ? window.Iridescence.storage : { load: function () { return null; }, store: function () { return false; } };

  function emptyBoard() { return Array.from({ length: SIZE }, function () { return Array.from({ length: SIZE }, function () { return []; }); }); }
  function cloneBoard(board) { return board.map(function (row) { return row.map(function (stack) { return stack.map(function (p) { return { player: p.player, type: p.type }; }); }); }); }
  function top(stack) { return stack.length ? stack[stack.length - 1] : null; }
  function controlled(stack, player) { let t = top(stack); return !!t && t.player === player; }

  function initialState(options) {
    options = options || {};
    return {
      board: emptyBoard(),
      reserves: { W: { flat: 21, cap: 1 }, B: { flat: 21, cap: 1 } },
      turn: 'W',
      firstMoves: 0,
      mode: options.mode || 'local',
      human: options.human || 'W',
      computer: options.computer || 'B',
      selected: null,
      carried: null,
      path: [],
      history: [],
      status: 'White to move',
      winner: null,
      draw: false,
      scoreboard: STORAGE.load('tak.scoreboard', { W: 0, B: 0, D: 0 })
    };
  }

  function saveScoreboard(state) { STORAGE.store('tak.scoreboard', state.scoreboard); }

  function countFlats(board, player) {
    let n = 0;
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      let t = top(board[r][c]);
      if (t && t.player === player && t.type !== 'wall') n++;
    }
    return n;
  }

  function roads(board, player) {
    function isMine(r, c) { let t = top(board[r][c]); return !!t && t.player === player && t.type !== 'wall'; }
    function dfs(r, c, edge, seen) {
      if (r < 0 || c < 0 || r >= SIZE || c >= SIZE || !isMine(r, c)) return false;
      const key = r + ',' + c; if (seen.has(key)) return false; seen.add(key);
      if (edge === 'lr' && c === SIZE - 1) return true;
      if (edge === 'tb' && r === SIZE - 1) return true;
      return dfs(r + 1, c, edge, seen) || dfs(r - 1, c, edge, seen) || dfs(r, c + 1, edge, seen) || dfs(r, c - 1, edge, seen);
    }
    for (let r = 0; r < SIZE; r++) { let seen = new Set(); if (isMine(r, 0) && dfs(r, 0, 'lr', seen)) return true; }
    for (let c = 0; c < SIZE; c++) { const seen = new Set(); if (isMine(0, c) && dfs(0, c, 'tb', seen)) return true; }
    return false;
  }

  function endIfNeeded(state) {
    const full = state.board.every(function (row) { return row.every(function (s) { return s.length > 0; }); });
    const lastPieceUsed = state.firstMoves >= 2 && (state.reserves.W.flat + state.reserves.W.cap + state.reserves.B.flat + state.reserves.B.cap === 0);
    const wRoad = roads(state.board, 'W');
    const bRoad = roads(state.board, 'B');
    if (wRoad || bRoad) {
      if (wRoad && bRoad) { state.winner = state.turn; }
      else state.winner = wRoad ? 'W' : 'B';
    } else if (!full && !lastPieceUsed) {
      return false;
    } else {
      const wf = countFlats(state.board, 'W');
      const bf = countFlats(state.board, 'B');
      if (wf > bf) state.winner = 'W'; else if (bf > wf) state.winner = 'B'; else state.draw = true;
    }
    state.status = state.draw ? 'Draw' : (state.winner + ' wins');
    if (state.winner) state.scoreboard[state.winner] = (state.scoreboard[state.winner] || 0) + 1;
    else state.scoreboard.D = (state.scoreboard.D || 0) + 1;
    saveScoreboard(state);
    return true;
  }

  function canPlace(state, player, r, c, type) {
    if (r < 0 || c < 0 || r >= SIZE || c >= SIZE) return false;
    if (state.board[r][c].length) return false;
    if (type === 'flat' && state.reserves[player].flat <= 0) return false;
    if (type === 'wall' && state.reserves[player].flat <= 0) return false;
    if (type === 'cap' && state.reserves[player].cap <= 0) return false;
    return true;
  }

  function applyPlacement(state, player, r, c, type) {
    let actualPlayer = player;
    let actualType = type;
    if (state.firstMoves < 2) {
      actualPlayer = player === 'W' ? 'B' : 'W';
      actualType = 'flat';
    }
    if (!canPlace(state, actualPlayer, r, c, actualType)) return false;
    state.board[r][c].push({ player: actualPlayer, type: actualType });
    if (actualType === 'cap') state.reserves[actualPlayer].cap--; else state.reserves[actualPlayer].flat--;
    state.firstMoves++;
    return true;
  }

  function startStackMove(state, r, c, count) {
    let stack = state.board[r][c];
    if (!controlled(stack, state.turn)) return false;
    if (count < 1 || count > 5 || count > stack.length) return false;
    state.selected = { r: r, c: c };
    state.carried = stack.splice(stack.length - count, count);
    state.path = [{ r: r, c: c, drop: 0 }];
    return true;
  }

  function canEnter(state, r, c, carried, isFinal) {
    if (r < 0 || c < 0 || r >= SIZE || c >= SIZE) return false;
    let t = top(state.board[r][c]);
    if (!t) return true;
    if (t.type === 'wall' || t.type === 'cap') {
      if (isFinal && t.type === 'wall' && carried.length === 1 && carried[0].type === 'cap') return true;
      return false;
    }
    return true;
  }

  function dropOn(state, r, c, n, carried) {
    if (n < 1 || n > carried.length) return false;
    const pieces = carried.splice(0, n);
    let t = top(state.board[r][c]);
    if (t && t.type === 'wall' && pieces.length === 1 && pieces[0].type === 'cap') {
      state.board[r][c][state.board[r][c].length - 1] = { player: t.player, type: 'flat' };
      state.board[r][c].push(pieces[0]);
    } else {
      pieces.forEach(function (p) { state.board[r][c].push(p); });
    }
    return true;
  }

  function moveStackStep(state, r, c, dropCount) {
    if (!state.carried || !state.carried.length) return false;
    const last = state.path[state.path.length - 1];
    if (Math.abs(last.r - r) + Math.abs(last.c - c) !== 1) return false;
    if (last.r !== r && last.c !== c) return false;
    if (state.path.length > 1) {
      const dirR = last.r - state.path[state.path.length - 2].r;
      const dirC = last.c - state.path[state.path.length - 2].c;
      if (r - last.r !== dirR || c - last.c !== dirC) return false;
    }
    if (!canEnter(state, r, c, state.carried, state.carried.length === dropCount)) return false;
    if (!dropOn(state, r, c, dropCount, state.carried)) return false;
    state.path.push({ r: r, c: c, drop: dropCount });
    if (state.carried.length === 0) {
      state.selected = null;
      state.carried = null;
      state.path = [];
      return 'done';
    }
    return true;
  }

  function cancelMove(state) {
    if (state.carried && state.path.length) {
      let start = state.path[0];
      state.board[start.r][start.c] = state.board[start.r][start.c].concat(state.carried);
      state.carried = null;
      state.selected = null;
      state.path = [];
      return true;
    }
    return false;
  }

  function snapshot(state) { return { board: cloneBoard(state.board), reserves: JSON.parse(JSON.stringify(state.reserves)), turn: state.turn, firstMoves: state.firstMoves, winner: state.winner, draw: state.draw, status: state.status, scoreboard: JSON.parse(JSON.stringify(state.scoreboard)) }; }
  function undo(state) {
    const prev = state.history.pop();
    if (!prev) return false;
    state.board = prev.board;
    state.reserves = prev.reserves;
    state.turn = prev.turn;
    state.firstMoves = prev.firstMoves;
    state.winner = prev.winner;
    state.draw = prev.draw;
    state.status = prev.status;
    state.scoreboard = prev.scoreboard;
    state.selected = null; state.carried = null; state.path = [];
    saveScoreboard(state);
    return true;
  }

  function pushHistory(state) { state.history.push(snapshot(state)); if (state.history.length > 200) state.history.shift(); }

  function applyMove(state, move) {
    pushHistory(state);
    let ok = false;
    if (move.type === 'place') {
      if (state.firstMoves < 2) {
        ok = applyPlacement(state, state.turn, move.r, move.c, 'flat');
      } else {
        ok = applyPlacement(state, state.turn, move.r, move.c, move.piece);
      }
    } else if (move.type === 'stack') {
      const st = startStackMove(state, move.from.r, move.from.c, move.count);
      if (st) {
        let res = 'pending';
        for (let i = 0; i < move.steps.length; i++) {
          const step = move.steps[i];
          res = moveStackStep(state, step.r, step.c, step.drop);
          if (res === false) { res = false; break; }
        }
        ok = res === 'done';
        if (state.carried) cancelMove(state);
      }
    }
    if (!ok) { state.history.pop(); return false; }
    if (endIfNeeded(state)) { state.selected = null; state.carried = null; state.path = []; return true; }
    state.turn = state.turn === 'W' ? 'B' : 'W';
    state.status = (state.turn === 'W' ? 'White' : 'Black') + ' to move';
    state.selected = null; state.carried = null; state.path = [];
    return true;
  }

  function generateMoves(state, player) {
    let moves = [];
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      if (state.board[r][c].length) continue;
      if (state.firstMoves < 2) {
        moves.push({ type: 'place', r: r, c: c, piece: 'flat' });
      } else {
        if (state.reserves[player].flat > 0) {
          moves.push({ type: 'place', r: r, c: c, piece: 'flat' });
          moves.push({ type: 'place', r: r, c: c, piece: 'wall' });
        }
        if (state.reserves[player].cap > 0) moves.push({ type: 'place', r: r, c: c, piece: 'cap' });
      }
    }
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      let stack = state.board[r][c];
      if (!controlled(stack, player)) continue;
      for (let count = 1; count <= Math.min(5, stack.length); count++) {
        for (const d of DIRS) {
          const nr = r + d[0];
          const nc = c + d[1];
          if (nr < 0 || nc < 0 || nr >= SIZE || nc >= SIZE) continue;
          const t = top(state.board[nr][nc]);
          if (t && (t.type === 'wall' || t.type === 'cap')) continue;
          moves.push({ type: 'stack', from: { r: r, c: c }, to: { r: nr, c: nc }, count: count, steps: [{ r: nr, c: nc, drop: count }] });
        }
      }
    }
    return moves;
  }

  function computerMove(state) {
    if (state.winner || state.draw) return;
    const start = Date.now();
    const player = state.turn;
    const opp = player === 'W' ? 'B' : 'W';
    const moves = generateMoves(state, player);
    for (const m of moves) {
      let clone = JSON.parse(JSON.stringify(snapshot(state)));
      clone.history = [];
      if (applyMove(clone, m) && clone.winner === player) { applyMove(state, m); return; }
    }
    for (const m of moves) {
      let clone = JSON.parse(JSON.stringify(snapshot(state)));
      clone.history = [];
      if (applyMove(clone, m)) {
        const oppMoves = generateMoves(clone, opp);
        let oppCanRoad = false;
        for (const om of oppMoves) {
          if (Date.now() - start > 200) break;
          const c2 = JSON.parse(JSON.stringify(snapshot(clone)));
          c2.history = [];
          if (applyMove(c2, om) && c2.winner === opp) { oppCanRoad = true; break; }
        }
        if (!oppCanRoad) { applyMove(state, m); return; }
      }
      if (Date.now() - start > 250) break;
    }
    let best = null;
    let bestScore = -1;
    for (const m of moves) {
      if (Date.now() - start > 300) break;
      const clone = JSON.parse(JSON.stringify(snapshot(state)));
      clone.history = [];
      if (applyMove(clone, m)) {
        let score = countFlats(clone.board, player);
        if (score > bestScore) { bestScore = score; best = m; }
      }
    }
    if (best) applyMove(state, best); else if (moves.length) applyMove(state, moves[0]);
  }

  function renderBoard(state, container) {
    if (!container) return;
    container.innerHTML = '';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 500 500');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Tak board');
    const cell = 100;
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', String(c * cell + 4));
      rect.setAttribute('y', String(r * cell + 4));
      rect.setAttribute('width', String(cell - 8));
      rect.setAttribute('height', String(cell - 8));
      rect.setAttribute('class', 'square' + (state.selected && state.selected.r === r && state.selected.c === c ? ' selected' : ''));
      rect.setAttribute('data-r', String(r));
      rect.setAttribute('data-c', String(c));
      rect.setAttribute('tabindex', '0');
      rect.setAttribute('role', 'button');
      rect.setAttribute('aria-label', 'Square row ' + (r + 1) + ' column ' + (c + 1));
      g.appendChild(rect);
      let stack = state.board[r][c];
      stack.forEach(function (p, i) {
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', String(c * cell + 50));
        circle.setAttribute('cy', String(r * cell + 50));
        circle.setAttribute('r', String(Math.max(6, 18 - i * 2)));
        if (p.type === 'wall') {
          circle.setAttribute('class', 'piece-wall');
        } else if (p.type === 'cap') {
          circle.setAttribute('class', 'piece-cap');
        } else {
          circle.setAttribute('class', p.player === 'W' ? 'piece-white' : 'piece-black');
        }
        g.appendChild(circle);
      });
      svg.appendChild(g);
    }
    container.appendChild(svg);
  }

  function updateUI(state) {
    const status = document.getElementById('tak-status');
    if (status) status.textContent = state.status;
    const rw = document.getElementById('reserve-white-flat');
    const rwc = document.getElementById('reserve-white-cap');
    const rb = document.getElementById('reserve-black-flat');
    const rbc = document.getElementById('reserve-black-cap');
    if (rw) rw.textContent = String(state.reserves.W.flat);
    if (rwc) rwc.textContent = String(state.reserves.W.cap);
    if (rb) rb.textContent = String(state.reserves.B.flat);
    if (rbc) rbc.textContent = String(state.reserves.B.cap);
    const sw = document.getElementById('score-white');
    const sb = document.getElementById('score-black');
    const sd = document.getElementById('score-draw');
    if (sw) sw.textContent = String(state.scoreboard.W || 0);
    if (sb) sb.textContent = String(state.scoreboard.B || 0);
    if (sd) sd.textContent = String(state.scoreboard.D || 0);
    const board = document.getElementById('tak-board');
    renderBoard(state, board);
  }

  function initBoardPage() {
    const boardNode = document.getElementById('tak-board');
    if (!boardNode) return;
    let state = initialState({ mode: 'local' });
    let selectedPiece = 'flat';

    function refresh() { updateUI(state); }

    function handleSquareClick(r, c) {
      if (state.winner || state.draw) return;
      if (state.carried) {
        const dropInput = document.getElementById('tak-drop');
        let drop = dropInput ? parseInt(dropInput.value, 10) : 1;
        if (!Number.isFinite(drop) || drop < 1) drop = 1;
        if (drop > state.carried.length) drop = state.carried.length;
        const res = moveStackStep(state, r, c, drop);
        if (res === 'done') {
          if (endIfNeeded(state)) {
            // ended
          } else {
            state.turn = state.turn === 'W' ? 'B' : 'W';
            state.status = (state.turn === 'W' ? 'White' : 'Black') + ' to move';
            if (state.mode === 'computer' && state.turn === state.computer && !state.winner) {
              computerMove(state);
            }
          }
        } else if (res === false) {
          state.status = 'Invalid move step. Choose an adjacent square in a straight line.';
        }
        refresh();
        return;
      }
      // Placement on empty square
      const stack = state.board[r][c];
      if (stack.length === 0) {
        pushHistory(state);
        let ok = applyPlacement(state, state.turn, r, c, selectedPiece);
        if (!ok) {
          state.history.pop();
          state.status = 'Cannot place there.';
          refresh();
          return;
        }
        if (endIfNeeded(state)) {
          refresh();
          return;
        }
        state.turn = state.turn === 'W' ? 'B' : 'W';
        state.status = (state.turn === 'W' ? 'White' : 'Black') + ' to move';
        if (state.mode === 'computer' && state.turn === state.computer && !state.winner) {
          computerMove(state);
        }
        refresh();
        return;
      }
      // Select stack for move if controlled
      if (controlled(stack, state.turn)) {
        state.selected = { r: r, c: c };
        state.status = 'Stack selected. Use Start stack move or click to place elsewhere.';
        refresh();
      }
    }

    boardNode.addEventListener('click', function (event) {
      let target = event.target;
      if (!target || !target.getAttribute) return;
      let r = target.getAttribute('data-r');
      let c = target.getAttribute('data-c');
      if (r === null || c === null) return;
      handleSquareClick(parseInt(r, 10), parseInt(c, 10));
    });

    boardNode.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const target = event.target;
      if (!target || !target.getAttribute) return;
      const r = target.getAttribute('data-r');
      const c = target.getAttribute('data-c');
      if (r === null || c === null) return;
      event.preventDefault();
      handleSquareClick(parseInt(r, 10), parseInt(c, 10));
    });

    const newGameBtn = document.getElementById('tak-new-game');
    if (newGameBtn) newGameBtn.addEventListener('click', function () {
      const modeNode = document.getElementById('tak-mode');
      const mode = modeNode ? modeNode.value : 'local';
      const score = state.scoreboard;
      state = initialState({ mode: mode });
      state.scoreboard = score;
      state.status = 'White to move';
      refresh();
    });

    const undoBtn = document.getElementById('tak-undo');
    if (undoBtn) undoBtn.addEventListener('click', function () {
      if (state.carried) { cancelMove(state); state.status = 'Move cancelled.'; refresh(); return; }
      if (!undo(state)) { state.status = 'Nothing to undo.'; }
      refresh();
    });

    const cancelBtn = document.getElementById('tak-cancel');
    if (cancelBtn) cancelBtn.addEventListener('click', function () {
      if (!cancelMove(state)) { state.status = 'No stack move to cancel.'; }
      else { state.status = (state.turn === 'W' ? 'White' : 'Black') + ' to move'; }
      refresh();
    });

    const modeSelect = document.getElementById('tak-mode');
    if (modeSelect) modeSelect.addEventListener('change', function () {
      state.mode = modeSelect.value;
      state.status = (state.turn === 'W' ? 'White' : 'Black') + ' to move (' + (state.mode === 'computer' ? 'vs computer' : 'local') + ')';
      refresh();
    });

    const startStackBtn = document.getElementById('tak-start-stack');
    if (startStackBtn) startStackBtn.addEventListener('click', function () {
      if (!state.selected) { state.status = 'Select a controlled stack first.'; refresh(); return; }
      const countInput = document.getElementById('tak-count');
      let count = countInput ? parseInt(countInput.value, 10) : 1;
      if (!Number.isFinite(count) || count < 1) count = 1;
      pushHistory(state);
      const ok = startStackMove(state, state.selected.r, state.selected.c, count);
      if (!ok) { state.history.pop(); state.status = 'Cannot lift that stack.'; refresh(); return; }
      state.status = 'Stack lifted. Click adjacent squares to drop stones.';
      refresh();
    });

    const applyStepBtn = document.getElementById('tak-apply-step');
    if (applyStepBtn) applyStepBtn.addEventListener('click', function () {
      if (!state.carried) { state.status = 'No carried stack. Start a stack move first.'; refresh(); return; }
      state.status = 'Click an adjacent square to apply the next drop step.';
      refresh();
    });

    const pieceFlat = document.getElementById('piece-flat');
    const pieceWall = document.getElementById('piece-wall');
    const pieceCap = document.getElementById('piece-cap');
    function setPiece(piece) {
      selectedPiece = piece;
      [pieceFlat, pieceWall, pieceCap].forEach(function (btn) {
        if (!btn) return;
        const active = btn.getAttribute('data-piece') === piece;
        btn.classList.toggle('secondary', !active);
      });
      state.status = 'Selected piece: ' + (piece === 'cap' ? 'capstone' : piece) + '.';
      refresh();
    }
    if (pieceFlat) pieceFlat.addEventListener('click', function () { setPiece('flat'); });
    if (pieceWall) pieceWall.addEventListener('click', function () { setPiece('wall'); });
    if (pieceCap) pieceCap.addEventListener('click', function () { setPiece('cap'); });

    refresh();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBoardPage);
  } else {
    initBoardPage();
  }

  window.Iridescence = window.Iridescence || {};
  window.Iridescence.Tak = {
    SIZE: SIZE,
    initialState: initialState,
    applyPlacement: applyPlacement,
    startStackMove: startStackMove,
    moveStackStep: moveStackStep,
    cancelMove: cancelMove,
    undo: undo,
    computerMove: computerMove,
    renderBoard: renderBoard,
    countFlats: countFlats,
    roads: roads,
    generateMoves: generateMoves,
    applyMove: applyMove,
    snapshot: snapshot
  };
})();
