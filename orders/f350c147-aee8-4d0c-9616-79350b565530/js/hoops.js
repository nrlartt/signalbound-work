(function(){
  'use strict';
  var kit = window.HoopstitchKit || {};
  var hoops = (window.ThreadData && Array.isArray(window.ThreadData.hoops)) ? window.ThreadData.hoops : [];
  var STORAGE_KEY = 'hoopstitch.hoops';

  function safeGet(key){ try { return localStorage.getItem(key); } catch (e) { return null; } }
  function safeSet(key, value){ try { localStorage.setItem(key, value); return true; } catch (e) { return false; } }
  function loadLogs(){
    var raw = safeGet(STORAGE_KEY);
    if (!raw) return [];
    try { var parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed : []; } catch (e) { return []; }
  }
  function saveLogs(logs){ return safeSet(STORAGE_KEY, JSON.stringify(logs)); }

  function notice(text){
    var status = document.getElementById('hoop-status');
    if (status) { status.textContent = text; status.classList.add('status--error'); }
  }

  function renderHoops(){
    var list = document.getElementById('hoop-list');
    if (!list) return;
    var cloth = (document.getElementById('cloth-filter') || {}).value || 'all';
    var statusFilter = (document.getElementById('status-filter') || {}).value || 'all';
    list.innerHTML = '';
    hoops.filter(function(hoop){
      return (cloth === 'all' || hoop.cloth === cloth) && (statusFilter === 'all' || hoop.status === statusFilter);
    }).forEach(function(hoop){
      var card = document.createElement('article');
      card.className = 'card' + (hoop.status === 'Needs repair' ? ' card--attention' : '');
      card.setAttribute('role', 'listitem');
      card.innerHTML = '<h3>' + hoop.name + '</h3>' +
        '<p>Diameter: ' + hoop.diameter + ' cm</p>' +
        '<p>Cloth: ' + hoop.cloth + '</p>' +
        '<p>Status: ' + hoop.status + '</p>' +
        (hoop.status === 'Needs repair' ? '<span class="badge badge--attention">Needs attention</span>' : '');
      list.appendChild(card);
    });
    if (!list.children.length) list.textContent = 'No hoops match these filters.';
  }

  function renderLogs(){
    var wrap = document.getElementById('logged-hoops');
    if (!wrap) return;
    var logs = loadLogs();
    if (!logs.length) { wrap.textContent = 'No logged entries.'; return; }
    var table = document.createElement('table');
    table.innerHTML = '<thead><tr><th>Hoop</th><th>Date</th><th>Note</th><th></th></tr></thead><tbody></tbody>';
    var tbody = table.querySelector('tbody');
    logs.forEach(function(log, index){
      var row = document.createElement('tr');
      row.innerHTML = '<td>' + log.hoop + '</td><td>' + log.date + '</td><td>' + log.note + '</td><td><button type="button" class="danger" data-delete-index="' + index + '">Delete</button></td>';
      tbody.appendChild(row);
    });
    wrap.innerHTML = '';
    wrap.appendChild(table);
  }

  function populateHoopSelect(){
    var select = document.getElementById('log-hoop');
    if (!select) return;
    select.innerHTML = '';
    hoops.forEach(function(hoop){
      var option = document.createElement('option');
      option.value = hoop.name;
      option.textContent = hoop.name;
      select.appendChild(option);
    });
  }

  function bind(){
    if (!window.ThreadData) { notice('Thread data is unavailable.'); return; }
    try { localStorage.getItem(STORAGE_KEY); } catch (e) { notice('localStorage is unavailable.'); }
    populateHoopSelect();
    renderHoops();
    renderLogs();

    var clothFilter = document.getElementById('cloth-filter');
    var statusFilter = document.getElementById('status-filter');
    if (clothFilter) clothFilter.addEventListener('change', renderHoops);
    if (statusFilter) statusFilter.addEventListener('change', renderHoops);

    var form = document.getElementById('hoop-log-form');
    if (form) form.addEventListener('submit', function(event){
      event.preventDefault();
      var hoop = document.getElementById('log-hoop').value;
      var date = document.getElementById('log-date').value;
      var note = document.getElementById('log-note').value.trim();
      if (!hoop || !date || !note) return;
      var logs = loadLogs();
      logs.unshift({ hoop: hoop, date: date, note: note });
      if (saveLogs(logs)) {
        var status = document.getElementById('hoop-status');
        if (status) { status.textContent = 'Hoop logged.'; status.classList.remove('status--error'); status.classList.add('status--ready'); }
        form.reset();
        populateHoopSelect();
        renderLogs();
      } else {
        notice('Could not save hoop log.');
      }
    });

    var logged = document.getElementById('logged-hoops');
    if (logged) logged.addEventListener('click', function(event){
      var button = event.target.closest('[data-delete-index]');
      if (!button) return;
      var index = Number(button.getAttribute('data-delete-index'));
      var logs = loadLogs();
      if (index >= 0 && index < logs.length) {
        logs.splice(index, 1);
        saveLogs(logs);
        renderLogs();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
