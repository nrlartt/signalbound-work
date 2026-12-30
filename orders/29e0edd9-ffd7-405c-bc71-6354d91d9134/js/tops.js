(function () {
  'use strict';

  var W = window.Whirligig || {};
  var storage = W.storage || {
    get: function (key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } },
    set: function (key, value) { try { window.localStorage.setItem(key, value); return true; } catch (e) { return false; } }
  };

  var TopData = window.TopData || { tops: [], storageKeys: { tops: 'whirligig.tops' } };
  var storageKey = (TopData.storageKeys && TopData.storageKeys.tops) || 'whirligig.tops';

  var tops = [];
  var listEl = document.getElementById('tops-list');
  var emptyEl = document.getElementById('tops-empty');
  var statusEl = document.getElementById('tops-status');
  var searchEl = document.getElementById('top-search');
  var woodFilterEl = document.getElementById('wood-filter');
  var formEl = document.getElementById('add-top-form');

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function loadTops() {
    var raw = storage.get(storageKey);
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return clone(TopData.tops || []);
  }

  function saveTops() {
    var ok = storage.set(storageKey, JSON.stringify(tops));
    if (!ok && statusEl) {
      statusEl.textContent = 'Top saved for this session; browser storage is unavailable.';
      statusEl.className = 'status error';
    }
    return ok;
  }

  function filteredTops() {
    var query = (searchEl && searchEl.value || '').trim().toLowerCase();
    var wood = woodFilterEl ? woodFilterEl.value : 'all';
    return tops.filter(function (top) {
      var nameMatch = !query || String(top.name || '').toLowerCase().indexOf(query) !== -1;
      var woodMatch = wood === 'all' || top.wood === wood;
      return nameMatch && woodMatch;
    });
  }

  function render() {
    if (!listEl) return;
    var items = filteredTops();
    listEl.innerHTML = '';
    items.forEach(function (top) {
      var card = document.createElement('article');
      card.className = 'top-card';
      card.innerHTML = '<h3></h3><p class="meta"></p>';
      card.querySelector('h3').textContent = top.name;
      var meta = card.querySelector('.meta');
      var wood = document.createElement('span');
      wood.className = 'badge';
      wood.textContent = top.wood;
      var diameter = document.createElement('span');
      diameter.textContent = top.diameter + ' mm';
      var tip = document.createElement('span');
      tip.textContent = top.tip + ' tip';
      meta.appendChild(wood);
      meta.appendChild(diameter);
      meta.appendChild(tip);
      listEl.appendChild(card);
    });
    if (emptyEl) emptyEl.hidden = items.length !== 0;
    if (statusEl) {
      statusEl.textContent = 'Showing ' + items.length + ' of ' + tops.length + ' tops.';
      statusEl.className = 'status';
    }
  }

  function resetForm(form) {
    if (!form) return;
    if (typeof form.reset === 'function') {
      form.reset();
      return;
    }
    var fields = form.querySelectorAll('input, select, textarea');
    for (var i = 0; i < fields.length; i++) {
      var field = fields[i];
      if (field.type === 'checkbox' || field.type === 'radio') {
        field.checked = !!field.defaultChecked;
      } else if (field.tagName === 'SELECT') {
        var selectedIndex = 0;
        for (var j = 0; j < field.options.length; j++) {
          if (field.options[j].defaultSelected) {
            selectedIndex = j;
            break;
          }
        }
        field.selectedIndex = selectedIndex;
      } else {
        field.value = field.defaultValue || '';
      }
    }
  }

  function addTop(event) {
    event.preventDefault();
    var name = document.getElementById('top-name').value.trim();
    var wood = document.getElementById('top-wood').value;
    var diameter = Number(document.getElementById('top-diameter').value);
    var tip = document.getElementById('top-tip').value;
    if (!name || !wood || !tip || !Number.isFinite(diameter) || diameter < 1) {
      if (statusEl) {
        statusEl.textContent = 'Enter a valid name, wood, diameter, and tip.';
        statusEl.className = 'status error';
      }
      return;
    }
    tops.push({
      id: 'top-' + Date.now(),
      name: name,
      wood: wood,
      diameter: diameter,
      tip: tip
    });
    saveTops();
    resetForm(formEl);
    render();
    if (statusEl && statusEl.className.indexOf('error') === -1) {
      statusEl.textContent = 'Top added. Showing ' + filteredTops().length + ' of ' + tops.length + ' tops.';
      statusEl.className = 'status success';
    }
  }

  function init() {
    tops = loadTops();
    if (searchEl) searchEl.addEventListener('input', render);
    if (woodFilterEl) woodFilterEl.addEventListener('change', render);
    if (formEl) formEl.addEventListener('submit', addTop);
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  if (typeof module !== 'undefined' && module.exports) module.exports = { init: init };
})();
