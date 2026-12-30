(function () {
  'use strict';
  var B = window.Brimwell = window.Brimwell || {};
  var STORAGE_KEY = 'brimwell-shobu-scores';
  var state = {
    boards: [],
    turn: 'black',
    phase: 'passive',
    passive: null,
    history: [],
    mode: 'two-player',
    selected: null,
    winner: null,
    computerTimer: null
  };

  function emptyBoard() { return Array.from({ length: 4 }, function () { return Array(4).fill(null); }); }

  function initBoards() {
    var b = [];
    for (var i = 0; i < 4; i++) b.push(emptyBoard());
    // top pair white home: boards 0 (dark),1 (light); bottom pair black home: 2 (dark),3 (light)
    for (var c = 0; c < 4; c++) { b[0][0][c] = 'white'; b[1][0][c] = 'white'; b[2][3][c] = 'black'; b[3][3][c] = 'black'; }
    state.boards = b;
    state.turn = 'black';
    state.phase = 'passive';
    state.passive = null;
    state.history = [];
    state.winner = null;
    state.selected = null;
  }

  function isHome(boardIndex, color) {
    if (color === 'white') return boardIndex === 0 || boardIndex === 1;
    return boardIndex === 2 || boardIndex === 3;
  }

  function woodColor(boardIndex) { return boardIndex % 2 === 0 ? 'dark' : 'light'; }

  function dirs() { return [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]; }

  function inBounds(r,c) { return r>=0 && r<4 && c>=0 && c<4; }

  function passiveMoves(boardIndex) {
    var color = state.turn;
    if (!isHome(boardIndex, color)) return [];
    var moves = [];
    var b = state.boards[boardIndex];
    for (var r = 0; r < 4; r++) {
      for (var c = 0; c < 4; c++) {
        if (b[r][c] !== color) continue;
        dirs().forEach(function (d) {
          for (var dist = 1; dist <= 2; dist++) {
            var nr = r + d[0]*dist, nc = c + d[1]*dist;
            if (!inBounds(nr,nc)) break;
            if (b[nr][nc] !== null) break;
            // check intermediate empty for dist 2
            if (dist === 2) {
              var mr = r + d[0], mc = c + d[1];
              if (b[mr][mc] !== null) break;
            }
            // aggressive must exist on opposite wood different board
            var aggBoards = [];
            for (var bi = 0; bi < 4; bi++) {
              if (bi === boardIndex) continue;
              if (woodColor(bi) === woodColor(boardIndex)) continue;
              aggBoards.push(bi);
            }
            var hasAgg = aggBoards.some(function (abi) {
              return aggressivePossible(abi, nr, nc, d, dist, color);
            });
            if (hasAgg) moves.push({ board: boardIndex, from: [r,c], to: [nr,nc], dir: d, dist: dist });
          }
        });
      }
    }
    return moves;
  }

  function aggressivePossible(boardIndex, r, c, d, dist, color) {
    var b = state.boards[boardIndex];
    var nr = r + d[0]*dist, nc = c + d[1]*dist;
    if (!inBounds(nr,nc)) {
      // moving stone cannot leave board
      return false;
    }
    var target = b[nr][nc];
    if (target === null) return true;
    if (target === color) return false;
    // push opposing stone
    var pr = nr + d[0], pc = nc + d[1];
    if (inBounds(pr,pc) && b[pr][pc] !== null) return false;
    return true;
  }

  function aggressiveMoves(boardIndex, fromR, fromC, d, dist, color) {
    var b = state.boards[boardIndex];
    var nr = fromR + d[0]*dist, nc = fromC + d[1]*dist;
    if (!inBounds(nr,nc)) return [];
    var target = b[nr][nc];
    if (target === color) return [];
    if (target !== null) {
      var pr = nr + d[0], pc = nc + d[1];
      if (inBounds(pr,pc) && b[pr][pc] !== null) return [];
    }
    return [{ board: boardIndex, from: [fromR,fromC], to: [nr,nc], dir: d, dist: dist, push: target !== null }];
  }

  function applyMove(move, aggressive) {
    var b = state.boards[move.board];
    var fr = move.from[0], fc = move.from[1];
    var tr = move.to[0], tc = move.to[1];
    var stone = b[fr][fc];
    b[fr][fc] = null;
    if (aggressive && b[tr][tc] !== null && b[tr][tc] !== state.turn) {
      var pr = tr + move.dir[0], pc = tc + move.dir[1];
      if (inBounds(pr,pc)) b[pr][pc] = b[tr][tc]; else { /* removed */ }
    }
    b[tr][tc] = stone;
  }

  function checkWin() {
    for (var bi = 0; bi < 4; bi++) {
      var counts = { white: 0, black: 0 };
      for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
        if (state.boards[bi][r][c] === 'white') counts.white++;
        if (state.boards[bi][r][c] === 'black') counts.black++;
      }
      if (counts.white === 0) return 'black';
      if (counts.black === 0) return 'white';
    }
    return null;
  }

  function hasAnyTurn(color) {
    var prev = state.turn;
    state.turn = color;
    var found = false;
    for (var bi = 0; bi < 4; bi++) {
      if (!isHome(bi, color)) continue;
      var pm = passiveMoves(bi);
      if (pm.length) { found = true; break; }
    }
    state.turn = prev;
    return found;
  }

  function render() {
    var container = document.getElementById('shobu-board');
    if (!container) return;
    container.innerHTML = '';
    for (var bi = 0; bi < 4; bi++) {
      var wrap = document.createElement('div');
      wrap.className = 'board ' + woodColor(bi);
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 200 200');
      var cell = 50;
      for (var r = 0; r < 4; r++) {
        for (var c = 0; c < 4; c++) {
          var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          rect.setAttribute('x', c*cell); rect.setAttribute('y', r*cell);
          rect.setAttribute('width', cell); rect.setAttribute('height', cell);
          rect.setAttribute('fill', 'none'); rect.setAttribute('stroke', '#4A1942'); rect.setAttribute('stroke-width', '1');
          rect.setAttribute('data-board', bi); rect.setAttribute('data-r', r); rect.setAttribute('data-c', c);
          svg.appendChild(rect);
          var stone = state.boards[bi][r][c];
          if (stone) {
            var circ = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circ.setAttribute('cx', c*cell+25); circ.setAttribute('cy', r*cell+25); circ.setAttribute('r', 18);
            circ.setAttribute('fill', stone === 'white' ? '#FCE7F3' : '#271D26');
            circ.setAttribute('stroke', stone === 'white' ? '#4A1942' : '#FCE7F3');
            circ.setAttribute('stroke-width', '2');
            circ.setAttribute('data-board', bi); circ.setAttribute('data-r', r); circ.setAttribute('data-c', c);
            svg.appendChild(circ);
          }
        }
      }
      wrap.appendChild(svg);
      container.appendChild(wrap);
    }
    var status = document.getElementById('shobu-status');
    if (status) {
      if (state.winner) status.textContent = state.winner + ' wins!';
      else status.textContent = state.turn + ' to move (' + state.phase + ')';
    }
  }

  function clickCell(boardIndex, r, c) {
    if (state.winner) return;
    if (state.phase === 'passive') {
      // find passive move from selected? We'll select stone then destination
      if (state.selected && state.selected.board === boardIndex) {
        var moves = passiveMoves(boardIndex).filter(function (m) {
          return m.from[0] === state.selected.r && m.from[1] === state.selected.c && m.to[0] === r && m.to[1] === c;
        });
        if (moves.length) {
          state.passive = moves[0];
          state.phase = 'aggressive';
          state.selected = null;
          render();
          return;
        }
      }
      if (state.boards[boardIndex][r][c] === state.turn && isHome(boardIndex, state.turn)) {
        state.selected = { board: boardIndex, r: r, c: c };
        render();
      }
    } else if (state.phase === 'aggressive') {
      var pm = state.passive;
      var aggBoards = [];
      for (var bi = 0; bi < 4; bi++) {
        if (bi === pm.board) continue;
        if (woodColor(bi) === woodColor(pm.board)) continue;
        aggBoards.push(bi);
      }
      // find aggressive move on clicked board
      var am = null;
      for (var i = 0; i < aggBoards.length; i++) {
        var abi = aggBoards[i];
        if (abi !== boardIndex) continue;
        var cands = aggressiveMoves(abi, pm.to[0], pm.to[1], pm.dir, pm.dist, state.turn);
        cands.forEach(function (m) {
          if (m.to[0] === r && m.to[1] === c) am = m;
        });
      }
      if (am) {
        // apply full turn
        state.history.push({ boards: JSON.parse(JSON.stringify(state.boards)), turn: state.turn });
        applyMove(pm, false);
        applyMove(am, true);
        var w = checkWin();
        if (w) { state.winner = w; }
        else {
          var next = state.turn === 'white' ? 'black' : 'white';
          if (!hasAnyTurn(next)) { state.winner = state.turn; }
          else state.turn = next;
        }
        state.phase = 'passive';
        state.passive = null;
        render();
        if (state.mode === 'computer' && state.turn === 'white' && !state.winner) {
          scheduleComputer();
        }
      }
    }
  }

  function cancelPassive() {
    state.phase = 'passive';
    state.passive = null;
    state.selected = null;
    render();
  }

  function undoTurn() {
    if (!state.history.length) return;
    var last = state.history.pop();
    state.boards = last.boards;
    state.turn = last.turn;
    state.phase = 'passive';
    state.passive = null;
    state.winner = null;
    render();
  }

  function restart() {
    initBoards();
    render();
  }

  function computerMove() {
    // prefer winning pushes, protect weakest boards
    var color = 'white';
    var best = null;
    for (var bi = 0; bi < 4; bi++) {
      if (!isHome(bi, color)) continue;
      var pms = passiveMoves(bi);
      pms.forEach(function (pm) {
        var aggBoards = [];
        for (var x = 0; x < 4; x++) {
          if (x === pm.board) continue;
          if (woodColor(x) === woodColor(pm.board)) continue;
          aggBoards.push(x);
        }
        aggBoards.forEach(function (abi) {
          var ams = aggressiveMoves(abi, pm.to[0], pm.to[1], pm.dir, pm.dist, color);
          ams.forEach(function (am) {
            // score: winning push high
            var score = 0;
            if (am.push) {
              // check if removes last stone on a board
              var b = state.boards[abi];
              var cnt = 0;
              for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) if (b[r][c] === 'black') cnt++;
              if (cnt === 1) score += 1000;
            }
            // protect weakest: fewer own stones on home boards -> prefer moves that don't reduce? simple
            if (!best || score > best.score) best = { pm: pm, am: am, score: score };
          });
        });
      });
    }
    if (best) {
      state.history.push({ boards: JSON.parse(JSON.stringify(state.boards)), turn: state.turn });
      applyMove(best.pm, false);
      applyMove(best.am, true);
      var w = checkWin();
      if (w) state.winner = w;
      else {
        var next = 'black';
        if (!hasAnyTurn(next)) state.winner = 'white';
        else state.turn = next;
      }
      state.phase = 'passive';
      state.passive = null;
      render();
    }
  }

  function scheduleComputer() {
    if (state.computerTimer) clearTimeout(state.computerTimer);
    state.computerTimer = setTimeout(computerMove, 1200);
  }

  function loadScores() {
    var raw = B.storage.get(STORAGE_KEY);
    var el = document.getElementById('shobu-scores');
    if (!el) return;
    if (!raw) { el.textContent = 'No saved scores yet.'; el.className = 'empty'; return; }
    try {
      var data = JSON.parse(raw);
      el.textContent = 'Wins - White: ' + (data.white||0) + ', Black: ' + (data.black||0);
      el.className = '';
    } catch (e) { el.textContent = 'No saved scores yet.'; }
  }

  function saveScore(winner) {
    var raw = B.storage.get(STORAGE_KEY);
    var data = { white: 0, black: 0 };
    try { if (raw) data = JSON.parse(raw); } catch (e) {}
    if (winner === 'white') data.white = (data.white||0)+1;
    else data.black = (data.black||0)+1;
    B.storage.set(STORAGE_KEY, JSON.stringify(data));
    loadScores();
  }

  // wrap winner detection to save score
  var origCheck = checkWin;

  function bind() {
    var container = document.getElementById('shobu-board');
    if (container) {
      container.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.getAttribute) return;
        var board = t.getAttribute('data-board');
        var r = t.getAttribute('data-r');
        var c = t.getAttribute('data-c');
        if (board === null || r === null || c === null) return;
        clickCell(parseInt(board,10), parseInt(r,10), parseInt(c,10));
      });
    }
    var cancelBtn = document.getElementById('shobu-cancel');
    if (cancelBtn) cancelBtn.addEventListener('click', cancelPassive);
    var undoBtn = document.getElementById('shobu-undo');
    if (undoBtn) undoBtn.addEventListener('click', undoTurn);
    var restartBtn = document.getElementById('shobu-restart');
    if (restartBtn) restartBtn.addEventListener('click', restart);
    var modeSel = document.getElementById('game-mode');
    if (modeSel) modeSel.addEventListener('change', function () { state.mode = modeSel.value; });
  }

  function init() {
    initBoards();
    bind();
    render();
    loadScores();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  B.shobu = { init: init, restart: restart, state: state };
})();
