(function () {
  'use strict';
  const K = window.CueclothKit;
  const STORAGE_KEY = 'cuecloth.tumbleweed';
  const RADIUS = 2;
  const DIRS = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
  const boardEl = document.getElementById('board');
  const statusEl = document.getElementById('board-status');
  const turnEl = document.getElementById('turn');
  const heightsEl = document.getElementById('heights');
  const scoresEl = document.getElementById('scores');
  const moveListEl = document.getElementById('move-list');
  const resultsEl = document.getElementById('results');
  const modeEl = document.getElementById('mode');

  let state = null;
  let history = [];

  function key(q, r) { return q + ',' + r; }
  function cells() {
    const out = [];
    for (let q = -RADIUS; q <= RADIUS; q++) {
      for (let r = -RADIUS; r <= RADIUS; r++) {
        if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= RADIUS) out.push([q, r]);
      }
    }
    return out;
  }
  const ALL = cells();

  function emptyState() {
    const stacks = {};
    stacks[key(0, 0)] = { color: 'neutral', height: 2 };
    return {
      stacks: stacks,
      turn: 'red',
      mode: modeEl ? modeEl.value : 'two',
      setup: 0,
      passes: 0,
      moves: [],
      over: false,
      winner: null
    };
  }

  function sees(stacks, from, to) {
    const dq = to[0] - from[0];
    const dr = to[1] - from[1];
    let dir = null;
    for (let i = 0; i < DIRS.length; i++) {
      if (dq === DIRS[i][0] * Math.sign(dq || 1) && dr === DIRS[i][1] * Math.sign(dr || 1) && Math.abs(dq) === Math.abs(dr) || (dq === 0 && dr !== 0) || (dr === 0 && dq !== 0) || (dq === -dr)) {
        // handled below
      }
    }
    for (let i = 0; i < DIRS.length; i++) {
      const d = DIRS[i];
      if (dq === 0 && dr === 0) return false;
      if (Math.sign(dq) !== Math.sign(d[0]) && d[0] !== 0) continue;
      if (Math.sign(dr) !== Math.sign(d[1]) && d[1] !== 0) continue;
      if (Math.abs(dq) !== Math.abs(dr) && !(dq === 0 || dr === 0 || dq === -dr)) continue;
      const steps = Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr));
      if (steps < 1) return false;
      if (dq !== d[0] * steps || dr !== d[1] * steps) continue;
      dir = d;
      break;
    }
    if (!dir) return false;
    for (let s = 1; s < Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)); s++) {
      if (stacks[key(from[0] + dir[0] * s, from[1] + dir[1] * s)]) return false;
    }
    return true;
  }

  function friendlyColor(stack) { return stack && (stack.color === 'red' || stack.color === 'ivory') ? stack.color : null; }

  function countSeers(stacks, cell, color) {
    let n = 0;
    for (const c of ALL) {
      const st = stacks[key(c[0], c[1])];
      if (st && st.color === color && sees(stacks, c, cell)) n++;
    }
    return n;
  }

  function legalMoves(st) {
    let moves = [];
    for (const c of ALL) {
      let k = key(c[0], c[1]);
      const existing = st.stacks[k];
      let red = countSeers(st.stacks, c, 'red');
      let ivory = countSeers(st.stacks, c, 'ivory');
      const friendly = st.turn === 'red' ? red : ivory;
      if (friendly < 1) continue;
      if (!existing) moves.push({ cell: c, height: friendly, replace: false });
      else if (friendly > existing.height) moves.push({ cell: c, height: friendly, replace: true });
    }
    return moves;
  }

  function applyMove(st, move) {
    let next = JSON.parse(JSON.stringify(st));
    let k = key(move.cell[0], move.cell[1]);
    next.stacks[k] = { color: next.turn, height: move.height };
    next.moves.push(next.turn + ' ' + move.cell[0] + ',' + move.cell[1] + ' h' + move.height);
    next.turn = next.turn === 'red' ? 'ivory' : 'red';
    next.passes = 0;
    return next;
  }

  function applyPass(st) {
    const next = JSON.parse(JSON.stringify(st));
    next.moves.push(next.turn + ' pass');
    next.turn = next.turn === 'red' ? 'ivory' : 'red';
    next.passes = (st.passes || 0) + 1;
    return next;
  }

  function score(st) {
    let red = 0, ivory = 0;
    for (const c of ALL) {
      let s = st.stacks[key(c[0], c[1])];
      if (s && s.color === 'red') red++;
      else if (s && s.color === 'ivory') ivory++;
      else {
        const r = countSeers(st.stacks, c, 'red');
        let i = countSeers(st.stacks, c, 'ivory');
        if (r > i) red++;
        else if (i > r) ivory++;
      }
    }
    return { red: red, ivory: ivory };
  }

  function endIfNeeded(st) {
    const redMoves = legalMoves(Object.assign({}, st, { turn: 'red' })).length;
    const ivoryMoves = legalMoves(Object.assign({}, st, { turn: 'ivory' })).length;
    if (st.passes >= 2 || (redMoves === 0 && ivoryMoves === 0)) {
      st.over = true;
      let sc = score(st);
      if (sc.red > sc.ivory) st.winner = 'Red';
      else if (sc.ivory > sc.red) st.winner = 'Ivory';
      else st.winner = 'Draw';
      saveResult(st, sc);
    }
    return st;
  }

  function saveResult(st, sc) {
    try {
      const prev = JSON.parse(K.storage.get(STORAGE_KEY) || '[]');
      prev.push({ winner: st.winner, red: sc.red, ivory: sc.ivory, moves: st.moves.length, at: new Date().toISOString() });
      K.storage.set(STORAGE_KEY, JSON.stringify(prev));
    } catch (e) {}
  }

  function render() {
    if (!boardEl || !state) return;
    boardEl.innerHTML = '';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '-120 -120 240 240');
    svg.setAttribute('width', '420');
    svg.setAttribute('height', '420');
    let moves = state.over ? [] : legalMoves(state);
    const moveMap = {};
    moves.forEach(function (m) { moveMap[key(m.cell[0], m.cell[1])] = m.height; });
    for (const c of ALL) {
      const k = key(c[0], c[1]);
      const s = state.stacks[k];
      const x = 30 * (Math.sqrt(3) * c[0] + Math.sqrt(3) / 2 * c[1]);
      const y = 30 * (3 / 2 * c[1]);
      const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 3 * i;
        pts.push((x + 24 * Math.cos(a)) + ',' + (y + 24 * Math.sin(a)));
      }
      poly.setAttribute('points', pts.join(' '));
      poly.setAttribute('class', 'hex-cell' + (moveMap[k] ? ' legal' : '') + (s && s.color === 'red' ? ' red' : '') + (s && s.color === 'ivory' ? ' ivory' : ''));
      poly.setAttribute('data-cell', k);
      poly.setAttribute('tabindex', '0');
      svg.appendChild(poly);
      if (s) {
        let t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', x); t.setAttribute('y', y + 5);
        t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', '14'); t.setAttribute('fill', s.color === 'red' ? '#fff' : '#1F2937');
        t.textContent = s.height;
        svg.appendChild(t);
      } else if (moveMap[k]) {
        let t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', x); t.setAttribute('y', y + 5);
        t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', '12'); t.setAttribute('fill', '#166534');
        t.textContent = moveMap[k];
        svg.appendChild(t);
      }
    }
    boardEl.appendChild(svg);
    turnEl.textContent = state.over ? (state.winner + ' wins') : (state.turn === 'red' ? 'Red' : 'Ivory') + ' to move';
    let sc = score(state);
    scoresEl.textContent = 'Red ' + sc.red + ' - Ivory ' + sc.ivory;
    heightsEl.textContent = 'Heights shown on stacks';
    moveListEl.innerHTML = '';
    state.moves.forEach(function (m) {
      const li = document.createElement('li'); li.textContent = m; moveListEl.appendChild(li);
    });
    if (state.over) {
      resultsEl.textContent = 'Result: ' + state.winner + ' (Red ' + sc.red + ', Ivory ' + sc.ivory + ')';
      resultsEl.className = 'status';
    } else {
      resultsEl.textContent = 'No result yet.'; resultsEl.className = 'empty';
    }
    statusEl.textContent = state.setup < 2 ? 'Setup: place Red, then Ivory.' : (state.over ? 'Game over.' : 'Ready.');
    statusEl.className = 'status';
  }

  function clickCell(k) {
    if (!state || state.over) return;
    if (state.setup < 2) {
      if (state.stacks[k]) return;
      state.stacks[k] = { color: state.setup === 0 ? 'red' : 'ivory', height: 1 };
      state.setup++;
      if (state.setup === 2) state.turn = 'red';
      render();
      return;
    }
    const move = legalMoves(state).filter(function (m) { return key(m.cell[0], m.cell[1]) === k; })[0];
    if (!move) return;
    history.push(JSON.stringify(state));
    state = applyMove(state, move);
    state = endIfNeeded(state);
    render();
    if (state.mode === 'ai' && !state.over && state.turn === 'ivory') setTimeout(aiMove, 250);
  }

  function aiMove() {
    if (!state || state.over) return;
    const moves = legalMoves(state);
    if (!moves.length) { history.push(JSON.stringify(state)); state = applyPass(state); state = endIfNeeded(state); render(); return; }
    let best = moves[0], bestScore = -Infinity;
    moves.forEach(function (m) {
      const trial = applyMove(state, m);
      const sc = score(trial);
      const val = m.height + (state.turn === 'red' ? sc.red : sc.ivory);
      if (val > bestScore) { bestScore = val; best = m; }
    });
    history.push(JSON.stringify(state));
    state = applyMove(state, best);
    state = endIfNeeded(state);
    render();
  }

  function pass() {
    if (!state || state.over || state.setup < 2) return;
    history.push(JSON.stringify(state));
    state = applyPass(state);
    state = endIfNeeded(state);
    render();
    if (state.mode === 'ai' && !state.over && state.turn === 'ivory') setTimeout(aiMove, 250);
  }

  function undo() {
    if (!history.length) return;
    state = JSON.parse(history.pop());
    render();
  }

  function newGame() {
    state = emptyState();
    state.mode = modeEl ? modeEl.value : 'two';
    history = [];
    render();
  }

  if (boardEl) {
    boardEl.addEventListener('click', function (e) {
      let t = e.target && e.target.getAttribute ? e.target.getAttribute('data-cell') : null;
      if (t) clickCell(t);
    });
    boardEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        const t = e.target && e.target.getAttribute ? e.target.getAttribute('data-cell') : null;
        if (t) { e.preventDefault(); clickCell(t); }
      }
    });
  }
  const undoBtn = document.getElementById('undo-btn');
  const passBtn = document.getElementById('pass-btn');
  const newBtn = document.getElementById('new-game-btn');
  if (undoBtn) undoBtn.addEventListener('click', undo);
  if (passBtn) passBtn.addEventListener('click', pass);
  if (newBtn) newBtn.addEventListener('click', newGame);
  if (modeEl) modeEl.addEventListener('change', function () { if (state) { state.mode = modeEl.value; render(); } });

  newGame();
})();
