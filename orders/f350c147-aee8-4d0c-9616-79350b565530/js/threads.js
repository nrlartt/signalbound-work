(function(){
  'use strict';
  var kit = window.HoopstitchKit || {};
  var threadData = window.ThreadData || {};
  var skeins = Array.isArray(threadData.threads) ? threadData.threads : [];
  var hoops = Array.isArray(threadData.hoops) ? threadData.hoops : [];
  var STORAGE_KEY = 'hoopstitch.threads';

  function safeGet(key){ try { return localStorage.getItem(key); } catch (e) { return null; } }
  function safeSet(key, value){ try { localStorage.setItem(key, value); return true; } catch (e) { return false; } }
  function loadRecords(){
    var raw = safeGet(STORAGE_KEY);
    if (!raw) return [];
    try { var parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed : []; } catch (e) { return []; }
  }
  function saveRecords(records){ return safeSet(STORAGE_KEY, JSON.stringify(records)); }

  function notice(text){
    var status = document.getElementById('thread-status');
    if (status){ status.textContent = text; status.classList.add('status--error'); }
  }

  function usedMetresFor(skeinId){
    return loadRecords().reduce(function(total, record){
      return record.skeinId === skeinId ? total + Number(record.metresUsed || 0) : total;
    }, 0);
  }

  function remainingFor(skein){
    return Math.max(0, Number(skein.metres) - usedMetresFor(skein.id));
  }

  function renderStock(){
    var container = document.getElementById('thread-stock');
    if (!container) return;
    var fibre = (document.getElementById('fibre-filter') || {}).value || 'all';
    container.innerHTML = '';
    var visible = skeins.filter(function(skein){ return fibre === 'all' || skein.fibre === fibre; });
    if (!visible.length){ container.textContent = 'No skeins match this filter.'; return; }
    visible.forEach(function(skein){
      var remaining = remainingFor(skein);
      var percent = skein.metres > 0 ? Math.max(0, Math.min(100, (remaining / skein.metres) * 100)) : 0;
      var row = document.createElement('div');
      row.className = 'bar-row';
      row.setAttribute('role', 'listitem');
      row.innerHTML = '<span>' + skein.colour + ' (' + skein.fibre + ')</span>' +
        '<svg viewBox="0 0 200 24" width="100%" height="24" role="img" aria-label="' + skein.colour + ' metres remaining">' +
        '<rect x="0" y="6" width="200" height="12" rx="6" fill="#D6CFC2"></rect>' +
        '<rect x="0" y="6" width="' + (percent * 2) + '" height="12" rx="6" fill="#3F6212"></rect>' +
        '</svg>' +
        '<span>' + remaining.toFixed(1) + ' / ' + skein.metres + ' m</span>';
      container.appendChild(row);
    });
  }

  function renderRecords(){
    var wrap = document.getElementById('stitching-records');
    if (!wrap) return;
    var records = loadRecords();
    if (!records.length){ wrap.textContent = 'No stitching records.'; return; }
    var table = document.createElement('table');
    table.innerHTML = '<thead><tr><th>Skein</th><th>Hoop</th><th>Stitches</th><th>Metres used</th></tr></thead><tbody></tbody>';
    var tbody = table.querySelector('tbody');
    records.forEach(function(record){
      var row = document.createElement('tr');
      row.innerHTML = '<td>' + record.skeinColour + '</td><td>' + record.hoop + '</td><td>' + record.stitchCount + '</td><td>' + Number(record.metresUsed).toFixed(1) + '</td>';
      tbody.appendChild(row);
    });
    wrap.innerHTML = '';
    wrap.appendChild(table);
  }

  function populateSelects(){
    var skeinSelect = document.getElementById('stitch-skein');
    var hoopSelect = document.getElementById('stitch-hoop');
    if (skeinSelect){
      skeinSelect.innerHTML = '';
      skeins.forEach(function(skein){
        var option = document.createElement('option');
        option.value = skein.id;
        option.textContent = skein.colour + ' (' + remainingFor(skein).toFixed(1) + ' m left)';
        skeinSelect.appendChild(option);
      });
    }
    if (hoopSelect){
      hoopSelect.innerHTML = '';
      hoops.forEach(function(hoop){
        var option = document.createElement('option');
        option.value = hoop.name;
        option.textContent = hoop.name;
        hoopSelect.appendChild(option);
      });
    }
  }

  function bind(){
    if (!window.ThreadData){ notice('Thread data is unavailable.'); return; }
    try { localStorage.getItem(STORAGE_KEY); } catch (e) { notice('localStorage is unavailable.'); }
    populateSelects();
    renderStock();
    renderRecords();

    var fibreFilter = document.getElementById('fibre-filter');
    if (fibreFilter) fibreFilter.addEventListener('change', function(){ renderStock(); populateSelects(); });

    var form = document.getElementById('stitch-form');
    if (form) form.addEventListener('submit', function(event){
      event.preventDefault();
      var skeinId = document.getElementById('stitch-skein').value;
      var hoop = document.getElementById('stitch-hoop').value;
      var stitchCount = Number(document.getElementById('stitch-count').value);
      var metresUsed = Number(document.getElementById('metres-used').value);
      var skein = skeins.filter(function(item){ return item.id === skeinId; })[0];
      if (!skein || !hoop || !Number.isFinite(stitchCount) || stitchCount < 10 || stitchCount > 5000 || !Number.isFinite(metresUsed) || metresUsed <= 0){
        notice('Enter a valid stitch count and metres used.');
        return;
      }
      if (metresUsed > remainingFor(skein)){
        notice('Not enough thread in stock.');
        return;
      }
      var records = loadRecords();
      records.unshift({
        skeinId: skein.id,
        skeinColour: skein.colour,
        hoop: hoop,
        stitchCount: stitchCount,
        metresUsed: metresUsed,
        createdAt: new Date().toISOString()
      });
      if (saveRecords(records)){
        var status = document.getElementById('thread-status');
        if (status){ status.textContent = 'Stitching recorded.'; status.classList.remove('status--error'); status.classList.add('status--ready'); }
        form.reset();
        populateSelects();
        renderStock();
        renderRecords();
      } else {
        notice('Could not save stitching record.');
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
