(function () {
  'use strict';

  var STORAGE_KEY = 'camwheel.figures';
  var memoryFigures = [];
  var storageAvailable = true;

  function safeStorage() {
    try {
      var testKey = '__camwheel_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return window.localStorage;
    } catch (error) {
      storageAvailable = false;
      return null;
    }
  }

  var storage = safeStorage();

  function readFigures() {
    if (!storage) return memoryFigures.slice();
    try {
      var raw = storage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (error) {
      return [];
    }
  }

  function writeFigures(figures) {
    if (!storage) {
      memoryFigures = figures.slice();
      return;
    }
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(figures));
    } catch (error) {
      memoryFigures = figures.slice();
    }
  }

  function calculate(inputs) {
    var baseRadius = Number(inputs.baseRadius);
    var camLift = Number(inputs.camLift);
    var camSideArm = Number(inputs.camSideArm);
    var figureSideArm = Number(inputs.figureSideArm);
    var springTurns = Number(inputs.springTurns);
    var rotationsPerTurn = Number(inputs.rotationsPerTurn);
    var figureTravel = camLift * figureSideArm / camSideArm;
    var riseAngle = inputs.camType === 'snail' ? 360 : 180;
    var springCycles = Math.floor(springTurns * rotationsPerTurn);
    return { figureTravel: figureTravel, riseAngle: riseAngle, springCycles: springCycles };
  }

  function svgEl(svg, name, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.keys(attrs || {}).forEach(function (key) {
      el.setAttribute(key, attrs[key]);
    });
    svg.appendChild(el);
    return el;
  }

  function renderCamProfile(svg, params) {
    if (!svg) return;
    svg.innerHTML = '';
    var cx = 120, cy = 120;
    var base = Number(params.baseRadius) || 18;
    var lift = Number(params.camLift) || 6;
    var scale = 2.5;
    svgEl(svg, 'circle', { cx: cx, cy: cy, r: base * scale, fill: 'none', stroke: '#4B2E1E', 'stroke-width': '2' });
    svgEl(svg, 'circle', { cx: cx, cy: cy - lift * scale, r: base * scale, fill: 'none', stroke: '#B08D3A', 'stroke-width': '2', 'stroke-dasharray': '4 3' });
    svgEl(svg, 'line', { x1: cx, y1: cy, x2: cx, y2: cy - lift * scale, stroke: '#A32020', 'stroke-width': '2' });
    svgEl(svg, 'text', { x: cx + 6, y: cy - (lift * scale) / 2, fill: '#221A14', 'font-size': '12' }).textContent = 'lift';
    if (params.camType === 'snail') {
      svgEl(svg, 'circle', { cx: cx + base * scale, cy: cy, r: '4', fill: '#A32020' });
      svgEl(svg, 'text', { x: cx + base * scale + 6, y: cy + 4, fill: '#221A14', 'font-size': '12' }).textContent = 'drop';
    }
    if (params.camType === 'heart') {
      svgEl(svg, 'path', { d: 'M120,70 C95,40 70,75 120,110 C170,75 145,40 120,70', fill: 'none', stroke: '#3F7D6B', 'stroke-width': '2' });
    }
  }

  function renderLever(svg, params) {
    if (!svg) return;
    svg.innerHTML = '';
    var pivotX = 120, pivotY = 80;
    var camArm = Number(params.camSideArm) || 25;
    var figureArm = Number(params.figureSideArm) || 60;
    var scale = 1.2;
    svgEl(svg, 'circle', { cx: pivotX, cy: pivotY, r: '5', fill: '#4B2E1E' });
    svgEl(svg, 'line', { x1: pivotX, y1: pivotY, x2: pivotX - camArm * scale, y2: pivotY, stroke: '#B08D3A', 'stroke-width': '4' });
    svgEl(svg, 'line', { x1: pivotX, y1: pivotY, x2: pivotX + figureArm * scale, y2: pivotY, stroke: '#3F7D6B', 'stroke-width': '4' });
    svgEl(svg, 'text', { x: pivotX - camArm * scale - 8, y: pivotY - 8, fill: '#221A14', 'font-size': '12', 'text-anchor': 'end' }).textContent = 'cam side ' + camArm + ' mm';
    svgEl(svg, 'text', { x: pivotX + figureArm * scale + 8, y: pivotY - 8, fill: '#221A14', 'font-size': '12' }).textContent = 'figure side ' + figureArm + ' mm';
  }

  function loadFigures() {
    return readFigures();
  }

  function saveFigure(record) {
    var figures = readFigures();
    figures.push(record);
    writeFigures(figures);
    return record;
  }

  function deleteFigure(id) {
    var figures = readFigures().filter(function (figure) {
      return figure.id !== id;
    });
    writeFigures(figures);
  }

  function getInputs(root) {
    return {
      baseRadius: root.querySelector('#base-radius').value,
      camLift: root.querySelector('#cam-lift').value,
      camType: root.querySelector('#cam-type').value,
      camSideArm: root.querySelector('#cam-side-arm').value,
      figureSideArm: root.querySelector('#figure-side-arm').value,
      springTurns: root.querySelector('#spring-turns').value,
      rotationsPerTurn: root.querySelector('#rotations-per-turn').value
    };
  }

  function update(root) {
    var inputs = getInputs(root);
    var result = calculate(inputs);
    root.querySelector('#figure-travel').textContent = result.figureTravel.toFixed(2);
    root.querySelector('#rise-angle').textContent = result.riseAngle;
    root.querySelector('#spring-cycles').textContent = result.springCycles;
    renderCamProfile(root.querySelector('#cam-profile'), inputs);
    renderLever(root.querySelector('#lever-diagram'), inputs);
  }

  function renderLog(root) {
    var filter = root.querySelector('#filter-type').value;
    var list = root.querySelector('#figure-list');
    var empty = root.querySelector('#log-empty');
    list.innerHTML = '';
    var figures = loadFigures().filter(function (figure) {
      return filter === 'all' || figure.camType === filter;
    });
    figures.forEach(function (figure) {
      var item = document.createElement('li');
      item.innerHTML = '<span>' + figure.name + ' - ' + figure.camType + ', lift ' + figure.lift + ' mm, travel ' + Number(figure.figureTravel).toFixed(2) + ' mm, ' + figure.date + '</span>';
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'delete-figure';
      button.dataset.id = figure.id;
      button.textContent = 'Delete';
      item.appendChild(button);
      list.appendChild(item);
    });
    empty.hidden = figures.length > 0;
  }

  function init(root) {
    root = root || document;
    var form = root.querySelector('#cam-form');
    if (form) {
      form.addEventListener('input', function () { update(root); });
      form.addEventListener('change', function () { update(root); });
    }
    var filter = root.querySelector('#filter-type');
    if (filter) filter.addEventListener('change', function () { renderLog(root); });
    var saveButton = root.querySelector('#save-figure');
    if (saveButton) {
      saveButton.addEventListener('click', function () {
        var name = window.prompt('Figure name');
        if (!name || name.trim().length < 2 || name.trim().length > 40) {
          window.alert('Enter a figure name.');
          return;
        }
        var inputs = getInputs(root);
        var result = calculate(inputs);
        saveFigure({
          id: String(Date.now()) + '-' + Math.random().toString(16).slice(2),
          name: name.trim(),
          camType: inputs.camType,
          lift: Number(inputs.camLift),
          figureTravel: result.figureTravel,
          date: new Date().toLocaleDateString()
        });
        renderLog(root);
      });
    }
    var list = root.querySelector('#figure-list');
    if (list) {
      list.addEventListener('click', function (event) {
        var button = event.target.closest ? event.target.closest('.delete-figure') : null;
        if (!button) return;
        deleteFigure(button.dataset.id);
        renderLog(root);
      });
    }
    update(root);
    renderLog(root);
  }

  var CamwheelApp = {
    init: init,
    calculate: calculate,
    renderCamProfile: renderCamProfile,
    renderLever: renderLever,
    loadFigures: loadFigures,
    saveFigure: saveFigure,
    deleteFigure: deleteFigure
  };

  window.CamwheelApp = CamwheelApp;
  if (typeof module !== 'undefined' && module.exports) module.exports = CamwheelApp;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(document); });
  } else {
    init(document);
  }
})();
