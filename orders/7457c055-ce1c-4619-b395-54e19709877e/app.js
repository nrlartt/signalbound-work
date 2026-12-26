(function () {
  'use strict';

  var data = (window.FoldData && window.FoldData.models && window.FoldData.papers) ? window.FoldData : { models: [], papers: [] };
  var models = data.models || [];
  var papers = data.papers || [];

  function byId(id) { return document.getElementById(id); }
  function text(id, value) { var el = byId(id); if (el) el.textContent = value; }
  function read(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }
  function status(id, message) { var el = byId(id); if (el) el.textContent = message || ''; }

  function initOverview() {
    text('model-count', String(models.length));
    text('complex-count', String(models.filter(function (m) { return m.difficulty === 'Complex'; }).length));
    text('paper-count', String(papers.length));
  }

  function initEditor() {
    var svg = byId('crease-sheet');
    if (!svg) return;
    var size = 8;
    var cell = 40;
    var creases = [];
    var mode = 'mountain';
    var first = null;
    var patterns = read('foldline.patterns', []);

    function point(x, y) { return { x: x, y: y }; }
    function same(a, b) { return a && b && a.x === b.x && a.y === b.y; }
    function drawGrid() {
      svg.innerHTML = '';
      for (var i = 0; i <= size; i++) {
        var h = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        h.setAttribute('x1', 0); h.setAttribute('y1', i * cell); h.setAttribute('x2', size * cell); h.setAttribute('y2', i * cell); h.setAttribute('class', 'sheet-grid');
        svg.appendChild(h);
        var v = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        v.setAttribute('x1', i * cell); v.setAttribute('y1', 0); v.setAttribute('x2', i * cell); v.setAttribute('y2', size * cell); v.setAttribute('class', 'sheet-grid');
        svg.appendChild(v);
      }
      for (var y = 0; y <= size; y++) {
        for (var x = 0; x <= size; x++) {
          var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          c.setAttribute('cx', x * cell); c.setAttribute('cy', y * cell); c.setAttribute('r', 4); c.setAttribute('fill', '#1F2937');
          c.dataset.x = x; c.dataset.y = y;
          c.addEventListener('click', function (e) {
            var p = point(Number(e.target.dataset.x), Number(e.target.dataset.y));
            if (!first) { first = p; return; }
            if (same(first, p)) { first = null; return; }
            creases.push({ a: first, b: p, type: mode });
            first = null;
            render();
          });
          svg.appendChild(c);
        }
      }
      creases.forEach(function (cr, index) {
        var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', cr.a.x * cell); line.setAttribute('y1', cr.a.y * cell);
        line.setAttribute('x2', cr.b.x * cell); line.setAttribute('y2', cr.b.y * cell);
        line.setAttribute('class', cr.type === 'mountain' ? 'mountain' : 'valley');
        line.style.cursor = 'pointer';
        line.addEventListener('click', function (e) {
          e.stopPropagation();
          creases.splice(index, 1);
          render();
        });
        svg.appendChild(line);
      });
    }

    function counts() {
      var m = creases.filter(function (c) { return c.type === 'mountain'; }).length;
      var v = creases.filter(function (c) { return c.type === 'valley'; }).length;
      text('mountain-count', String(m));
      text('valley-count', String(v));
    }

    function render() { drawGrid(); counts(); }

    var modeSelect = byId('crease-mode');
    if (modeSelect) modeSelect.addEventListener('change', function () { mode = modeSelect.value; });

    var clearBtn = byId('clear-sheet');
    if (clearBtn) clearBtn.addEventListener('click', function () { creases = []; first = null; render(); });

    var saveBtn = byId('save-pattern');
    if (saveBtn) saveBtn.addEventListener('click', function () {
      var nameInput = byId('pattern-name');
      var name = nameInput ? nameInput.value.trim() : '';
      if (name.length < 2 || name.length > 40) { status('editor-status', 'Enter a pattern name.'); return; }
      patterns.push({ name: name, creases: creases.slice() });
      write('foldline.patterns', patterns);
      renderPatterns();
      status('editor-status', 'Pattern saved.');
    });

    function renderPatterns() {
      var list = byId('saved-patterns');
      if (!list) return;
      list.innerHTML = '';
      patterns.forEach(function (p, i) {
        var row = document.createElement('div');
        var open = document.createElement('button'); open.textContent = 'Open'; open.className = 'secondary';
        open.addEventListener('click', function () { creases = p.creases.slice(); render(); });
        var del = document.createElement('button'); del.textContent = 'Delete'; del.className = 'danger';
        del.addEventListener('click', function () { patterns.splice(i, 1); write('foldline.patterns', patterns); renderPatterns(); });
        row.textContent = p.name + ' '; row.appendChild(open); row.appendChild(del);
        list.appendChild(row);
      });
    }

    render();
    renderPatterns();
  }

  function initChecker() {
    var form = byId('checker-form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var m = Number(byId('mountain-input').value);
      var v = Number(byId('valley-input').value);
      var angles = (byId('angles-input').value || '').split(',').map(function (x) { return Number(x.trim()); }).filter(function (x) { return !isNaN(x); });
      var maekawa = Math.abs(m - v) === 2;
      var kawasaki = false;
      if (angles.length >= 4 && angles.length % 2 === 0) {
        var a = 0, b = 0;
        for (var i = 0; i < angles.length; i += 2) a += angles[i];
        for (var j = 1; j < angles.length; j += 2) b += angles[j];
        kawasaki = Math.abs(a - 180) <= 1 && Math.abs(b - 180) <= 1;
      }
      text('maekawa-result', maekawa ? 'Maekawa passes: mountain and valley counts differ by exactly two.' : 'Maekawa fails: counts must differ by exactly two.');
      text('kawasaki-result', kawasaki ? 'Kawasaki passes: alternate angles sum to 180 degrees.' : 'Kawasaki fails: alternate angles must sum to 180 degrees.');
      var checks = read('foldline.checks', []);
      checks.push({ mountain: m, valley: v, angles: angles, maekawa: maekawa, kawasaki: kawasaki, at: Date.now() });
      write('foldline.checks', checks);
    });
  }

  function initCatalogue() {
    var grid = byId('model-grid');
    if (!grid) return;
    var filter = byId('paper-filter');
    var search = byId('model-search');
    if (filter) {
      papers.forEach(function (p) {
        var opt = document.createElement('option'); opt.value = p.id; opt.textContent = p.name; filter.appendChild(opt);
      });
    }
    function renderModels() {
      grid.innerHTML = '';
      var q = search ? search.value.trim().toLowerCase() : '';
      var pid = filter ? filter.value : '';
      models.filter(function (m) {
        return (!pid || m.paperId === pid) && (!q || m.name.toLowerCase().indexOf(q) >= 0);
      }).forEach(function (m) {
        var card = document.createElement('article'); card.className = 'card';
        var chip = document.createElement('span'); chip.className = 'chip chip-' + m.difficulty.toLowerCase(); chip.textContent = m.difficulty;
        card.innerHTML = '<h3></h3><p></p>';
        card.querySelector('h3').textContent = m.name;
        card.querySelector('p').textContent = m.designer + ' · ' + m.creaseCount + ' creases';
        card.appendChild(chip);
        grid.appendChild(card);
      });
      if (!grid.children.length) { var empty = document.createElement('p'); empty.className = 'empty'; empty.textContent = 'No models match.'; grid.appendChild(empty); }
    }
    if (filter) filter.addEventListener('change', renderModels);
    if (search) search.addEventListener('input', renderModels);
    renderModels();

    var foldForm = byId('fold-form');
    if (foldForm) {
      foldForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = byId('folder-name').value.trim();
        var minutes = Number(byId('fold-minutes').value);
        var neatness = Number(byId('fold-neatness').value);
        if (name.length < 2 || name.length > 40) { status('catalogue-status', 'Enter a folder name (2 to 40 characters).'); return; }
        if (!minutes || minutes < 1) { status('catalogue-status', 'Enter minutes taken.'); return; }
        if (neatness < 1 || neatness > 5) { status('catalogue-status', 'Neatness must be 1 to 5.'); return; }
        var folds = read('foldline.folds', []);
        folds.push({ folder: name, minutes: minutes, neatness: neatness, at: Date.now() });
        write('foldline.folds', folds);
        renderFolds();
        status('catalogue-status', 'Fold logged.');
      });
    }

    function renderFolds() {
      var list = byId('fold-list');
      var chart = byId('fold-chart');
      var folds = read('foldline.folds', []);
      if (list) {
        list.innerHTML = '';
        folds.forEach(function (f, i) {
          var row = document.createElement('div');
          row.textContent = f.folder + ' · ' + f.minutes + ' min · ' + f.neatness + '/5 ';
          var del = document.createElement('button'); del.textContent = 'Delete'; del.className = 'danger';
          del.addEventListener('click', function () { folds.splice(i, 1); write('foldline.folds', folds); renderFolds(); });
          row.appendChild(del);
          list.appendChild(row);
        });
        if (!folds.length) { var empty = document.createElement('p'); empty.className = 'empty'; empty.textContent = 'No folds logged yet.'; list.appendChild(empty); }
      }
      if (chart) {
        chart.innerHTML = '';
        var counts = { Easy: 0, Medium: 0, Complex: 0 };
        folds.forEach(function (f) {
          var model = models.find(function (m) { return m.name.toLowerCase() === f.folder.toLowerCase(); });
          if (model) counts[model.difficulty]++;
        });
        var max = Math.max(1, counts.Easy, counts.Medium, counts.Complex);
        ['Easy', 'Medium', 'Complex'].forEach(function (label, idx) {
          var bar = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          bar.setAttribute('x', 20 + idx * 70); bar.setAttribute('y', 120 - (counts[label] / max) * 100);
          bar.setAttribute('width', 40); bar.setAttribute('height', (counts[label] / max) * 100); bar.setAttribute('class', 'chart-bar');
          chart.appendChild(bar);
          var txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          txt.setAttribute('x', 20 + idx * 70); txt.setAttribute('y', 140); txt.textContent = label + ' ' + counts[label];
          chart.appendChild(txt);
        });
      }
    }
    renderFolds();
  }

  function init() {
    var page = document.body ? document.body.dataset.page : '';
    if (page === 'overview') initOverview();
    if (page === 'editor') initEditor();
    if (page === 'checker') initChecker();
    if (page === 'catalogue') initCatalogue();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
