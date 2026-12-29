(function () {
  'use strict';

  var D = (typeof window !== 'undefined' && window.MeridianData) ? window.MeridianData : {};
  var storageKeys = D.storageKeys || { designs: 'meridian.designs', throws: 'meridian.throws' };

  function byId(id) { return typeof document !== 'undefined' ? document.getElementById(id) : null; }
  function setText(id, text) { var el = byId(id); if (el) el.textContent = text; }
  function designs() { return D.load ? D.load(storageKeys.designs, []) : []; }
  function setDesigns(value) { if (D.save) D.save(storageKeys.designs, value); }
  function throws() { return D.load ? D.load(storageKeys.throws, []) : []; }
  function setThrows(value) { if (D.save) D.save(storageKeys.throws, value); }

  var materialDensity = { plywood: 550, birch: 670, balsa: 160 };

  function massGrams(length, thickness, material) {
    var density = materialDensity[material] || 550;
    return Math.round((density * 2 * length * 40 * thickness) / 1000000);
  }

  function updateDesignPreview() {
    var wingLengthEl = byId('wing-length');
    var angleEl = byId('elbow-angle');
    var thicknessEl = byId('thickness');
    var materialEl = byId('material');
    if (!wingLengthEl || !angleEl || !thicknessEl || !materialEl) return;
    var length = Number(wingLengthEl.value) || 250;
    var angle = Number(angleEl.value) || 100;
    var thickness = Number(thicknessEl.value) || 6;
    var material = materialEl.value;
    var path = byId('boomerang-path');
    var line = byId('elbow-line');
    if (path) {
      var span = Math.max(90, Math.min(150, length / 2.2));
      path.setAttribute('d', 'M' + (160 - span) + ' 140 C' + (160 - span + 50) + ' 40, ' + (160 + span - 50) + ' 40, ' + (160 + span) + ' 140 C' + (160 + span - 35) + ' 165, ' + (160 + span - 70) + ' 150, 160 110 C' + (160 - span + 70) + ' 150, ' + (160 - span + 35) + ' 165, ' + (160 - span) + ' 140 Z');
      path.setAttribute('stroke-width', String(Math.max(3, thickness)));
    }
    if (line) {
      var radians = (angle - 90) * Math.PI / 180;
      line.setAttribute('x2', String(160 + Math.cos(radians) * 45));
      line.setAttribute('y2', String(110 - Math.sin(radians) * 45));
      line.setAttribute('stroke-width', String(Math.max(3, thickness - 2)));
    }
    setText('mass-estimate', 'Estimated mass: ' + massGrams(length, thickness, material) + ' g');
  }

  function populateDesignSelect(selectId) {
    var select = byId(selectId);
    if (!select) return;
    var list = designs();
    select.innerHTML = '';
    if (!list.length) {
      var option = document.createElement('option');
      option.value = '';
      option.textContent = 'No saved designs';
      select.appendChild(option);
      return;
    }
    list.forEach(function (design) {
      var option = document.createElement('option');
      option.value = design.name;
      option.textContent = design.name;
      select.appendChild(option);
    });
  }

  function currentDesignValues() {
    var nameEl = byId('design-name');
    var wingLengthEl = byId('wing-length');
    var elbowAngleEl = byId('elbow-angle');
    var thicknessEl = byId('thickness');
    var materialEl = byId('material');
    return {
      name: nameEl ? nameEl.value.trim() : '',
      wingLength: wingLengthEl ? Number(wingLengthEl.value) : 250,
      elbowAngle: elbowAngleEl ? Number(elbowAngleEl.value) : 100,
      thickness: thicknessEl ? Number(thicknessEl.value) : 6,
      material: materialEl ? materialEl.value : 'plywood'
    };
  }

  function saveDesign(event) {
    if (event) event.preventDefault();
    var values = currentDesignValues();
    if (!values.name) {
      setText('design-status', 'Enter a design name.');
      return;
    }
    var list = designs();
    var existing = list.findIndex(function (item) { return item.name === values.name; });
    if (existing >= 0) {
      list[existing] = Object.assign({}, list[existing], values);
    } else {
      if (list.length >= 8) {
        setText('design-status', 'You can save up to eight designs.');
        return;
      }
      list.push(Object.assign({ progress: {} }, values));
    }
    setDesigns(list);
    populateDesignSelect('saved-design-list');
    populateDesignSelect('carve-design-select');
    populateDesignSelect('throw-design');
    var savedList = byId('saved-design-list');
    if (savedList) savedList.value = values.name;
    setText('saved-design-count', list.length + ' of 8 designs saved.');
    setText('design-status', 'Saved ' + values.name + '.');
  }

  function loadSelectedDesign() {
    var select = byId('saved-design-list');
    var name = select ? select.value : '';
    var design = designs().find(function (item) { return item.name === name; });
    if (!design) {
      setText('design-status', 'Select a saved design to load.');
      return;
    }
    byId('design-name').value = design.name;
    byId('wing-length').value = design.wingLength;
    byId('elbow-angle').value = design.elbowAngle;
    byId('thickness').value = design.thickness;
    byId('material').value = design.material;
    updateDesignPreview();
    setText('design-status', 'Loaded ' + design.name + '.');
  }

  function resetDesign() {
    var nameEl = byId('design-name');
    var wingLengthEl = byId('wing-length');
    var elbowAngleEl = byId('elbow-angle');
    var thicknessEl = byId('thickness');
    var materialEl = byId('material');
    if (nameEl) nameEl.value = '';
    if (wingLengthEl) wingLengthEl.value = 250;
    if (elbowAngleEl) elbowAngleEl.value = 100;
    if (thicknessEl) thicknessEl.value = 6;
    if (materialEl) materialEl.value = 'plywood';
    updateDesignPreview();
    setText('design-status', 'Design reset.');
  }

  function stageIds() { return D.stages ? D.stages.map(function (stage) { return stage.id; }) : []; }

  function selectedCarveDesign() {
    var select = byId('carve-design-select');
    var name = select ? select.value : '';
    return designs().find(function (item) { return item.name === name; }) || null;
  }

  function allEarlierComplete(index) {
    var ids = stageIds();
    for (var i = 0; i < index; i++) {
      var box = byId('stage-' + ids[i]);
      if (!box || !box.checked) return false;
    }
    return true;
  }

  function updateCarveProgress() {
    var ids = stageIds();
    var checked = ids.filter(function (id) {
      var box = byId('stage-' + id);
      return box && box.checked;
    }).length;
    var percent = ids.length ? Math.round((checked / ids.length) * 100) : 0;
    setText('progress-percent', String(percent));
    var balance = byId('stage-balance');
    if (balance) {
      var canBalance = allEarlierComplete(ids.length - 1);
      balance.disabled = !canBalance;
      if (balance.disabled) balance.checked = false;
    }
    var design = selectedCarveDesign();
    if (design) {
      design.progress = {};
      ids.forEach(function (id) {
        var box = byId('stage-' + id);
        design.progress[id] = !!(box && box.checked);
      });
      var list = designs().map(function (item) { return item.name === design.name ? design : item; });
      setDesigns(list);
    }
  }

  function loadCarveProgress() {
    var design = selectedCarveDesign();
    stageIds().forEach(function (id) {
      var box = byId('stage-' + id);
      if (box) box.checked = !!(design && design.progress && design.progress[id]);
    });
    updateCarveProgress();
    setText('carve-status', design ? 'Tracking ' + design.name + '.' : 'Save a design first.');
  }

  function outcomeColor(outcome) {
    if (outcome === 'Returned') return '#365314';
    if (outcome === 'Veered left') return '#9A3412';
    if (outcome === 'Veered right') return '#FDE68A';
    return '#292524';
  }

  function renderThrows() {
    var list = throws();
    var group = byId('throw-dots');
    if (group) {
      group.innerHTML = '';
      list.forEach(function (item) {
        var circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        var x = 20 + (Number(item.windSpeed) / 15) * 280;
        var y = 180 - (Number(item.distance) / 60) * 160;
        circle.setAttribute('cx', String(Math.max(8, Math.min(312, x))));
        circle.setAttribute('cy', String(Math.max(8, Math.min(192, y))));
        circle.setAttribute('r', '5');
        circle.setAttribute('fill', outcomeColor(item.outcome));
        circle.setAttribute('stroke', '#292524');
        group.appendChild(circle);
      });
    }
    var empty = byId('plot-empty');
    if (empty) empty.classList.toggle('hidden', list.length > 0);

    var rates = byId('return-rates');
    var ratesEmpty = byId('rates-empty');
    if (rates) {
      rates.innerHTML = '';
      var byDesign = {};
      list.forEach(function (item) {
        if (!byDesign[item.design]) byDesign[item.design] = { total: 0, returned: 0 };
        byDesign[item.design].total += 1;
        if (item.outcome === 'Returned') byDesign[item.design].returned += 1;
      });
      var names = Object.keys(byDesign);
      names.forEach(function (name) {
        var stats = byDesign[name];
        var li = document.createElement('li');
        li.textContent = name + ': ' + Math.round((stats.returned / stats.total) * 100) + '% returned (' + stats.returned + '/' + stats.total + ')';
        rates.appendChild(li);
      });
      if (ratesEmpty) ratesEmpty.classList.toggle('hidden', names.length > 0);
    }
  }

  function recordThrow(event) {
    if (event) event.preventDefault();
    var designEl = byId('throw-design');
    var windEl = byId('wind-speed');
    var distanceEl = byId('throw-distance');
    var outcomeEl = byId('throw-outcome');
    var item = {
      design: designEl ? designEl.value : '',
      windSpeed: windEl ? Number(windEl.value) : 0,
      distance: distanceEl ? Number(distanceEl.value) : 0,
      outcome: outcomeEl ? outcomeEl.value : 'Returned'
    };
    if (!item.design) {
      setText('throw-status', 'Save and select a design first.');
      return;
    }
    var list = throws();
    list.push(item);
    setThrows(list);
    renderThrows();
    setText('throw-status', 'Recorded ' + item.outcome + '.');
  }

  function exportJson() {
    var payload = JSON.stringify({ designs: designs(), throws: throws() }, null, 2);
    try {
      if (typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof document === 'undefined') {
        setText('export-status', 'Download is not available in this environment.');
        return;
      }
      var blob = new Blob([payload], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = 'meridian-boomerang-data.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setText('export-status', 'Downloaded JSON.');
    } catch (error) {
      setText('export-status', 'Could not create the download.');
    }
  }

  function initIndex() {
    var quiz = [
      { id: 'open-field', message: 'Correct: choose a wide open field.' },
      { id: 'bystanders', message: 'Correct: check for bystanders.' },
      { id: 'hard-surfaces', message: 'Correct: throw away from hard surfaces.' }
    ];
    quiz.forEach(function (item) {
      var box = byId('quiz-' + item.id);
      var feedback = byId('feedback-' + item.id);
      if (!box || !feedback) return;
      box.addEventListener('change', function () {
        feedback.textContent = box.checked ? item.message : 'Please select this safe practice.';
      });
    });
  }

  function initDesign() {
    ['wing-length', 'elbow-angle', 'thickness', 'material'].forEach(function (id) {
      var el = byId(id);
      if (el) el.addEventListener('input', updateDesignPreview);
      if (el) el.addEventListener('change', updateDesignPreview);
    });
    var form = byId('design-form');
    if (form) form.addEventListener('submit', saveDesign);
    var loadButton = byId('load-design');
    if (loadButton) loadButton.addEventListener('click', loadSelectedDesign);
    var resetButton = byId('reset-design');
    if (resetButton) resetButton.addEventListener('click', resetDesign);
    populateDesignSelect('saved-design-list');
    populateDesignSelect('carve-design-select');
    populateDesignSelect('throw-design');
    var count = designs().length;
    setText('saved-design-count', count + ' of 8 designs saved.');
    updateDesignPreview();
  }

  function initCarve() {
    populateDesignSelect('carve-design-select');
    var select = byId('carve-design-select');
    if (select) select.addEventListener('change', loadCarveProgress);
    stageIds().forEach(function (id) {
      var box = byId('stage-' + id);
      if (box) box.addEventListener('change', updateCarveProgress);
    });
    loadCarveProgress();
  }

  function initThrows() {
    populateDesignSelect('throw-design');
    var form = byId('throw-form');
    if (form) form.addEventListener('submit', recordThrow);
    var exportButton = byId('export-json');
    if (exportButton) exportButton.addEventListener('click', exportJson);
    renderThrows();
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      var page = document.body ? document.body.getAttribute('data-page') : '';
      if (page === 'index') initIndex();
      if (page === 'design') initDesign();
      if (page === 'carve') initCarve();
      if (page === 'throws') initThrows();
    });
  }

  if (typeof window !== 'undefined') {
    window.MeridianApp = { massGrams: massGrams };
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { massGrams: massGrams };
  }
})();
