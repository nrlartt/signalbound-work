(function () {
  'use strict';

  var STORAGE_KEY = 'casepin.specimens';

  function sizeBand(lengthMm) {
    var n = Number(lengthMm);
    if (n < 10) return 'Small';
    if (n <= 30) return 'Medium';
    return 'Large';
  }

  function fitSpecimens(drawerWidthMm, averageWidthMm, specimenCount) {
    var width = Number(drawerWidthMm);
    var avg = Number(averageWidthMm);
    var count = Number(specimenCount);
    var perRow = Math.floor(width / avg);
    if (!isFinite(perRow) || perRow < 1) perRow = 0;
    var rows = perRow > 0 ? Math.ceil(count / perRow) : 0;
    return { perRow: perRow, rows: rows };
  }

  function loadSpecimens() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveSpecimens(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {}
  }

  function init(rootDocument) {
    var doc = rootDocument || document;
    var lengthInput = doc.getElementById('spec-length');
    var sizeMessage = doc.getElementById('size-message');
    var sizeBandOutput = doc.getElementById('size-band');
    var beetle = doc.getElementById('beetle-svg');
    var countInput = doc.getElementById('drawer-count');
    var avgInput = doc.getElementById('avg-width');
    var perRowOutput = doc.getElementById('per-row');
    var rowsOutput = doc.getElementById('rows-needed');
    var nameInput = doc.getElementById('spec-name');
    var saveButton = doc.getElementById('save-specimen');
    var sortButton = doc.getElementById('log-sort');
    var totalOutput = doc.getElementById('log-total');
    var logList = doc.getElementById('spec-log');
    var status = doc.getElementById('status');

    var specimens = loadSpecimens();
    var sortNewestFirst = true;

    function updateSize() {
      var value = Number(lengthInput.value);
      if (!Number.isInteger(value) || value < 1 || value > 120) {
        sizeMessage.textContent = 'Enter 1 to 120 millimetres.';
        sizeBandOutput.textContent = '';
        return;
      }
      var band = sizeBand(value);
      sizeMessage.textContent = '';
      sizeBandOutput.textContent = band;
      if (beetle) {
        var scale = 0.5 + value / 120;
        beetle.style.transform = 'scale(' + scale + ')';
        beetle.style.transformOrigin = 'center center';
      }
    }

    function updateDrawer() {
      var count = Number(countInput.value);
      var avg = Number(avgInput.value);
      if (!Number.isInteger(count) || count < 1 || count > 200) {
        perRowOutput.textContent = '';
        rowsOutput.textContent = '';
        return;
      }
      if (!Number.isInteger(avg) || avg < 2 || avg > 60) {
        perRowOutput.textContent = '';
        rowsOutput.textContent = '';
        return;
      }
      var result = fitSpecimens(400, avg, count);
      perRowOutput.textContent = String(result.perRow);
      rowsOutput.textContent = String(result.rows);
    }

    function renderLog() {
      var ordered = specimens.slice().sort(function (a, b) {
        return sortNewestFirst
          ? String(b.date).localeCompare(String(a.date))
          : String(a.date).localeCompare(String(b.date));
      });
      logList.innerHTML = '';
      ordered.forEach(function (item) {
        var li = doc.createElement('li');
        var text = doc.createElement('span');
        text.textContent = item.name + ' - ' + item.length + ' mm - ' + item.band + ' - ' + item.date;
        var button = doc.createElement('button');
        button.type = 'button';
        button.textContent = 'Delete';
        button.setAttribute('data-delete-id', item.id);
        li.appendChild(text);
        li.appendChild(button);
        logList.appendChild(li);
      });
      totalOutput.textContent = String(specimens.length);
    }

    function saveSpecimen() {
      var name = nameInput.value.trim();
      var length = Number(lengthInput.value);
      if (name.length < 2 || name.length > 40) {
        status.textContent = 'Enter a specimen name.';
        return;
      }
      if (!Number.isInteger(length) || length < 1 || length > 120) {
        status.textContent = 'Enter 1 to 120 millimetres.';
        return;
      }
      specimens.push({
        id: String(Date.now()) + '-' + Math.random().toString(36).slice(2),
        name: name,
        length: length,
        band: sizeBand(length),
        date: new Date().toISOString().slice(0, 10)
      });
      saveSpecimens(specimens);
      renderLog();
      status.textContent = 'Specimen saved.';
      nameInput.value = '';
    }

    lengthInput.addEventListener('input', updateSize);
    countInput.addEventListener('input', updateDrawer);
    avgInput.addEventListener('input', updateDrawer);
    saveButton.addEventListener('click', saveSpecimen);
    sortButton.addEventListener('click', function () {
      sortNewestFirst = !sortNewestFirst;
      sortButton.textContent = sortNewestFirst ? 'Sort by date' : 'Sort oldest first';
      renderLog();
    });
    logList.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || target.getAttribute('data-delete-id') === null) return;
      var id = target.getAttribute('data-delete-id');
      specimens = specimens.filter(function (item) { return item.id !== id; });
      saveSpecimens(specimens);
      renderLog();
      status.textContent = 'Specimen deleted.';
    });

    updateSize();
    updateDrawer();
    renderLog();
  }

  var api = { init: init, sizeBand: sizeBand, fitSpecimens: fitSpecimens };
  window.CasepinApp = api;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(document); });
  } else {
    init(document);
  }
})();