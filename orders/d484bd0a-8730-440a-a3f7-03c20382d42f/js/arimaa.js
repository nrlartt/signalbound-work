(function () {
  'use strict';
  var Burin = window.Burin || {};
  var PIECES = [
    { type: 'elephant', strength: 6, count: 1 },
    { type: 'camel', strength: 5, count: 1 },
    { type: 'horse', strength: 4, count: 2 },
    { type: 'dog', strength: 3, count: 2 },
    { type: 'cat', strength: 2, count: 2 },
    { type: 'rabbit', strength: 1, count: 8 }
  ];
  var TRAPS = { '2,2': 1, '5,2': 1, '2,5': 1, '5,5': 1 };
  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  var computerToken = 0;

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function key(x, y) { return x + ',' + y; }
  function inBounds(x, y) { return x >= 0 && x < 8 && y >= 0 && y < 8; }
  function piece(side, type) { return { side: side, type: type }; }
  function strength(type) {
    for (var i = 0; i < PIECES.length; i++) if (PIECES[i].type === type) return PIECES[i].strength;
    return 0;
  }
  function counts() {
    var out = {};
    PIECES.forEach(function (p) { out[p.type] = p.count; });
    return out;
  }
  function emptyBoard() {
    var b = [];
    for (var y = 0; y < 8; y++) { b[y] = []; for (var x = 0; x < 8; x++) b[y][x] = null; }
    return b;
  }
  function initialState(mode) {
    return {
      mode: mode || 'two-player',
      phase: 'setup-gold',
      board: emptyBoard(),
      inventories: { gold: counts(), silver: counts() },
      side: 'gold',
      steps: 4,
      turnStart: null,
      history: [],
      positions: {},
      moveList: [],
      result: null,
      selectedTray: null,
      selectedSquare: null,
      legal: []
    };
  }
  function positionKey(state) {
    var rows = [];
    for (var y = 0; y < 8; y++) {
      var row = [];
      for (var x = 0; x < 8; x++) {
        var p = state.board[y][x];
        row.push(p ? p.side[0] + p.type[0] : '.');
      }
      rows.push(row.join(''));
    }
    return rows.join('/') + '|' + state.side;
  }
  function recordPosition(state) {
    var k = positionKey(state);
    state.positions[k] = (state.positions[k] || 0) + 1;
    return state.positions[k];
  }
  function adjacentFriendly(state, x, y, side) {
    for (var i = 0; i < DIRS.length; i++) {
      var nx = x + DIRS[i][0], ny = y + DIRS[i][1];
      if (inBounds(nx, ny) && state.board[ny][nx] && state.board[ny][nx].side === side) return true;
    }
    return false;
  }
  function frozen(state, x, y) {
    var p = state.board[y][x];
    if (!p) return false;
    for (var i = 0; i < DIRS.length; i++) {
      var nx = x + DIRS[i][0], ny = y + DIRS[i][1];
      if (inBounds(nx, ny)) {
        var e = state.board[ny][nx];
        if (e && e.side !== p.side && strength(e.type) > strength(p.type)) {
          if (!adjacentFriendly(state, x, y, p.side)) return true;
        }
      }
    }
    return false;
  }
  function trapRemove(state, x, y) {
    if (!TRAPS[key(x, y)]) return;
    var p = state.board[y][x];
    if (!p) return;
    if (adjacentFriendly(state, x, y, p.side)) return;
    state.board[y][x] = null;
  }
  function rabbitCount(state, side) {
    var n = 0;
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
      var p = state.board[y][x];
      if (p && p.side === side && p.type === 'rabbit') n++;
    }
    return n;
  }
  function legalTurnExists(state) {
    var side = state.side;
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
      var p = state.board[y][x];
      if (p && p.side === side) {
        var acts = legalActions(state, { x: x, y: y });
        if (acts.length) return true;
      }
    }
    return false;
  }
  function legalActions(state, square) {
    var out = [];
    if (!square || state.phase !== 'play') return out;
    var x = square.x, y = square.y;
    if (!inBounds(x, y)) return out;
    var p = state.board[y][x];
    if (!p || p.side !== state.side) return out;
    if (frozen(state, x, y)) return out;
    // steps
    DIRS.forEach(function (d) {
      var nx = x + d[0], ny = y + d[1];
      if (!inBounds(nx, ny)) return;
      if (state.board[ny][nx]) return;
      if (p.type === 'rabbit') {
        var forward = p.side === 'gold' ? 1 : -1;
        if (d[1] === -forward) return; // no backward
      }
      out.push({ type: 'step', from: { x: x, y: y }, to: { x: nx, y: ny } });
    });
    // pushes and pulls
    DIRS.forEach(function (d) {
      var ex = x + d[0], ey = y + d[1]; // enemy adjacent
      if (!inBounds(ex, ey)) return;
      var e = state.board[ey][ex];
      if (!e || e.side === p.side) return;
      if (strength(p.type) <= strength(e.type)) return;
      // push: enemy moves one square in same direction onto empty; stronger follows
      var px = ex + d[0], py = ey + d[1];
      if (inBounds(px, py) && !state.board[py][px]) {
        out.push({ type: 'push', from: { x: x, y: y }, enemy: { x: ex, y: ey }, to: { x: ex, y: ey }, enemyTo: { x: px, y: py } });
      }
      // pull: stronger steps to adjacent empty, enemy follows into vacated
      var sx = x - d[0], sy = y - d[1]; // stronger destination? Actually stronger moves opposite? Let's define enemy at ex,ey; stronger at x,y. Pull: stronger moves to empty square adjacent to itself, then enemy moves into vacated. Enemy follows stronger's original square? Standard: stronger steps away, enemy pulled into square stronger left. So stronger destination can be any empty adjacent square? Usually pull requires stronger move to adjacent empty square, enemy moves into vacated square. The direction from enemy to stronger is d; stronger moves one square in any orthogonal direction? It must be adjacent empty and enemy moves into original stronger square. So stronger destination sx2,sy2 adjacent to x,y empty; enemy destination x,y. We'll allow any adjacent empty stronger destination.
      DIRS.forEach(function (d2) {
        var sx2 = x + d2[0], sy2 = y + d2[1];
        if (!inBounds(sx2, sy2)) return;
        if (state.board[sy2][sx2]) return;
        // enemy must be able to move into x,y (empty after stronger leaves) yes
        out.push({ type: 'pull', from: { x: x, y: y }, enemy: { x: ex, y: ey }, to: { x: sx2, y: sy2 }, enemyTo: { x: x, y: y } });
      });
    });
    return out;
  }
  function applyStep(state, action) {
    var p = state.board[action.from.y][action.from.x];
    state.board[action.from.y][action.from.x] = null;
    state.board[action.to.y][action.to.x] = p;
    trapRemove(state, action.to.x, action.to.y);
    trapRemove(state, action.from.x, action.from.y);
  }
  function applyPush(state, action) {
    var enemy = state.board[action.enemy.y][action.enemy.x];
    var stronger = state.board[action.from.y][action.from.x];
    state.board[action.enemy.y][action.enemy.x] = null;
    state.board[action.enemyTo.y][action.enemyTo.x] = enemy;
    trapRemove(state, action.enemyTo.x, action.enemyTo.y);
    state.board[action.from.y][action.from.x] = null;
    state.board[action.to.y][action.to.x] = stronger; // to is enemy original
    trapRemove(state, action.to.x, action.to.y);
  }
  function applyPull(state, action) {
    var stronger = state.board[action.from.y][action.from.x];
    var enemy = state.board[action.enemy.y][action.enemy.x];
    state.board[action.from.y][action.from.x] = null;
    state.board[action.to.y][action.to.x] = stronger;
    trapRemove(state, action.to.x, action.to.y);
    state.board[action.enemy.y][action.enemy.x] = null;
    state.board[action.enemyTo.y][action.enemyTo.x] = enemy;
    trapRemove(state, action.enemyTo.x, action.enemyTo.y);
  }
  function applyAction(state, action) {
    if (!state || state.phase !== 'play') return state;
    var snap = clone(state);
    var cost = action.type === 'step' ? 1 : 2;
    if (action.type === 'step') applyStep(state, action);
    else if (action.type === 'push') applyPush(state, action);
    else if (action.type === 'pull') applyPull(state, action);
    state.steps -= cost;
    state.history.push({ action: action, snapshot: snap, cost: cost });
    state.selectedSquare = null;
    state.legal = [];
    return state;
  }
  function undo(state) {
    if (!state || !state.history.length) return state;
    var last = state.history.pop();
    var snap = last.snapshot;
    state.board = snap.board;
    state.steps = snap.steps;
    state.side = snap.side;
    state.phase = snap.phase;
    state.turnStart = snap.turnStart;
    state.inventories = snap.inventories;
    state.selectedSquare = null;
    state.legal = [];
    return state;
  }
  function endTurn(state) {
    if (!state || state.phase !== 'play') return { ok: false, message: 'Not in play' };
    if (state.steps === 4) return { ok: false, message: 'Turn must change position' };
    if (JSON.stringify(state.board) === JSON.stringify(state.turnStart.board)) return { ok: false, message: 'Turn must change position' };
    // goals
    var goldGoal = false, silverGoal = false;
    for (var x = 0; x < 8; x++) {
      var gp = state.board[7][x]; if (gp && gp.side === 'gold' && gp.type === 'rabbit') goldGoal = true;
      var sp = state.board[0][x]; if (sp && sp.side === 'silver' && sp.type === 'rabbit') silverGoal = true;
    }
    if (goldGoal) { state.result = 'Gold wins'; state.phase = 'done'; persistResult(state); return { ok: true }; }
    if (silverGoal) { state.result = 'Silver wins'; state.phase = 'done'; persistResult(state); return { ok: true }; }
    if (rabbitCount(state, 'gold') === 0) { state.result = 'Silver wins'; state.phase = 'done'; persistResult(state); return { ok: true }; }
    if (rabbitCount(state, 'silver') === 0) { state.result = 'Gold wins'; state.phase = 'done'; persistResult(state); return { ok: true }; }
    // switch
    var nextSide = state.side === 'gold' ? 'silver' : 'gold';
    var testState = clone(state);
    testState.side = nextSide;
    testState.steps = 4;
    testState.turnStart = { board: clone(state.board) };
    var newCount = (state.positions[positionKey(testState)] || 0) + 1;
    if (newCount > 3) return { ok: false, message: 'Position repeated three times' };
    state.side = nextSide;
    state.steps = 4;
    state.turnStart = { board: clone(state.board) };
    state.history = [];
    state.positions[positionKey(state)] = newCount;
    state.moveList.push(state.side === 'gold' ? 'Silver ended turn' : 'Gold ended turn');
    if (!legalTurnExists(state)) {
      state.result = (state.side === 'gold' ? 'Silver wins' : 'Gold wins');
      state.phase = 'done';
      persistResult(state);
    }
    if (state.mode === 'computer' && state.side === 'silver' && state.phase === 'play') {
      computerToken++;
      var token = computerToken;
      setTimeout(function () { if (token !== computerToken) return; computerTurn(state); render(state); }, 250);
    }
    return { ok: true };
  }
  function persistResult(state) {
    var list = Burin.store.get('burin.results', []);
    list.unshift({ mode: state.mode, result: state.result, time: Date.now() });
    Burin.store.set('burin.results', list.slice(0, 20));
  }
  function suggestedSetup(state, side) {
    side = side || 'gold';
    var home = side === 'gold' ? 0 : 7;
    var next = side === 'gold' ? 1 : 6;
    var order = ['cat', 'dog', 'horse', 'camel', 'elephant', 'horse', 'dog', 'cat'];
    for (var x = 0; x < 8; x++) state.board[home][x] = piece(side, order[x]);
    for (var x2 = 0; x2 < 8; x2++) state.board[next][x2] = piece(side, 'rabbit');
    state.inventories[side] = counts();
    Object.keys(state.inventories[side]).forEach(function (k) { state.inventories[side][k] = 0; });
  }
  function createGame(mode) {
    var s = initialState(mode);
    return s;
  }
  function restart(mode) {
    computerToken++;
    var s = initialState(mode);
    return s;
  }
  function computerSetup(state) {
    suggestedSetup(state, 'silver');
    state.phase = 'play';
    state.side = 'gold';
    state.steps = 4;
    state.turnStart = { board: clone(state.board) };
    state.positions = {};
    recordPosition(state);
  }
  function computerTurn(state) {
    if (state.phase !== 'play' || state.side !== 'silver') return;
    var token = computerToken;
    function stepOnce() {
      if (token !== computerToken || state.phase !== 'play' || state.side !== 'silver') return;
      if (state.steps <= 0) { endTurn(state); render(state); return; }
      var candidates = [];
      for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
        var p = state.board[y][x];
        if (p && p.side === 'silver') {
          var acts = legalActions(state, { x: x, y: y });
          acts.forEach(function (a) { candidates.push(a); });
        }
      }
      if (!candidates.length) { endTurn(state); render(state); return; }
      // prefer rabbit progress, avoid traps
      candidates.sort(function (a, b) {
        function score(act) {
          var to = act.type === 'step' ? act.to : (act.type === 'push' ? act.enemyTo : act.enemyTo);
          var p = state.board[act.from.y][act.from.x];
          var s = 0;
          if (p && p.type === 'rabbit') s += 5;
          if (to.y < 4) s += 2;
          if (TRAPS[to.x + ',' + to.y]) s -= 4;
          return s;
        }
        return score(b) - score(a);
      });
      applyAction(state, candidates[0]);
      render(state);
      setTimeout(stepOnce, 200);
    }
    stepOnce();
  }

  // UI
  var state = null;
  function $(id) { return document.getElementById(id); }
  function render(s) {
    state = s;
    var svg = $('arimaa-board');
    if (!svg) return;
    svg.innerHTML = '';
    // squares
    for (var y = 7; y >= 0; y--) {
      for (var x = 0; x < 8; x++) {
        var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', x * 80);
        rect.setAttribute('y', (7 - y) * 80);
        rect.setAttribute('width', 80);
        rect.setAttribute('height', 80);
        var cls = 'square';
        if ((x + y) % 2) cls += ' dark';
        if (TRAPS[x + ',' + y]) cls += ' trap';
        if (s.side === 'gold' && y === 7) cls += ' goal';
        if (s.side === 'silver' && y === 0) cls += ' goal';
        rect.setAttribute('class', cls);
        rect.setAttribute('data-x', x);
        rect.setAttribute('data-y', y);
        rect.setAttribute('tabindex', '0');
        rect.setAttribute('role', 'button');
        rect.setAttribute('aria-label', String.fromCharCode(97 + x) + (y + 1));
        // highlight legal
        if (s.selectedSquare && s.legal.some(function (a) { return a.to.x === x && a.to.y === y; })) rect.setAttribute('class', cls + ' legal');
        if (s.selectedSquare && s.selectedSquare.x === x && s.selectedSquare.y === y) rect.setAttribute('class', cls + ' selected');
        svg.appendChild(rect);
        var p = s.board[y][x];
        if (p) {
          var circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          circle.setAttribute('cx', x * 80 + 40);
          circle.setAttribute('cy', (7 - y) * 80 + 40);
          circle.setAttribute('r', 26);
          circle.setAttribute('class', 'piece ' + p.side + ' ' + p.type);
          circle.setAttribute('data-x', x);
          circle.setAttribute('data-y', y);
          var text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          text.setAttribute('x', x * 80 + 40);
          text.setAttribute('y', (7 - y) * 80 + 46);
          text.setAttribute('text-anchor', 'middle');
          text.setAttribute('font-size', '12');
          text.textContent = p.type.slice(0, 2).toUpperCase();
          svg.appendChild(circle);
          svg.appendChild(text);
        }
      }
    }
    // tray
    var tray = $('piece-tray');
    if (tray) {
      tray.innerHTML = '';
      if (s.phase.indexOf('setup') === 0) {
        var side = s.phase === 'setup-gold' ? 'gold' : 'silver';
        Object.keys(s.inventories[side]).forEach(function (type) {
          var count = s.inventories[side][type];
          for (var i = 0; i < count; i++) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'piece ' + side + ' ' + type;
            btn.textContent = type.slice(0, 2).toUpperCase();
            btn.setAttribute('data-tray-type', type);
            btn.addEventListener('click', function () { s.selectedTray = this.getAttribute('data-tray-type'); render(s); });
            tray.appendChild(btn);
          }
        });
      }
    }
    var status = $('game-status');
    if (status) {
      if (s.result) Burin.ui.status(status, s.result, 'success');
      else if (s.phase === 'setup-gold') Burin.ui.status(status, 'Gold setup: place all 16 pieces on ranks 1-2.', 'info');
      else if (s.phase === 'setup-silver') Burin.ui.status(status, 'Silver setup: place all 16 pieces on ranks 7-8.', 'info');
      else Burin.ui.status(status, (s.side === 'gold' ? 'Gold' : 'Silver') + ' to move.', 'info');
    }
    var steps = $('steps-left');
    if (steps) Burin.ui.status(steps, 'Steps remaining: ' + s.steps, 'info');
    var moveList = $('move-list');
    if (moveList) {
      moveList.innerHTML = '';
      s.moveList.forEach(function (m) {
        var li = document.createElement('li'); li.className = 'move-item'; li.textContent = m; moveList.appendChild(li);
      });
    }
    var saved = $('saved-results');
    if (saved) {
      var results = Burin.store.get('burin.results', []);
      if (!results.length) Burin.ui.status(saved, 'No saved results yet.', 'info');
      else {
        saved.innerHTML = '';
        results.forEach(function (r) {
          var div = document.createElement('div'); div.className = 'activity-item'; div.textContent = r.result + ' (' + r.mode + ')'; saved.appendChild(div);
        });
      }
    }
  }

  function handleSquare(s, x, y) {
    if (s.phase === 'setup-gold' || s.phase === 'setup-silver') {
      var side = s.phase === 'setup-gold' ? 'gold' : 'silver';
      var homeRanks = side === 'gold' ? [0, 1] : [6, 7];
      if (homeRanks.indexOf(y) === -1) return;
      if (s.board[y][x]) {
        // remove back to inventory
        var t = s.board[y][x].type;
        s.board[y][x] = null;
        s.inventories[side][t]++;
        render(s); return;
      }
      if (!s.selectedTray) return;
      if (s.inventories[side][s.selectedTray] <= 0) return;
      s.board[y][x] = piece(side, s.selectedTray);
      s.inventories[side][s.selectedTray]--;
      // check setup complete
      var remaining = Object.keys(s.inventories[side]).reduce(function (a, k) { return a + s.inventories[side][k]; }, 0);
      if (remaining === 0) {
        if (side === 'gold') { s.phase = 'setup-silver'; s.side = 'silver'; }
        else {
          if (s.mode === 'computer') computerSetup(s); else { s.phase = 'play'; s.side = 'gold'; s.steps = 4; s.turnStart = { board: clone(s.board) }; s.positions = {}; recordPosition(s); }
        }
      }
      render(s);
      return;
    }
    if (s.phase !== 'play') return;
    var p = s.board[y][x];
    if (s.selectedSquare) {
      var action = s.legal.find(function (a) { return a.to.x === x && a.to.y === y; });
      if (action) { applyAction(s, action); render(s); return; }
    }
    if (p && p.side === s.side) {
      s.selectedSquare = { x: x, y: y };
      s.legal = legalActions(s, { x: x, y: y });
      render(s);
    } else {
      s.selectedSquare = null; s.legal = []; render(s);
    }
  }

  function init() {
    var modeSelect = $('game-mode');
    state = createGame(modeSelect ? modeSelect.value : 'two-player');
    if (modeSelect) modeSelect.addEventListener('change', function () { state = createGame(modeSelect.value); render(state); });
    var suggested = $('suggested-setup');
    if (suggested) suggested.addEventListener('click', function () {
      state = createGame(state.mode);
      suggestedSetup(state, 'gold');
      if (state.mode === 'computer') { suggestedSetup(state, 'silver'); state.phase = 'play'; state.side = 'gold'; state.steps = 4; state.turnStart = { board: clone(state.board) }; state.positions = {}; recordPosition(state); }
      else state.phase = 'setup-silver';
      render(state);
    });
    var undoBtn = $('undo-step');
    if (undoBtn) undoBtn.addEventListener('click', function () { undo(state); render(state); });
    var endBtn = $('end-turn');
    if (endBtn) endBtn.addEventListener('click', function () { endTurn(state); render(state); });
    var restartBtn = $('restart');
    if (restartBtn) restartBtn.addEventListener('click', function () { state = restart(state.mode); render(state); });
    var svg = $('arimaa-board');
    if (svg) {
      svg.addEventListener('click', function (e) {
        var t = e.target;
        var x = t.getAttribute('data-x'); var y = t.getAttribute('data-y');
        if (x === null || y === null) return;
        handleSquare(state, parseInt(x, 10), parseInt(y, 10));
      });
      svg.addEventListener('keydown', function (e) {
        // basic: Enter/Space activates focused square
        if (e.key === 'Enter' || e.key === ' ') {
          var t = document.activeElement;
          var x = t.getAttribute('data-x'); var y = t.getAttribute('data-y');
          if (x !== null && y !== null) { e.preventDefault(); handleSquare(state, parseInt(x, 10), parseInt(y, 10)); }
        }
      });
    }
    render(state);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  Burin.arimaa = {
    createGame: createGame,
    legalActions: function (state, square) { return legalActions(state, square); },
    applyAction: applyAction,
    undo: undo,
    endTurn: endTurn,
    suggestedSetup: suggestedSetup,
    computerTurn: computerTurn,
    restart: restart,
    render: render
  };
  window.Burin = Burin;
})();
