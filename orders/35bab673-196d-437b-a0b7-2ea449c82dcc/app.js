(function () {
  'use strict';

  var groups = ['spiral', 'clam', 'scallop', 'limpet', 'fragment'];
  var counts = { spiral: 0, clam: 0, scallop: 0, limpet: 0, fragment: 0 };
  var walks = [];
  var storageAvailable = true;

  function storageKey() { return 'tideglass.walks'; }

  function loadWalks() {
    try {
      var raw = localStorage.getItem(storageKey());
      if (raw === null) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      storageAvailable = false;
      return [];
    }
  }

  function saveWalks(next) {
    walks = next;
    if (!storageAvailable) return;
    try {
      localStorage.setItem(storageKey(), JSON.stringify(walks));
    } catch (e) {
      storageAvailable = false;
    }
  }

  function el(id) { return document.getElementById(id); }

  function renderGroups() {
    var container = el('groups');
    container.innerHTML = '';
    groups.forEach(function (group) {
      var row = document.createElement('div');
      row.className = 'group-row';
      var name = document.createElement('span');
      name.className = 'group-name';
      name.textContent = group;
      var minus = document.createElement('button');
      minus.type = 'button';
      minus.textContent = '-';
      minus.setAttribute('aria-label', 'Decrease ' + group);
      minus.addEventListener('click', function () {
        if (counts[group] > 0) counts[group] -= 1;
        renderAll();
      });
      var plus = document.createElement('button');
      plus.type = 'button';
      plus.textContent = '+';
      plus.setAttribute('aria-label', 'Increase ' + group);
      plus.addEventListener('click', function () {
        counts[group] += 1;
        renderAll();
      });
      row.appendChild(name);
      row.appendChild(minus);
      row.appendChild(plus);
      container.appendChild(row);
    });
  }

  function totalShells() {
    return groups.reduce(function (sum, group) { return sum + counts[group]; }, 0);
  }

  function renderTotals() {
    var total = totalShells();
    var parts = groups.map(function (group) {
      var share = total === 0 ? 0 : (counts[group] / total) * 100;
      return group + ': ' + counts[group] + ' (' + share.toFixed(1) + '%)';
    });
    el('totals').textContent = 'Total: ' + total + ' shells. ' + parts.join('; ') + '.';
  }

  function renderTray() {
    var svg = el('tray-svg');
    svg.innerHTML = '';
    var width = 500;
    var height = 180;
    var compartmentWidth = width / groups.length;
    groups.forEach(function (group, index) {
      var x = index * compartmentWidth;
      var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', x + 4);
      rect.setAttribute('y', 8);
      rect.setAttribute('width', compartmentWidth - 8);
      rect.setAttribute('height', height - 16);
      rect.setAttribute('class', 'compartment');
      svg.appendChild(rect);

      var label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('x', x + compartmentWidth / 2);
      label.setAttribute('y', height - 22);
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('fill', '#1F2937');
      label.textContent = group + ' ' + counts[group];
      svg.appendChild(label);

      var limit = 12;
      var marks = Math.min(counts[group], limit);
      for (var i = 0; i < marks; i++) {
        var circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        var row = Math.floor(i / 4);
        var col = i % 4;
        circle.setAttribute('cx', x + 18 + col * 18);
        circle.setAttribute('cy', 28 + row * 18);
        circle.setAttribute('r', 6);
        circle.setAttribute('class', 'shell-mark');
        svg.appendChild(circle);
      }
    });
  }

  function renderWalks() {
    var container = el('walks-list');
    container.innerHTML = '';
    if (walks.length === 0) {
      var empty = document.createElement('p');
      empty.textContent = 'No saved walks yet.';
      container.appendChild(empty);
      el('common-group').textContent = 'Most common group across saved walks: none yet.';
      return;
    }
    var totals = {};
    groups.forEach(function (group) { totals[group] = 0; });
    walks.forEach(function (walk) {
      groups.forEach(function (group) {
        totals[group] += Number(walk.counts[group]) || 0;
      });
      var card = document.createElement('div');
      card.className = 'walk-card';
      var title = document.createElement('strong');
      title.textContent = walk.beach + ' - ' + walk.date;
      card.appendChild(title);
      var details = document.createElement('p');
      details.textContent = groups.map(function (group) {
        return group + ': ' + walk.counts[group];
      }).join(', ') + '. Total: ' + walk.total + '.';
      card.appendChild(details);
      var del = document.createElement('button');
      del.type = 'button';
      del.textContent = 'Delete walk';
      del.addEventListener('click', function () {
        saveWalks(walks.filter(function (item) { return item.id !== walk.id; }));
        renderWalks();
        updateStorageStatus();
      });
      card.appendChild(del);
      container.appendChild(card);
    });
    var common = groups.reduce(function (best, group) {
      return totals[group] > totals[best] ? group : best;
    }, groups[0]);
    el('common-group').textContent = 'Most common group across saved walks: ' + common + ' (' + totals[common] + ' shells).';
  }

  function updateStorageStatus() {
    el('storage-status').textContent = storageAvailable
      ? 'Walks are saved in this browser under tideglass.walks.'
      : 'Storage is unavailable; walks are kept in memory only.';
  }

  function renderAll() {
    renderGroups();
    renderTotals();
    renderTray();
  }

  function resetCounts() {
    groups.forEach(function (group) { counts[group] = 0; });
  }

  function downloadCsv() {
    var lines = ['Beach,Date,spiral,clam,scallop,limpet,fragment,Total'];
    walks.forEach(function (walk) {
      lines.push([
        JSON.stringify(walk.beach),
        walk.date,
        walk.counts.spiral,
        walk.counts.clam,
        walk.counts.scallop,
        walk.counts.limpet,
        walk.counts.fragment,
        walk.total
      ].join(','));
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'tideglass-walks.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function init() {
    walks = loadWalks();
    renderAll();
    renderWalks();
    updateStorageStatus();

    el('save-form').addEventListener('submit', function (event) {
      event.preventDefault();
      var beach = el('beach-name').value.trim();
      var date = el('walk-date').value;
      var status = el('save-status');
      if (beach.length < 2 || beach.length > 40) {
        status.textContent = 'Beach name must be 2 to 40 characters.';
        return;
      }
      if (!date) {
        status.textContent = 'Please choose a date.';
        return;
      }
      var walk = {
        id: Date.now() + '-' + Math.random().toString(16).slice(2),
        beach: beach,
        date: date,
        counts: {
          spiral: counts.spiral,
          clam: counts.clam,
          scallop: counts.scallop,
          limpet: counts.limpet,
          fragment: counts.fragment
        },
        total: totalShells(),
        savedAt: new Date().toISOString()
      };
      saveWalks(walks.concat([walk]));
      resetCounts();
      renderAll();
      renderWalks();
      el('save-form').reset();
      status.textContent = 'Walk saved and tray cleared.';
    });

    el('download-csv').addEventListener('click', downloadCsv);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
