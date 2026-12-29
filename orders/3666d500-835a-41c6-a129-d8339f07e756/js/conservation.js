(function(){
  'use strict';
  var D = window.SilverData || {};
  var G = window.SilverGuild || {};
  var platesKey = (D.storageKeys && D.storageKeys.plates) || 'silverplate.plates';
  var sessionsKey = (D.storageKeys && D.storageKeys.conservation) || 'silverplate.conservation';
  var methods = Array.isArray(D.methods) ? D.methods : ['air bulb','dry brush','specialist referral'];
  var seedPlates = Array.isArray(D.plates) ? D.plates : [];
  var seedSessions = Array.isArray(D.conservationSessions) ? D.conservationSessions : [];

  var form = document.getElementById('session-form');
  var plateSelect = document.getElementById('plate-select');
  var methodSelect = document.getElementById('method');
  var minutesInput = document.getElementById('minutes');
  var dateInput = document.getElementById('session-date');
  var notesInput = document.getElementById('notes');
  var status = document.getElementById('conservation-status');
  var warning = document.getElementById('warning');
  var chart = document.getElementById('method-chart');
  var sessionList = document.getElementById('session-list');

  function setStatus(message, type){
    if(!status) return;
    status.textContent = message;
    status.className = 'status' + (type ? ' ' + type : '');
  }

  function loadPlates(){
    return G.getJSON ? G.getJSON(platesKey, seedPlates.slice()) : seedPlates.slice();
  }

  function loadSessions(){
    return G.getJSON ? G.getJSON(sessionsKey, seedSessions.slice()) : seedSessions.slice();
  }

  function saveSessions(sessions){
    if(G.setJSON) G.setJSON(sessionsKey, sessions);
  }

  function today(){
    var d = new Date();
    return d.toISOString().slice(0, 10);
  }

  function plateById(id){
    var plates = loadPlates();
    for(var i = 0; i < plates.length; i++){
      if(plates[i].id === id) return plates[i];
    }
    return null;
  }

  function updateWarning(){
    if(!warning) return;
    var plate = plateById(plateSelect ? plateSelect.value : '');
    var method = methodSelect ? methodSelect.value : '';
    if(plate && (plate.tarnish === 4 || plate.tarnish === 5) && method !== 'specialist referral'){
      warning.hidden = false;
      warning.textContent = 'Warning: ' + plate.sitter + ' has tarnish ' + plate.tarnish + '. Use specialist referral for this plate.';
    } else {
      warning.hidden = true;
      warning.textContent = '';
    }
  }

  function populatePlates(){
    if(!plateSelect) return;
    var plates = loadPlates();
    plateSelect.innerHTML = '';
    plates.forEach(function(plate){
      var option = document.createElement('option');
      option.value = plate.id;
      option.textContent = plate.sitter + ' (' + plate.year + ', ' + plate.size + ')';
      plateSelect.appendChild(option);
    });
    updateWarning();
  }

  function renderChart(){
    if(!chart) return;
    var sessions = loadSessions();
    var totals = {};
    methods.forEach(function(method){ totals[method] = 0; });
    sessions.forEach(function(session){
      if(totals[session.method] !== undefined) totals[session.method] += Number(session.minutes) || 0;
    });
    var max = 0;
    methods.forEach(function(method){ if(totals[method] > max) max = totals[method]; });
    if(max === 0) max = 1;
    var width = 640;
    var height = 220;
    var barWidth = 150;
    var gap = 40;
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Total conservation minutes by method');
    methods.forEach(function(method, index){
      var value = totals[method];
      var barHeight = Math.round((value / max) * 150);
      var x = 40 + index * (barWidth + gap);
      var y = 180 - barHeight;
      var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', String(y));
      rect.setAttribute('width', String(barWidth));
      rect.setAttribute('height', String(barHeight));
      rect.setAttribute('fill', '#A16207');
      rect.setAttribute('rx', '8');
      svg.appendChild(rect);
      var label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('x', String(x + barWidth / 2));
      label.setAttribute('y', '205');
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('font-size', '13');
      label.setAttribute('fill', '#18181B');
      label.textContent = method;
      svg.appendChild(label);
      var valueText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      valueText.setAttribute('x', String(x + barWidth / 2));
      valueText.setAttribute('y', String(y - 6));
      valueText.setAttribute('text-anchor', 'middle');
      valueText.setAttribute('font-size', '13');
      valueText.setAttribute('fill', '#4C0519');
      valueText.textContent = String(value);
      svg.appendChild(valueText);
    });
    chart.innerHTML = '';
    chart.appendChild(svg);
  }

  function renderSessions(){
    if(!sessionList) return;
    var sessions = loadSessions();
    sessionList.innerHTML = '';
    if(!sessions.length){
      sessionList.innerHTML = '<div class="empty">No conservation sessions recorded yet.</div>';
      setStatus('No conservation sessions recorded.', '');
      return;
    }
    sessions.slice().reverse().forEach(function(session){
      var plate = plateById(session.plateId);
      var card = document.createElement('article');
      card.className = 'card';
      var title = document.createElement('h3');
      title.textContent = plate ? plate.sitter : session.plateId;
      var meta = document.createElement('p');
      meta.textContent = session.method + ' · ' + session.minutes + ' minutes · ' + session.date;
      var notes = document.createElement('p');
      notes.textContent = session.notes || 'No notes recorded.';
      card.appendChild(title);
      card.appendChild(meta);
      card.appendChild(notes);
      sessionList.appendChild(card);
    });
    setStatus(sessions.length + ' session' + (sessions.length === 1 ? '' : 's') + ' recorded.', '');
  }

  function renderAll(){
    populatePlates();
    renderChart();
    renderSessions();
  }

  if(plateSelect) plateSelect.addEventListener('change', updateWarning);
  if(methodSelect) methodSelect.addEventListener('change', updateWarning);

  if(form){
    form.addEventListener('submit', function(event){
      event.preventDefault();
      var plateId = plateSelect ? plateSelect.value : '';
      var method = methodSelect ? methodSelect.value : '';
      var minutes = Number(minutesInput ? minutesInput.value : '');
      var date = dateInput ? dateInput.value : '';
      var notes = notesInput ? notesInput.value.trim() : '';
      if(!plateId || methods.indexOf(method) === -1){
        setStatus('Choose a plate and cleaning method.', 'error');
        return;
      }
      if(!Number.isInteger(minutes) || minutes < 5 || minutes > 180){
        setStatus('Minutes must be a whole number from 5 to 180.', 'error');
        return;
      }
      if(!date){
        setStatus('Choose a session date.', 'error');
        return;
      }
      var sessions = loadSessions();
      sessions.push({
        id: 'session-' + Date.now(),
        plateId: plateId,
        method: method,
        minutes: minutes,
        date: date,
        notes: notes
      });
      saveSessions(sessions);
      if(notesInput) notesInput.value = '';
      if(minutesInput) minutesInput.value = '';
      renderAll();
      setStatus('Conservation session saved.', 'success');
    });
  }

  if(dateInput && !dateInput.value) dateInput.value = today();
  renderAll();
})();