(function () {
  'use strict';
  var B = window.Barwood;
  var STORAGE_KEY = 'barwood.abande.results';
  var R = 3;
  var cells = [];
  var cellMap = {};
  var state = null;
  var history = [];
  var svg = document.getElementById('board');
  var status = document.getElementById('status');

  function key(q, r) { return q + ',' + r; }
  function neighbors(q, r) {
    var dirs = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
    var out = [];
    for (var i = 0; i < dirs.length; i++) {
      var nq = q + dirs[i][0], nr = r + dirs[i][1];
      if (Math.abs(nq) <= R && Math.abs(nr) <= R && Math.abs(nq + nr) <= R) out.push([nq, nr]);
    }
    return out;
  }

  function initCells() {
    cells = [];
    cellMap = {};
    for (var q = -R; q <= R; q++) {
      for (var r = -R; r <= R; r++) {
        if (Math.abs(q + r) <= R) {
          var c = { q: q, r: r, stack: [] };
          cells.push(c);
          cellMap[key(q, r)] = c;
        }
      }
    }
  }

  function connected() {
    var occupied = cells.filter(function (c) { return c.stack.length > 0; });
    if (occupied.length === 0) return true;
    var seen = {};
    var queue = [occupied[0]];
    seen[key(occupied[0].q, occupied[0].r)] = true;
    var count = 0;
    while (queue.length) {
      var cur = queue.shift();
      count++;
      var ns = neighbors(cur.q, cur.r);
      for (var i = 0; i < ns.length; i++) {
        var n = ns[i];
        var nc = cellMap[key(n[0], n[1])];
        var k = key(n[0], n[1]);
        if (nc && nc.stack.length && !seen[k]) {
          seen[k] = true;
          queue.push(nc);
        }
      }
    }
    return count === occupied.length;
  }

  function controller(c) { return c.stack.length ? c.stack[c.stack.length - 1] : null; }

  function scores() {
    var s = { crimson: 0, teal: 0 };
    cells.forEach(function (c) {
      if (!c.stack.length) return;
      var ctrl = controller(c);
      var enemyAdjacent = neighbors(c.q, c.r).some(function (n) {
        var nc = cellMap[key(n[0], n[1])];
        return nc && nc.stack.length && controller(nc) !== ctrl;
      });
      if (enemyAdjacent) s[ctrl] += c.stack.length;
    });
    return s;
  }

  function legalMoves(player) {
    var moves = [];
    if (state.ply < 3) {
      if (state.hands[player] > 0) {
        cells.forEach(function (c) {
          if (c.stack.length === 0) {
            var occupied = cells.some(function (x) { return x.stack.length > 0; });
            if (!occupied || neighbors(c.q, c.r).some(function (n) {
              var nc = cellMap[key(n[0], n[1])]; return nc && nc.stack.length > 0;
            })) {
              moves.push({ type: 'place', q: c.q, r: c.r });
            }
          }
        });
      }
      return moves;
    }
    if (state.hands[player] > 0) {
      cells.forEach(function (c) {
        if (c.stack.length === 0) {
          var occupied = cells.some(function (x) { return x.stack.length > 0; });
          if (!occupied || neighbors(c.q, c.r).some(function (n) {
            var nc = cellMap[key(n[0], n[1])]; return nc && nc.stack.length > 0;
          })) {
            moves.push({ type: 'place', q: c.q, r: c.r });
          }
        }
      });
    }
    cells.forEach(function (c) {
      if (controller(c) === player) {
        neighbors(c.q, c.r).forEach(function (n) {
          var nc = cellMap[key(n[0], n[1])];
          if (nc && nc.stack.length && controller(nc) !== player) {
            if (c.stack.length + nc.stack.length <= 3) {
              moves.push({ type: 'capture', fromQ: c.q, fromR: c.r, toQ: nc.q, toR: nc.r });
            }
          }
        });
      }
    });
    return moves;
  }

  function applyMove(move, player) {
    history.push(JSON.stringify({
      board: cells.map(function (c) { return c.stack.slice(); }),
      hands: { crimson: state.hands.crimson, teal: state.hands.teal },
      turn: state.turn,
      ply: state.ply,
      consecutivePasses: state.consecutivePasses,
      mode: state.mode,
      over: state.over,
      result: state.result
    }));
    if (move.type === 'place') {
      var c = cellMap[key(move.q, move.r)];
      c.stack.push(player);
      state.hands[player]--;
    } else {
      var from = cellMap[key(move.fromQ, move.fromR)];
      var to = cellMap[key(move.toQ, move.toR)];
      var fromStack = from.stack.splice(0, from.stack.length);
      to.stack = to.stack.concat(fromStack);
      from.stack = [];
    }
    state.ply++;
    state.turn = state.turn === 'crimson' ? 'teal' : 'crimson';
    state.consecutivePasses = 0;
  }

  function restoreSnapshot(snap) {
    initCells();
    snap.board.forEach(function (b, i) {
      cells[i].stack = b.slice();
    });
    state = {
      hands: { crimson: snap.hands.crimson, teal: snap.hands.teal },
      turn: snap.turn,
      ply: snap.ply,
      consecutivePasses: snap.consecutivePasses,
      mode: snap.mode,
      over: snap.over,
      result: snap.result
    };
  }

  function undo() {
    if (!history.length) return;
    var prev = JSON.parse(history.pop());
    restoreSnapshot(prev);
    render();
  }

  function updateTally() {
    var saved = JSON.parse(B.storageGet(STORAGE_KEY) || '[]');
    var tally = { crimson: 0, teal: 0, draw: 0 };
    saved.forEach(function (r) {
      if (r.result === 'crimson') tally.crimson++;
      else if (r.result === 'teal') tally.teal++;
      else tally.draw++;
    });
    var cw = document.getElementById('crimson-wins');
    if (cw) cw.textContent = tally.crimson;
    var tw = document.getElementById('teal-wins');
    if (tw) tw.textContent = tally.teal;
    var d = document.getElementById('draws');
    if (d) d.textContent = tally.draw;
  }

  function endGame() {
    state.over = true;
    var s = scores();
    var result = s.crimson > s.teal ? 'crimson' : (s.teal > s.crimson ? 'teal' : 'draw');
    state.result = result;
    var saved = JSON.parse(B.storageGet(STORAGE_KEY) || '[]');
    saved.push({ date: new Date().toISOString(), result: result, scores: s });
    B.storageSet(STORAGE_KEY, JSON.stringify(saved));
    updateTally();
    B.setStatus('Game over: ' + result + '. Crimson ' + s.crimson + ', Teal ' + s.teal + '.');
    render();
  }

  function pass() {
    if (state.over) return;
    state.consecutivePasses++;
    state.turn = state.turn === 'crimson' ? 'teal' : 'crimson';
    if (state.consecutivePasses >= 2) endGame();
    else render();
  }

  function computerMove() {
    if (state.mode !== 'computer' || state.turn !== 'teal' || state.over) return;
    var moves = legalMoves('teal');
    if (!moves.length) { pass(); return; }
    var best = null;
    var bestScore = -Infinity;
    moves.forEach(function (m) {
      var snap = {
        board: cells.map(function (c) { return c.stack.slice(); }),
        hands: { crimson: state.hands.crimson, teal: state.hands.teal },
        turn: state.turn,
        ply: state.ply,
        consecutivePasses: state.consecutivePasses,
        mode: state.mode,
        over: state.over,
        result: state.result
      };
      applyMove(m, 'teal');
      var s = scores();
      var adv = s.teal - s.crimson;
      if (m.type === 'capture') adv += 0.5;
      if (adv > bestScore) { bestScore = adv; best = m; }
      history.pop();
      restoreSnapshot(snap);
    });
    if (best) {
      applyMove(best, 'teal');
      render();
      B.setStatus('Computer (Teal) moved.');
      if (state.over) return;
      if (!legalMoves('crimson').length) pass();
    }
  }

  function render() {
    if (!svg) return;
    svg.innerHTML = '';
    var size = 420;
    var cx = size / 2;
    var cy = size / 2;
    var hexSize = 28;
    function hexToPixel(q, r) {
      var x = hexSize * (Math.sqrt(3) * q + Math.sqrt(3) / 2 * r);
      var y = hexSize * (3 / 2 * r);
      return [cx + x, cy + y];
    }
    cells.forEach(function (c) {
      var p = hexToPixel(c.q, c.r);
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      var poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      var pts = [];
      for (var i = 0; i < 6; i++) {
        var angle = Math.PI / 3 * i - Math.PI / 6;
        pts.push((p[0] + hexSize * Math.cos(angle)) + ',' + (p[1] + hexSize * Math.sin(angle)));
      }
      poly.setAttribute('points', pts.join(' '));
      poly.setAttribute('fill', c.stack.length ? (controller(c) === 'crimson' ? '#9F1239' : '#115E59') : '#FFFFFF');
      poly.setAttribute('stroke', '#8A5A2B');
      poly.setAttribute('stroke-width', '2');
      poly.setAttribute('tabindex', '0');
      poly.setAttribute('role', 'button');
      poly.setAttribute('aria-label', 'Cell ' + c.q + ',' + c.r + (c.stack.length ? ', ' + controller(c) + ' stack height ' + c.stack.length : ', empty'));
      poly.style.cursor = 'pointer';
      poly.dataset.q = String(c.q);
      poly.dataset.r = String(c.r);
      g.appendChild(poly);
      if (c.stack.length > 1) {
        var t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', p[0]);
        t.setAttribute('y', p[1] + 4);
        t.setAttribute('text-anchor', 'middle');
        t.setAttribute('fill', '#FFFFFF');
        t.setAttribute('font-size', '14');
        t.textContent = String(c.stack.length);
        g.appendChild(t);
      }
      svg.appendChild(g);
    });
    var ch = document.getElementById('crimson-hand'); if (ch) ch.textContent = String(state.hands.crimson);
    var th = document.getElementById('teal-hand'); if (th) th.textContent = String(state.hands.teal);
    var s = scores();
    var cs = document.getElementById('crimson-score'); if (cs) cs.textContent = String(s.crimson);
    var ts = document.getElementById('teal-score'); if (ts) ts.textContent = String(s.teal);
    var ti = document.getElementById('turn-indicator'); if (ti) ti.textContent = state.over ? 'Game over' : (state.turn === 'crimson' ? 'Crimson to move' : 'Teal to move');
    var lt = document.getElementById('legal-targets');
    if (lt) {
      var moves = legalMoves(state.turn);
      lt.textContent = moves.length ? 'Legal targets: ' + moves.length : 'No legal moves; pass.';
    }
  }

  function handleCellClick(q, r) {
    if (state.over) return;
    var c = cellMap[key(q, r)];
    if (!c) return;
    var player = state.turn;
    var moves = legalMoves(player);
    var move = null;
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i];
      if (m.type === 'place' && m.q === c.q && m.r === c.r) { move = m; break; }
      if (m.type === 'capture' && m.toQ === c.q && m.toR === c.r) { move = m; break; }
    }
    if (!move) return;
    if (move.type === 'capture') {
      var fromCell = null;
      var ns = neighbors(c.q, c.r);
      for (var j = 0; j < ns.length; j++) {
        var nc = cellMap[key(ns[j][0], ns[j][1])];
        if (nc && controller(nc) === player && nc.stack.length + c.stack.length <= 3) { fromCell = nc; break; }
      }
      if (!fromCell) return;
      move = { type: 'capture', fromQ: fromCell.q, fromR: fromCell.r, toQ: c.q, toR: c.r };
    }
    applyMove(move, player);
    if (!connected()) {
      undo();
      B.setStatus('Move would disconnect the group.');
      return;
    }
    render();
    B.setStatus(player + ' moved.');
    if (state.over) return;
    if (state.mode === 'computer' && state.turn === 'teal') {
      window.setTimeout(computerMove, 300);
    } else {
      if (!legalMoves(state.turn).length) pass();
    }
  }

  if (svg) {
    svg.addEventListener('click', function (e) {
      var target = e.target && e.target.closest ? e.target.closest('polygon') : null;
      if (!target) return;
      var q = parseInt(target.dataset.q, 10);
      var r = parseInt(target.dataset.r, 10);
      if (Number.isNaN(q) || Number.isNaN(r)) return;
      handleCellClick(q, r);
    });
  }

  var undoBtn = document.getElementById('undo-btn');
  if (undoBtn) undoBtn.addEventListener('click', function () { undo(); B.setStatus('Undone.'); });
  var restartBtn = document.getElementById('restart-btn');
  if (restartBtn) restartBtn.addEventListener('click', function () { newGame(); });
  var passBtn = document.getElementById('pass-btn');
  if (passBtn) passBtn.addEventListener('click', function () { pass(); B.setStatus(state.turn + ' passed.'); if (state.mode === 'computer' && state.turn === 'teal') window.setTimeout(computerMove, 300); });
  var modeSel = document.getElementById('opponent-mode');
  if (modeSel) modeSel.addEventListener('change', function () { if (state) state.mode = modeSel.value; });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var target = e.target;
    if (target && target.tagName && target.tagName.toLowerCase() === 'polygon' && target.dataset && target.dataset.q !== undefined) {
      e.preventDefault();
      target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      return;
    }
    if (document.activeElement && document.activeElement.tagName && document.activeElement.tagName.toLowerCase() === 'polygon' && document.activeElement.dataset && document.activeElement.dataset.q !== undefined) {
      e.preventDefault();
      document.activeElement.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
  });

  function newGame() {
    initCells();
    state = {
      hands: { crimson: 18, teal: 18 },
      turn: 'crimson',
      ply: 0,
      consecutivePasses: 0,
      mode: document.getElementById('opponent-mode') ? document.getElementById('opponent-mode').value : 'local',
      over: false,
      result: null
    };
    history = [];
    render();
    B.setStatus('Crimson to move.');
  }

  initCells();
  newGame();
})();
