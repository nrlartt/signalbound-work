(function () {
  'use strict';
  const SIZE = 7;
  const STORAGE_KEY = 'wingcase.entrapment';
  const boardEl = document.getElementById('board');
  const statusEl = document.getElementById('game-status');
  const moveListEl = document.getElementById('move-list');
  const resultEl = document.getElementById('result-text');
  let state = null;
  let history = [];

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function key(r, c, dir) { return r + ',' + c + ',' + dir; }
  function inBounds(r, c) { return r >= 0 && r < SIZE && c >= 0 && c < SIZE; }
  function squareEmpty(r, c) { return !state.roamers.some(function (x) { return !x.removed && x.r === r && x.c === c; }); }
  function barrierAt(r, c, dir) {
    return state.barriers.find(function (b) { return b.r === r && b.c === c && b.dir === dir; });
  }
  function roamerAt(r, c) { return state.roamers.find(function (x) { return !x.removed && x.r === r && x.c === c; }); }

  function legalMovesFor(roamer) {
    const moves = [];
    let dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    dirs.forEach(function (d) {
      for (let step = 1; step <= 2; step++) {
        let r = roamer.r + d[0] * step;
        let c = roamer.c + d[1] * step;
        if (!inBounds(r, c)) return;
        if (!squareEmpty(r, c)) return;
        if (step === 1) {
          moves.push({ r: r, c: c });
        } else {
          const midR = roamer.r + d[0];
          const midC = roamer.c + d[1];
          const midRoamer = roamerAt(midR, midC);
          const midBarrier = barrierAt(midR, midC, d[0] === 0 ? 'v' : 'h');
          if (midRoamer && midRoamer.player === roamer.player) moves.push({ r: r, c: c, jump: 'roamer', midR: midR, midC: midC });
          else if (midBarrier && midBarrier.player === roamer.player && midBarrier.upright === false) moves.push({ r: r, c: c, jump: 'barrier', midR: midR, midC: midC, barrierId: midBarrier.id });
          else if (squareEmpty(midR, midC)) moves.push({ r: r, c: c });
          else return;
        }
      }
    });
    return moves;
  }

  function isCaptured(roamer) {
    let dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    return dirs.every(function (d) {
      let r = roamer.r + d[0];
      let c = roamer.c + d[1];
      if (!inBounds(r, c)) return true;
      const other = roamerAt(r, c);
      if (other && other.player !== roamer.player) return true;
      let b = barrierAt(roamer.r, roamer.c, d[0] === 0 ? 'v' : 'h') || barrierAt(r, c, d[0] === 0 ? 'v' : 'h');
      if (b && b.upright) return true;
      if (b && b.player !== roamer.player) return true;
      return false;
    });
  }

  function removeCaptured() {
    let changed = false;
    state.roamers.forEach(function (roamer) {
      if (roamer.removed) return;
      if (isCaptured(roamer)) { roamer.removed = true; changed = true; }
    });
    return changed;
  }

  function countRoamers(player) { return state.roamers.filter(function (x) { return x.player === player && !x.removed; }).length; }
  function countBarriers(player) { return state.barriersLeft[player]; }

  function updateCounts() {
    const o = document.getElementById('orange-roamers');
    const g = document.getElementById('green-roamers');
    const ob = document.getElementById('orange-barriers');
    const gb = document.getElementById('green-barriers');
    if (o) o.textContent = countRoamers(0);
    if (g) g.textContent = countRoamers(1);
    if (ob) ob.textContent = countBarriers(0);
    if (gb) gb.textContent = countBarriers(1);
  }

  function render() {
    if (!boardEl) return;
    let svg = '<svg viewBox="0 0 700 700" width="100%" height="100%" role="img" aria-label="Entrapment board">';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        svg += '<rect class="board-square" data-square="' + r + ',' + c + '" x="' + (c * 100) + '" y="' + (r * 100) + '" width="96" height="96" rx="8" fill="#FFF7ED" stroke="#7C4A2D" stroke-width="2"></rect>';
      }
    }
    state.barriers.forEach(function (b) {
      if (b.dir === 'h') svg += '<rect data-groove="' + b.r + ',' + b.c + ',h" x="' + (b.c * 100 + 8) + '" y="' + (b.r * 100 + 96) + '" width="80" height="8" rx="4" fill="' + (b.upright ? '#1F2937' : '#7C4A2D') + '"></rect>';
      else svg += '<rect data-groove="' + b.r + ',' + b.c + ',v" x="' + (b.c * 100 + 96) + '" y="' + (b.r * 100 + 8) + '" width="8" height="80" rx="4" fill="' + (b.upright ? '#1F2937' : '#7C4A2D') + '"></rect>';
    });
    state.roamers.forEach(function (roamer) {
      if (roamer.removed) return;
      const fill = roamer.player === 0 ? '#EA580C' : '#3F6212';
      svg += '<circle data-roamer="' + roamer.id + '" cx="' + (roamer.c * 100 + 48) + '" cy="' + (roamer.r * 100 + 48) + '" r="28" fill="' + fill + '"></circle>';
    });
    if (state.selectedRoamer !== null) {
      let roamer = state.roamers.find(function (x) { return x.id === state.selectedRoamer; });
      if (roamer) {
        legalMovesFor(roamer).forEach(function (m) {
          svg += '<rect data-move="' + m.r + ',' + m.c + '" x="' + (m.c * 100 + 34) + '" y="' + (m.r * 100 + 34) + '" width="28" height="28" rx="14" fill="#EAB308" opacity="0.85"></rect>';
        });
      }
    }
    svg += '</svg>';
    boardEl.innerHTML = svg;
    updateCounts();
    if (statusEl) statusEl.textContent = state.message;
  }

  function saveResult() {
    try {
      const data = { winner: state.winner, moves: state.moveList };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function newGame() {
    history = [];
    state = {
      phase: 'placement',
      turn: 0,
      action: 0,
      roamers: [],
      barriers: [],
      barriersLeft: [25, 25],
      selectedRoamer: null,
      pendingMove: null,
      moveList: [],
      winner: null,
      message: 'Orange places a roamer.',
      mode: document.getElementById('game-mode') ? document.getElementById('game-mode').value : 'two-player'
    };
    for (let i = 0; i < 3; i++) {
      state.roamers.push({ id: 'O' + i, player: 0, r: -1, c: -1, removed: true });
      state.roamers.push({ id: 'G' + i, player: 1, r: -1, c: -1, removed: true });
    }
    state.roamers = [];
    render();
  }

  function pushHistory() { history.push(clone(state)); }

  function finishTurn() {
    removeCaptured();
    const winner = [0, 1].find(function (p) { return countRoamers(1 - p) === 0; });
    if (winner !== undefined) {
      state.winner = winner;
      state.message = (winner === 0 ? 'Orange' : 'Green') + ' wins.';
      saveResult();
      render();
      return;
    }
    state.turn = 1 - state.turn;
    state.action = 0;
    state.selectedRoamer = null;
    state.pendingMove = null;
    state.message = (state.turn === 0 ? 'Orange' : 'Green') + (state.phase === 'placement' ? ' places a roamer.' : ' moves a roamer.');
    render();
    if (state.mode === 'ai' && state.turn === 1 && !state.winner) setTimeout(aiTurn, 250);
  }

  function placeRoamer(r, c) {
    if (state.phase !== 'placement') return;
    if (!squareEmpty(r, c)) return;
    const player = state.turn;
    let id = (player === 0 ? 'O' : 'G') + state.roamers.filter(function (x) { return x.player === player; }).length;
    state.roamers.push({ id: id, player: player, r: r, c: c, removed: false });
    state.moveList.push(player === 0 ? 'Orange places ' + id : 'Green places ' + id);
    pushHistory();
    if (state.roamers.length === 6) {
      state.phase = 'play';
      state.turn = 0;
      state.action = 0;
      state.message = 'Orange moves a roamer.';
      render();
      return;
    }
    state.turn = 1 - state.turn;
    state.message = (state.turn === 0 ? 'Orange' : 'Green') + ' places a roamer.';
    render();
  }

  function moveRoamer(roamer, move) {
    pushHistory();
    roamer.r = move.r;
    roamer.c = move.c;
    if (move.jump === 'barrier') {
      const b = state.barriers.find(function (x) { return x.id === move.barrierId; });
      if (b) b.upright = true;
    }
    state.moveList.push((roamer.player === 0 ? 'Orange' : 'Green') + ' moves ' + roamer.id);
    state.selectedRoamer = null;
    state.pendingMove = null;
    if (state.phase === 'play' && state.action === 0) {
      state.action = 1;
      state.message = (roamer.player === 0 ? 'Orange' : 'Green') + ': place a barrier or move again.';
      render();
    } else {
      finishTurn();
    }
  }

  function placeBarrier(r, c, dir) {
    if (state.barriersLeft[state.turn] <= 0) return false;
    if (barrierAt(r, c, dir)) return false;
    pushHistory();
    state.barriers.push({ id: 'B' + state.barriers.length, player: state.turn, r: r, c: c, dir: dir, upright: false });
    state.barriersLeft[state.turn]--;
    state.moveList.push((state.turn === 0 ? 'Orange' : 'Green') + ' places barrier');
    finishTurn();
    return true;
  }

  function moveRestingBarrier(barrier, r, c, dir) {
    if (barrier.upright || barrier.player !== state.turn) return false;
    if (barrierAt(r, c, dir)) return false;
    pushHistory();
    barrier.r = r; barrier.c = c; barrier.dir = dir;
    state.moveList.push((state.turn === 0 ? 'Orange' : 'Green') + ' moves barrier');
    finishTurn();
    return true;
  }

  function aiTurn() {
    if (state.winner || state.turn !== 1) return;
    if (state.phase === 'placement') {
      let best = null;
      for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (squareEmpty(r, c)) { best = { r: r, c: c }; break; }
      if (best) placeRoamer(best.r, best.c);
      return;
    }
    const roamers = state.roamers.filter(function (x) { return x.player === 1 && !x.removed; });
    let chosen = null; let chosenMove = null; let bestScore = -999;
    roamers.forEach(function (roamer) {
      legalMovesFor(roamer).forEach(function (m) {
        const score = -legalMovesFor({ r: m.r, c: m.c, player: 0 }).length;
        if (score > bestScore) { bestScore = score; chosen = roamer; chosenMove = m; }
      });
    });
    if (chosen && chosenMove) {
      state.selectedRoamer = chosen.id;
      render();
      moveRoamer(chosen, chosenMove);
    }
    if (state.action === 1 && !state.winner) {
      const opp = state.roamers.filter(function (x) { return x.player === 0 && !x.removed; });
      let placed = false;
      opp.forEach(function (roamer) {
        if (placed) return;
        const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        dirs.forEach(function (d) {
          if (placed) return;
          const gr = roamer.r + d[0];
          const gc = roamer.c + d[1];
          if (inBounds(gr, gc) && inBounds(gr + d[0], gc + d[1])) {
            let dir = d[0] === 0 ? 'v' : 'h';
            if (placeBarrier(gr, gc, dir)) placed = true;
          }
        });
      });
      if (!placed) finishTurn();
    }
  }

  function undo() {
    const prev = history.pop();
    if (!prev) return;
    state = prev;
    render();
  }

  function handleBoardClick(event) {
    const square = event.target.closest ? event.target.closest('[data-square]') : null;
    const groove = event.target.closest ? event.target.closest('[data-groove]') : null;
    const roamer = event.target.closest ? event.target.closest('[data-roamer]') : null;
    const move = event.target.closest ? event.target.closest('[data-move]') : null;
    if (state.winner) return;
    if (state.phase === 'placement') {
      if (square) {
        let parts = square.getAttribute('data-square').split(',');
        placeRoamer(Number(parts[0]), Number(parts[1]));
      }
      return;
    }
    if (roamer) {
      const id = roamer.getAttribute('data-roamer');
      let found = state.roamers.find(function (x) { return x.id === id && x.player === state.turn && !x.removed; });
      if (found && state.action === 0) { state.selectedRoamer = id; render(); }
      return;
    }
    if (move && state.selectedRoamer) {
      let parts = move.getAttribute('data-move').split(',');
      let found = state.roamers.find(function (x) { return x.id === state.selectedRoamer; });
      const legal = legalMovesFor(found).find(function (m) { return m.r === Number(parts[0]) && m.c === Number(parts[1]); });
      if (legal) moveRoamer(found, legal);
      return;
    }
    if (square && state.action === 1 && state.selectedRoamer === null) {
      // allow second roamer move
      let parts = square.getAttribute('data-square').split(',');
      const found = roamerAt(Number(parts[0]), Number(parts[1]));
      if (found && found.player === state.turn && !found.removed) {
        state.selectedRoamer = found.id;
        render();
      }
      return;
    }
    if (groove && state.action === 1) {
      const parts = groove.getAttribute('data-groove').split(',');
      const r = Number(parts[0]); const c = Number(parts[1]); const dir = parts[2];
      if (state.barriersLeft[state.turn] > 0) placeBarrier(r, c, dir);
      else {
        const resting = state.barriers.find(function (b) { return b.player === state.turn && !b.upright && b.r === r && b.c === c && b.dir === dir; });
        if (resting) moveRestingBarrier(resting, r, c, dir);
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    const newBtn = document.getElementById('new-game');
    const undoBtn = document.getElementById('undo');
    const modeSel = document.getElementById('game-mode');
    if (newBtn) newBtn.addEventListener('click', newGame);
    if (undoBtn) undoBtn.addEventListener('click', undo);
    if (modeSel) modeSel.addEventListener('change', function () { if (state) state.mode = modeSel.value; });
    if (boardEl) boardEl.addEventListener('click', handleBoardClick);
    newGame();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && resultEl) resultEl.textContent = saved.winner === 0 ? 'Last winner: Orange' : saved.winner === 1 ? 'Last winner: Green' : '';
    } catch (e) {}
  });
})();