(function () {
  'use strict';
  const R = window.Resonant || {};
  const storage = (R.storage || { get: function () { return null; }, set: function () {} });
  const ui = (R.ui || { setStatus: function (el, msg) { if (el) el.textContent = msg; } });
  const RESULTS_KEY = 'resonant.lgame.results';

  const SIZE = 4;
  const cells = function () { return Array.from(document.querySelectorAll('[data-board] .cell, #board .cell')); };

  function idx(r, c) { return r * SIZE + c; }
  function inBounds(r, c) { return r >= 0 && r < SIZE && c >= 0 && c < SIZE; }

  const SHAPES = [
    [[0,0],[1,0],[2,0],[2,1]],
    [[0,0],[1,0],[2,0],[2,-1]],
    [[0,0],[0,1],[0,2],[1,0]],
    [[0,0],[0,1],[0,2],[-1,0]]
  ];

  function normalize(shape) {
    const minR = Math.min.apply(null, shape.map(function (p) { return p[0]; }));
    const minC = Math.min.apply(null, shape.map(function (p) { return p[1]; }));
    return shape.map(function (p) { return [p[0] - minR, p[1] - minC]; });
  }
  function rotate(shape) {
    return normalize(shape.map(function (p) { return [p[1], -p[0]]; }));
  }
  function flip(shape) {
    return normalize(shape.map(function (p) { return [p[0], -p[1]]; }));
  }
  function allOrientations() {
    const out = [];
    const seen = {};
    let current = SHAPES[0];
    for (let i = 0; i < 8; i++) {
      let key = current.map(function (p) { return p.join(','); }).join('|');
      if (!seen[key]) { seen[key] = true; out.push(current.map(function (p) { return p.slice(); })); }
      current = i < 4 ? rotate(current) : flip(rotate(current));
    }
    return out;
  }
  const ORIENTATIONS = allOrientations();

  function placementsFor(shapeCells, occupied) {
    const result = [];
    for (let o = 0; o < ORIENTATIONS.length; o++) {
      const shape = ORIENTATIONS[o];
      const maxR = Math.max.apply(null, shape.map(function (p) { return p[0]; }));
      const maxC = Math.max.apply(null, shape.map(function (p) { return p[1]; }));
      for (let r = 0; r + maxR < SIZE; r++) {
        for (let c = 0; c + maxC < SIZE; c++) {
          const squares = shape.map(function (p) { return idx(r + p[0], c + p[1]); });
          if (squares.some(function (s) { return occupied.indexOf(s) !== -1; })) continue;
          result.push({ orientation: o, squares: squares });
        }
      }
    }
    const unique = [];
    const keys = {};
    result.forEach(function (p) {
      const key = p.squares.slice().sort().join(',');
      if (!keys[key]) { keys[key] = true; unique.push(p); }
    });
    return unique;
  }

  function cloneState(state) {
    return {
      blue: state.blue.slice(),
      red: state.red.slice(),
      neutrals: state.neutrals.slice(),
      turn: state.turn,
      phase: state.phase,
      selectedNeutral: state.selectedNeutral,
      moves: state.moves.slice(),
      over: state.over,
      winner: state.winner
    };
  }

  let state = null;
  let history = [];
  let mode = 'two-player';
  let selectedPlacement = 0;
  let legal = [];

  function occupiedAll(s) {
    return s.blue.concat(s.red).concat(s.neutrals);
  }
  function currentL(s) { return s.turn === 'blue' ? s.blue : s.red; }
  function otherL(s) { return s.turn === 'blue' ? s.red : s.blue; }

  function legalPlacements(s) {
    const occupied = otherL(s).concat(s.neutrals);
    let placements = placementsFor(currentL(s), occupied);
    return placements.filter(function (p) {
      return p.squares.some(function (sq) { return currentL(s).indexOf(sq) === -1; });
    });
  }

  function renderBoard() {
    let board = document.getElementById('board');
    if (!board) return;
    board.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'board-grid';
    for (let i = 0; i < 16; i++) {
      let cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cell';
      cell.dataset.index = String(i);
      const r = Math.floor(i / 4) + 1;
      const c = String.fromCharCode(65 + (i % 4));
      cell.setAttribute('aria-label', c + r);
      if (state.blue.indexOf(i) !== -1) { cell.textContent = 'B'; cell.style.background = '#2563EB'; cell.style.color = '#fff'; }
      else if (state.red.indexOf(i) !== -1) { cell.textContent = 'R'; cell.style.background = '#DC2626'; cell.style.color = '#fff'; }
      else if (state.neutrals.indexOf(i) !== -1) { cell.textContent = 'N'; cell.style.background = '#94A3B8'; cell.style.color = '#fff'; }
      grid.appendChild(cell);
    }
    legal.forEach(function (p, index) {
      p.squares.forEach(function (sq) {
        let cell = grid.children[sq];
        if (cell) {
          cell.classList.add('ghost');
          if (index === selectedPlacement) cell.classList.add('selected');
        }
      });
    });
    if (state.phase === 'neutral' && state.selectedNeutral !== null) {
      let cell = grid.children[state.selectedNeutral];
      if (cell) cell.classList.add('selected');
    }
    board.appendChild(grid);
  }

  function renderMoveList() {
    const list = document.getElementById('move-list');
    if (!list) return;
    list.innerHTML = '';
    state.moves.forEach(function (m, i) {
      const li = document.createElement('li');
      li.textContent = (i + 1) + '. ' + m;
      list.appendChild(li);
    });
  }

  function renderResults() {
    let el = document.getElementById('saved-results');
    if (!el) return;
    let results = [];
    try { results = JSON.parse(storage.get(RESULTS_KEY) || '[]'); } catch (e) { results = []; }
    if (!results.length) { el.textContent = 'No saved results yet.'; return; }
    el.textContent = results.slice(-5).map(function (r) { return r.winner + ' won (' + r.mode + ')'; }).join('; ');
  }

  function setStatus(msg, tone) {
    const el = document.getElementById('game-status');
    if (el) ui.setStatus(el, msg, tone);
  }

  function newGame() {
    state = {
      blue: [0,1,2,7],
      red: [5,9,13,14],
      neutrals: [4,6],
      turn: 'blue',
      phase: 'moveL',
      selectedNeutral: null,
      moves: [],
      over: false,
      winner: null
    };
    history = [];
    mode = (document.getElementById('game-mode') && document.getElementById('game-mode').value) || mode;
    beginTurn();
  }

  function beginTurn() {
    if (state.over) return;
    legal = legalPlacements(state);
    selectedPlacement = 0;
    state.phase = 'moveL';
    state.selectedNeutral = null;
    if (!legal.length) {
      state.over = true;
      state.winner = state.turn === 'blue' ? 'Red' : 'Blue';
      saveResult();
      setStatus(state.winner + ' wins. ' + (state.turn === 'blue' ? 'Blue' : 'Red') + ' has no legal L placement.', 'err');
      renderBoard();
      renderMoveList();
      renderResults();
      return;
    }
    setStatus((state.turn === 'blue' ? 'Blue' : 'Red') + ' to move: place your L.', '');
    renderBoard();
    renderMoveList();
    if (mode === 'computer' && state.turn === 'red') {
      setTimeout(computerMove, 50);
    }
  }

  function applyLPlacement(placement) {
    history.push(cloneState(state));
    if (state.turn === 'blue') state.blue = placement.squares.slice();
    else state.red = placement.squares.slice();
    state.moves.push((state.turn === 'blue' ? 'Blue' : 'Red') + ' L to ' + placement.squares.map(function (s) { return String.fromCharCode(65 + (s % 4)) + (Math.floor(s / 4) + 1); }).join(','));
    state.phase = 'neutral';
    legal = [];
    setStatus('Optional neutral move: select a neutral, then an empty square, or skip.', '');
    renderBoard();
    renderMoveList();
  }

  function endTurn() {
    state.turn = state.turn === 'blue' ? 'red' : 'blue';
    beginTurn();
  }

  function moveNeutralTo(dest) {
    if (state.phase !== 'neutral') return;
    if (occupiedAll(state).indexOf(dest) !== -1) return;
    history.push(cloneState(state));
    if (state.selectedNeutral === null) {
      // choose nearest neutral? require selection
      return;
    }
    let i = state.neutrals.indexOf(state.selectedNeutral);
    if (i !== -1) state.neutrals[i] = dest;
    state.moves.push('Neutral to ' + String.fromCharCode(65 + (dest % 4)) + (Math.floor(dest / 4) + 1));
    state.selectedNeutral = null;
    endTurn();
  }

  function computerMove() {
    if (state.over || state.turn !== 'red' || state.phase !== 'moveL') return;
    const placements = legalPlacements(state);
    if (!placements.length) { beginTurn(); return; }
    let best = null;
    let bestScore = Infinity;
    placements.forEach(function (p) {
      const trial = cloneState(state);
      trial.red = p.squares.slice();
      trial.phase = 'neutral';
      // try no neutral move and all neutral moves
      const candidates = [cloneState(trial)];
      trial.neutrals.forEach(function (n, ni) {
        for (let d = 0; d < 16; d++) {
          if (trial.blue.concat(trial.red).concat(trial.neutrals).indexOf(d) !== -1) continue;
          const t2 = cloneState(trial);
          t2.neutrals[ni] = d;
          candidates.push(t2);
        }
      });
      candidates.forEach(function (cand) {
        cand.turn = 'blue';
        const oppLegal = legalPlacements(cand).length;
        if (oppLegal < bestScore) { bestScore = oppLegal; best = { placement: p, state: cand }; }
      });
    });
    if (!best) best = { placement: placements[0], state: null };
    applyLPlacement(best.placement);
    if (best.state && best.state.neutrals) state.neutrals = best.state.neutrals.slice();
    state.moves[state.moves.length - 1] = state.moves[state.moves.length - 1];
    // ensure neutral move recorded
    if (best.state) {
      const changed = best.state.neutrals.some(function (n, i) { return n !== state.neutrals[i]; }) === false ? false : true;
      if (changed) state.moves.push('Computer neutral move');
    }
    endTurn();
  }

  function saveResult() {
    let results = [];
    try { results = JSON.parse(storage.get(RESULTS_KEY) || '[]'); } catch (e) { results = []; }
    results.push({ winner: state.winner, mode: mode, date: new Date().toISOString() });
    storage.set(RESULTS_KEY, JSON.stringify(results));
  }

  function undo() {
    const prev = history.pop();
    if (!prev) return;
    state = prev;
    mode = (document.getElementById('game-mode') && document.getElementById('game-mode').value) || mode;
    legal = state.phase === 'moveL' ? legalPlacements(state) : [];
    selectedPlacement = 0;
    setStatus('Undone.', '');
    renderBoard();
    renderMoveList();
  }

  function bind() {
    let board = document.getElementById('board');
    if (board) {
      board.addEventListener('click', function (e) {
        const cell = e.target.closest('.cell');
        if (!cell) return;
        const i = Number(cell.dataset.index);
        if (state.over) return;
        if (mode === 'computer' && state.turn === 'red') return;
        if (state.phase === 'moveL') {
          const found = legal.findIndex(function (p) { return p.squares.indexOf(i) !== -1; });
          if (found !== -1) {
            selectedPlacement = found;
            applyLPlacement(legal[found]);
          }
        } else if (state.phase === 'neutral') {
          if (state.neutrals.indexOf(i) !== -1) {
            state.selectedNeutral = i;
            renderBoard();
            setStatus('Neutral selected. Click an empty square or skip.', '');
          } else if (state.selectedNeutral !== null) {
            moveNeutralTo(i);
          }
        }
      });
    }
    const newBtn = document.getElementById('new-game');
    if (newBtn) newBtn.addEventListener('click', newGame);
    const restart = document.getElementById('restart-game');
    if (restart) restart.addEventListener('click', newGame);
    const undoBtn = document.getElementById('undo-move');
    if (undoBtn) undoBtn.addEventListener('click', undo);
    const rotate = document.getElementById('rotate-l');
    if (rotate) rotate.addEventListener('click', function () {
      if (!legal.length) return;
      selectedPlacement = (selectedPlacement + 1) % legal.length;
      renderBoard();
    });
    const flip = document.getElementById('flip-l');
    if (flip) flip.addEventListener('click', function () {
      if (!legal.length) return;
      selectedPlacement = (selectedPlacement + legal.length - 1) % legal.length;
      renderBoard();
    });
    const modeSelect = document.getElementById('game-mode');
    if (modeSelect) modeSelect.addEventListener('change', function () { mode = modeSelect.value; });
  }

  function init() {
    const board = document.getElementById('board');
    if (!board) return;
    // add skip neutral button
    const controls = document.querySelector('.controls');
    if (controls && !document.getElementById('skip-neutral')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'skip-neutral';
      btn.setAttribute('data-action', 'skip-neutral');
      btn.textContent = 'Skip neutral move';
      btn.addEventListener('click', function () {
        if (state && state.phase === 'neutral') { state.selectedNeutral = null; endTurn(); }
      });
      controls.appendChild(btn);
    }
    newGame();
    bind();
    renderResults();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
