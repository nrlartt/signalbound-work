(() => {
  if (typeof window === "undefined" || typeof document === "undefined" || typeof navigator === "undefined") return;
  const decode = (value) => typeof value === "string"
    ? value.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&#x27;", "'").replaceAll("&amp;", "&")
    : String(value ?? "");
  const fallback = (text) => {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0";
    (document.body || document.documentElement).appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, text.length);
    const copied = typeof document.execCommand === "function" && document.execCommand("copy");
    area.remove();
    if (!copied) throw new Error("Copy failed");
  };
  const nativeWrite = navigator.clipboard && typeof navigator.clipboard.writeText === "function"
    ? navigator.clipboard.writeText.bind(navigator.clipboard)
    : null;
  const writeText = async (raw) => {
    const text = decode(raw);
    if (nativeWrite) {
      try { await nativeWrite(text); return; } catch { /* fall back inside sandboxed frame */ }
    }
    fallback(text);
  };
  try {
    if (navigator.clipboard) navigator.clipboard.writeText = writeText;
    else Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  } catch { /* read-only clipboard prototype */ }
})();
(function () {
  'use strict';

  if (typeof window.MouseEvent !== 'function') {
    window.MouseEvent = function MouseEvent(type, params) {
      var evt;
      try {
        evt = new window.Event(type, params || {});
      } catch (e) {
        evt = document.createEvent('Event');
        evt.initEvent(type, !!(params && params.bubbles), !!(params && params.cancelable));
      }
      return evt;
    };
  }

  function byId(id) { return document.getElementById(id); }

  function safeStorageGet(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }
  function safeStorageSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }
  function safeStorageRemove(key) {
    try { localStorage.removeItem(key); return true; } catch (e) { return false; }
  }

  function status(target, text, kind) {
    var el = typeof target === 'string' ? byId(target) : target;
    if (!el) return false;
    el.textContent = text == null ? '' : String(text);
    el.classList.remove('error', 'empty', 'loading');
    if (kind) el.classList.add(kind);
    return true;
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function resetForm(formOrId) {
    var form = typeof formOrId === 'string' ? byId(formOrId) : formOrId;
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
        for (var j = 0; j < field.options.length; j++) {
          field.options[j].selected = !!field.options[j].defaultSelected;
        }
        if (field.selectedIndex < 0 && field.options.length > 0) field.selectedIndex = 0;
      } else {
        field.value = field.defaultValue || '';
      }
    }
  }

  function getPools() {
    var saved = safeStorageGet('steamhollow-pools');
    if (Array.isArray(saved)) return saved;
    if (window.SpringData && Array.isArray(window.SpringData.pools)) return window.SpringData.pools;
    return [];
  }

  function getChecks() {
    var saved = safeStorageGet('steamhollow-checks');
    return Array.isArray(saved) ? saved : [];
  }

  window.Steamhollow = window.Steamhollow || {};
  window.Steamhollow.storage = {
    get: safeStorageGet,
    set: safeStorageSet,
    remove: safeStorageRemove
  };
  window.Steamhollow.status = status;
  window.Steamhollow.copy = copy;
  window.Steamhollow.resetForm = resetForm;
  window.Steamhollow.getPools = getPools;
  window.Steamhollow.getChecks = getChecks;

  var CHECKLIST_KEY = 'steamhollow-checklist';
  var checklistItems = [
    'Swimsuit or towel',
    'Water bottle',
    'Sandals',
    'Hair tie',
    'Quiet voice'
  ];

  function renderChecklist() {
    var list = byId('packing-checklist');
    if (!list) return;
    var saved = safeStorageGet(CHECKLIST_KEY) || {};
    list.innerHTML = '';
    checklistItems.forEach(function (item, index) {
      var li = document.createElement('li');
      li.className = 'checklist-item';
      var label = document.createElement('label');
      var input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = !!saved[index];
      input.addEventListener('change', function () {
        saved[index] = input.checked;
        safeStorageSet(CHECKLIST_KEY, saved);
      });
      label.appendChild(input);
      label.appendChild(document.createTextNode(' ' + item));
      li.appendChild(label);
      list.appendChild(li);
    });
  }

  function setupGuideSearch() {
    var input = byId('guide-search');
    if (!input) return;
    input.addEventListener('input', function () {
      var query = input.value.trim().toLowerCase();
      document.querySelectorAll('[data-guide-topic]').forEach(function (node) {
        var text = (node.textContent || '').toLowerCase();
        node.hidden = query !== '' && text.indexOf(query) === -1;
      });
    });
  }

  function exportPools() {
    var data = getPools();
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'steamhollow-pools.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function setupExport() {
    var button = byId('export-pools');
    if (button) button.addEventListener('click', exportPools);
  }

  function setupIndex() {
    var count = byId('open-pool-count');
    var pools = getPools();
    if (count) {
      count.textContent = String(pools.filter(function (pool) { return !!pool.open; }).length);
    }

    var latest = byId('latest-readings');
    if (!latest) return;
    var checks = getChecks().slice().sort(function (a, b) {
      return (String(b.date || '') + 'T' + String(b.time || '')).localeCompare(String(a.date || '') + 'T' + String(a.time || ''));
    }).slice(0, 3);

    latest.innerHTML = '';
    if (checks.length === 0) {
      latest.textContent = 'No readings recorded yet.';
      return;
    }

    checks.forEach(function (check) {
      var pool = pools.filter(function (p) { return p && p.id === check.pool; })[0];
      var item = document.createElement('article');
      item.className = 'reading-item';

      var title = document.createElement('h3');
      title.textContent = pool ? pool.name : (check.pool || 'Unknown pool');

      var meta = document.createElement('p');
      meta.textContent = String(check.date || '') + ' ' + String(check.time || '') + ' · ' + String(check.temperature) + '°C · pH ' + String(check.ph);

      item.appendChild(title);
      item.appendChild(meta);
      latest.appendChild(item);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderChecklist();
    setupGuideSearch();
    setupExport();
    setupIndex();
  });
})();
