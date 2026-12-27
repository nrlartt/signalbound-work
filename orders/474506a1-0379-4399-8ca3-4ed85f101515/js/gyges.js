(function () {
  'use strict';
  const K = window.CarouselKit || {};
  const STORAGE_KEY = 'carousel.gyges';
  const SIZE = 6;
  let state = null;
  let undoStack = [];
  let selected = null;
  let legalDests = [];
  let pendingPlace = 1;

  function emptyBoard() { return Array.from({ length: SIZE }, function () { return Array(SIZE).fill(null); }); }
  function cloneBoard(b) { return b.map(function (r) { return r.slice(); }); }
  function inBounds(r, c) { return r >= 0 && r < SIZE && c >= 0 && c < SIZE; }
  function isGoal(r, c) { return (r === -1 || r === SIZE) && c >= 2 && c <= 3; }
  function playerStartRow(p) { return p === 0 ? SIZE - 1 : 0; }
  function opponentGoalRow(p) { return p === 0 ? -1 : SIZE; }
  function nearestRows(p) {
    let rows = p === 0 ? [5,4,3,2,1,0] : [0,1,2,3,4,5];
    return rows;
  }
  function hasPieceInRow(board, row, p) {
    if (row < 0 || row >= SIZE) return false;
    for (let c = 0; c < SIZE; c++) if (board[row][c]) return true;
    return false;
  }
  function allowedSourceRows(board, p) {
    let rows = nearestRows(p);
    let chosen = null;
    for (let i = 0; i < rows.length; i++) {
      if (hasPieceInRow(board, rows[i], p)) { chosen = rows[i]; break; }
    }
    if (chosen === null) return [];
    // if no legal move from that row, try next rows
    const result = [chosen];
    // determine if any legal move exists from chosen
    let any = false;
    for (let c = 0; c < SIZE; c++) {
      if (board[chosen][c] && genMoves(board, chosen, c, p).length) { any = true; break; }
    }
    if (any) return result;
    // next rows
    const idx = rows.indexOf(chosen);
    for (let i = idx + 1; i < rows.length; i++) {
      if (hasPieceInRow(board, rows[i], p)) { result.push(rows[i]); break; }
    }
    return result;
  }

  function genMoves(board, sr, sc, p) {
    let piece = board[sr][sc];
    if (!piece) return [];
    const goalRow = opponentGoalRow(p);
    let moves = [];
    const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
    function dfs(r, c, remaining, visited, path) {
      if (remaining === 0) {
        // landing square already handled by caller? This function called after a step.
        return;
      }
      for (let d = 0; d < dirs.length; d++) {
        let nr = r + dirs[d][0];
        let nc = c + dirs[d][1];
        if (!inBounds(nr, nc) && !(nr === goalRow && nc >= 2 && nc <= 3)) continue;
        let key = nr + ',' + nc;
        if (visited.has(key)) continue;
        // goal handling
        if (nr === goalRow && nc >= 2 && nc <= 3) {
          if (remaining === 1) {
            // final landing goal
            if (!(sr === nr && sc === nc)) moves.push({ r: nr, c: nc, path: path.concat([[nr,nc]]) });
          }
          // cannot pass through goal
          continue;
        }
        if (!inBounds(nr, nc)) continue;
        let occ = board[nr][nc];
        if (occ) {
          // can land on piece only if this is final step of current segment
          if (remaining === 1) {
            if (!(sr === nr && sc === nc)) {
              // bounce
              const newRem = occ.rings;
              let newVisited = new Set(visited); newVisited.add(key);
              // continue bounce from nr,nc with newRem, but do not stop
              bounceDfs(nr, nc, newRem, newVisited, path.concat([[nr,nc]]));
            }
          }
          // cannot pass through occupied
        } else {
          if (remaining === 1) {
            if (!(sr === nr && sc === nc)) moves.push({ r: nr, c: nc, path: path.concat([[nr,nc]]) });
          } else {
            let newVisited = new Set(visited); newVisited.add(key);
            dfs(nr, nc, remaining - 1, newVisited, path.concat([[nr,nc]]));
          }
        }
      }
    }
    function bounceDfs(r, c, remaining, visited, path) {
      if (remaining <= 0) return;
      for (let d = 0; d < dirs.length; d++) {
        const nr = r + dirs[d][0];
        const nc = c + dirs[d][1];
        if (!inBounds(nr, nc) && !(nr === goalRow && nc >= 2 && nc <= 3)) continue;
        const key = nr + ',' + nc;
        if (visited.has(key)) continue;
        if (nr === goalRow && nc >= 2 && nc <= 3) {
          if (remaining === 1) {
            if (!(sr === nr && sc === nc)) moves.push({ r: nr, c: nc, path: path.concat([[nr,nc]]) });
          }
          continue;
        }
        if (!inBounds(nr, nc)) continue;
        const occ = board[nr][nc];
        if (occ) {
          if (remaining === 1) {
            if (!(sr === nr && sc === nc)) {
              let newVisited = new Set(visited); newVisited.add(key);
              bounceDfs(nr, nc, occ.rings, newVisited, path.concat([[nr,nc]]));
            }
          }
        } else {
          if (remaining === 1) {
            if (!(sr === nr && sc === nc)) moves.push({ r: nr, c: nc, path: path.concat([[nr,nc]]) });
          } else {
            const newVisited = new Set(visited); newVisited.add(key);
            bounceDfs(nr, nc, remaining - 1, newVisited, path.concat([[nr,nc]]));
          }
        }
      }
    }
    const visited = new Set(); visited.add(sr + ',' + sc);
    dfs(sr, sc, piece.rings, visited, []);
    // dedupe destinations
    const seen = new Set();
    return moves.filter(function (m) {
      const k = m.r + ',' + m.c;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  function allLegalMoves(board, p) {
    let rows = allowedSourceRows(board, p);
    const out = [];
    for (let i = 0; i < rows.length; i++) {
      let r = rows[i];
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c]) {
          let ms = genMoves(board, r, c, p);
          ms.forEach(function (m) { out.push({ from: { r: r, c: c }, to: { r: m.r, c: m.c } }); });
        }
      }
    }
    return out;
  }

  function applyMove(stateObj, move) {
    const b = cloneBoard(stateObj.board);
    let piece = b[move.from.r][move.from.c];
    b[move.from.r][move.from.c] = null;
    let win = false;
    if (move.to.r === opponentGoalRow(stateObj.turn)) {
      win = true;
    } else {
      b[move.to.r][move.to.c] = piece;
    }
    const next = (stateObj.turn + 1) % 2;
    return { board: b, turn: next, winner: win ? stateObj.turn : null, draw: false, setup: false, inventory: stateObj.inventory, setupTurn: stateObj.setupTurn, firstPlayer: stateObj.firstPlayer, mode: stateObj.mode, moveCount: stateObj.moveCount + 1 };
  }

  function opponentHasWinningMove(stateObj) {
    let moves = allLegalMoves(stateObj.board, stateObj.turn);
    return moves.some(function (m) {
      let ns = applyMove(stateObj, m);
      return ns.winner === stateObj.turn;
    });
  }

  function aiChoose(stateObj) {
    const moves = allLegalMoves(stateObj.board, stateObj.turn);
    // winning move
    for (let i = 0; i < moves.length; i++) {
      let ns = applyMove(stateObj, moves[i]);
      if (ns.winner === stateObj.turn) return moves[i];
    }
    // prefer not letting opponent win at once
    const safe = moves.filter(function (m) {
      let ns = applyMove(stateObj, m);
      const oppState = Object.assign({}, stateObj, { board: ns.board, turn: ns.turn });
      return !opponentHasWinningMove(oppState);
    });
    if (safe.length) return safe[0];
    return moves.length ? moves[0] : null;
  }

  function newGame(mode) {
    state = {
      board: emptyBoard(),
      turn: 0,
      winner: null,
      draw: false,
      setup: true,
      inventory: [ {1:2,2:2,3:2}, {1:2,2:2,3:2} ],
      setupTurn: 0,
      firstPlayer: 0,
      mode: mode || 'two',
      moveCount: 0,
      history: []
    };
    undoStack = [];
    selected = null;
    legalDests = [];
    render();
  }

  function placePiece(r, c, rings) {
    if (!state || !state.setup) return;
    if (r !== playerStartRow(state.setupTurn)) return;
    if (state.board[r][c]) return;
    if (!state.inventory[state.setupTurn][rings] || state.inventory[state.setupTurn][rings] <= 0) return;
    state.board[r][c] = { rings: rings };
    state.inventory[state.setupTurn][rings]--;
    state.history.push({ type: 'place', player: state.setupTurn, r: r, c: c, rings: rings });
    // alternate setup turns until all placed
    const remaining = Object.values(state.inventory[0]).reduce(function(a,b){return a+b;},0) + Object.values(state.inventory[1]).reduce(function(a,b){return a+b;},0);
    if (remaining > 0) {
      state.setupTurn = (state.setupTurn + 1) % 2;
    } else {
      state.setup = false;
      state.firstPlayer = 0; // first placed moves first (player 0 placed first by rule)
      state.turn = state.firstPlayer;
    }
    render();
  }

  function doMove(move) {
    undoStack.push(JSON.stringify(state));
    const ms = state.moveCount;
    const ns = applyMove(state, move);
    ns.history = state.history.concat([{ type: 'move', player: state.turn, from: move.from, to: move.to }]);
    state = ns;
    // check draw if no legal moves
    if (!state.winner && allLegalMoves(state.board, state.turn).length === 0) {
      state.draw = true;
    }
    selected = null;
    legalDests = [];
    if (state.winner !== null || state.draw) saveRecord();
    render();
    if (state.mode === 'ai' && state.turn === 1 && !state.winner && !state.draw) {
      setTimeout(function () {
        const m = aiChoose(state);
        if (m) doMove(m);
      }, 250);
    }
  }

  function saveRecord() {
    let raw = K.storageGet ? K.storageGet(STORAGE_KEY) : null;
    let rec = { p1: 0, p2: 0, draws: 0, ai: 0 };
    try { if (raw) rec = JSON.parse(raw); } catch (e) {}
    if (state.draw) rec.draws = (rec.draws || 0) + 1;
    else if (state.winner === 0) rec.p1 = (rec.p1 || 0) + 1;
    else if (state.winner === 1) { if (state.mode === 'ai') rec.ai = (rec.ai || 0) + 1; else rec.p2 = (rec.p2 || 0) + 1; }
    if (K.storageSet) K.storageSet(STORAGE_KEY, JSON.stringify(rec));
    renderRecord();
  }

  function undo() {
    const prev = undoStack.pop();
    if (!prev) return;
    state = JSON.parse(prev);
    selected = null;
    legalDests = [];
    render();
  }

  function render() {
    const status = document.getElementById('game-status');
    const turnEl = document.getElementById('turn');
    const rowEl = document.getElementById('move-row');
    const selEl = document.getElementById('selected-piece');
    let boardEl = document.getElementById('board');
    const moveList = document.getElementById('move-list');
    if (!boardEl) return;
    boardEl.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        let sq = document.createElement('button');
        sq.type = 'button';
        sq.className = 'square';
        sq.dataset.r = r;
        sq.dataset.c = c;
        const piece = state ? state.board[r][c] : null;
        if (piece) {
          const p = document.createElement('div');
          p.className = 'piece';
          p.textContent = piece.rings;
          sq.appendChild(p);
        }
        if (selected && selected.r === r && selected.c === c) sq.classList.add('selected');
        if (legalDests.some(function (d) { return d.r === r && d.c === c; })) sq.classList.add('legal');
        boardEl.appendChild(sq);
      }
    }
    if (state) {
      if (state.setup) {
        status.textContent = 'Setup: Player ' + (state.setupTurn + 1) + ' places a piece.';
        turnEl.textContent = 'Player ' + (state.setupTurn + 1);
        rowEl.textContent = 'Row ' + (playerStartRow(state.setupTurn) + 1);
      } else if (state.winner !== null) {
        status.textContent = 'Player ' + (state.winner + 1) + ' wins.';
        turnEl.textContent = 'Player ' + (state.winner + 1);
        rowEl.textContent = '-';
      } else if (state.draw) {
        status.textContent = 'Draw: no legal move.';
        turnEl.textContent = 'Draw';
        rowEl.textContent = '-';
      } else {
        status.textContent = 'Player ' + (state.turn + 1) + ' to move.';
        turnEl.textContent = 'Player ' + (state.turn + 1);
        let rows = allowedSourceRows(state.board, state.turn);
        rowEl.textContent = rows.map(function (x) { return 'Row ' + (x + 1); }).join(', ') || '-';
      }
      selEl.textContent = selected ? ('Ring ' + state.board[selected.r][selected.c].rings + ' at ' + (selected.r + 1) + ',' + (selected.c + 1)) : 'None';
    }
    if (moveList) {
      moveList.innerHTML = '';
      (state ? state.history : []).forEach(function (h) {
        const li = document.createElement('li');
        if (h.type === 'place') li.textContent = 'P' + (h.player + 1) + ' placed ring ' + h.rings + ' at ' + (h.r + 1) + ',' + (h.c + 1);
        else li.textContent = 'P' + (h.player + 1) + ' moved ' + (h.from.r + 1) + ',' + (h.from.c + 1) + ' to ' + (h.to.r + 1) + ',' + (h.to.c + 1);
        moveList.appendChild(li);
      });
    }
    renderRecord();
  }

  function renderRecord() {
    const el = document.getElementById('win-record');
    if (!el) return;
    const raw = K.storageGet ? K.storageGet(STORAGE_KEY) : null;
    let rec = { p1: 0, p2: 0, draws: 0, ai: 0 };
    try { if (raw) rec = JSON.parse(raw); } catch (e) {}
    el.textContent = 'P1 wins: ' + (rec.p1 || 0) + ', P2 wins: ' + (rec.p2 || 0) + ', AI wins: ' + (rec.ai || 0) + ', Draws: ' + (rec.draws || 0);
  }

  function handleClick(e) {
    const sq = e.target.closest('.square');
    if (!sq || !state) return;
    const r = Number(sq.dataset.r);
    const c = Number(sq.dataset.c);
    if (state.setup) {
      placePiece(r, c, pendingPlace);
      return;
    }
    if (state.winner !== null || state.draw) return;
    // select piece
    if (!selected) {
      const rows = allowedSourceRows(state.board, state.turn);
      if (rows.indexOf(r) === -1) return;
      if (!state.board[r][c]) return;
      selected = { r: r, c: c };
      legalDests = genMoves(state.board, r, c, state.turn).map(function (m) { return { r: m.r, c: m.c }; });
      render();
      return;
    }
    // move
    if (legalDests.some(function (d) { return d.r === r && d.c === c; })) {
      doMove({ from: selected, to: { r: r, c: c } });
    } else {
      selected = null;
      legalDests = [];
      render();
    }
  }

  function init() {
    try {
      const boardEl = document.getElementById('board');
      if (boardEl) boardEl.addEventListener('click', handleClick);
      const newBtn = document.getElementById('new-game');
      if (newBtn) newBtn.addEventListener('click', function () { newGame(document.getElementById('mode').value); });
      const undoBtn = document.getElementById('undo');
      if (undoBtn) undoBtn.addEventListener('click', undo);
      const modeSel = document.getElementById('mode');
      if (modeSel) modeSel.addEventListener('change', function () {});
      // place size selector optional
      if (!document.getElementById('place-size')) {
        const sel = document.createElement('select');
        sel.id = 'place-size';
        sel.setAttribute('aria-label', 'Ring size to place');
        [1,2,3].forEach(function (n) { const o = document.createElement('option'); o.value = n; o.textContent = n + ' ring' + (n > 1 ? 's' : ''); sel.appendChild(o); });
        sel.addEventListener('change', function () { pendingPlace = Number(sel.value); });
        const gameCard = document.querySelector('.card');
        if (gameCard) gameCard.appendChild(sel);
      }
      newGame('two');
    } catch (e) {
      const s = document.querySelector('[role="status"], [aria-live="polite"]');
      if (s) s.textContent = 'Gyges could not start: ' + (e && e.message ? e.message : e);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  if (typeof window !== 'undefined') window.Gyges = { newGame: newGame, state: function () { return state; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = window.Gyges;
})();
