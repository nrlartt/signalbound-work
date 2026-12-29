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

  var BrassData = window.BrassData || {};
  var keys = (BrassData.storageKeys || {
    scopes: 'brasswell.scopes',
    alignments: 'brasswell.alignments',
    workshopChecklist: 'brasswell.workshopChecklist'
  });

  function storageAvailable() {
    try {
      var testKey = '__brasswell_storage_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch (error) {
      return false;
    }
  }

  function readJson(key, fallback) {
    if (!storageAvailable()) return fallback;
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    if (!storageAvailable()) return false;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function setStatus(message, type) {
    var region = document.getElementById('status');
    if (!region) return;
    region.textContent = message;
    region.classList.remove('error', 'success');
    if (type) region.classList.add(type);
  }

  function checklistItems() {
    return Array.prototype.slice.call(document.querySelectorAll('input[type="checkbox"][data-checklist], .checklist-item input[type="checkbox"], #workshop-checklist input[type="checkbox"]'));
  }

  function loadChecklist() {
    var saved = readJson(keys.workshopChecklist, {});
    checklistItems().forEach(function (checkbox) {
      var id = checkbox.id || checkbox.getAttribute('data-checklist') || checkbox.name;
      if (id && Object.prototype.hasOwnProperty.call(saved, id)) {
        checkbox.checked = Boolean(saved[id]);
      }
    });
  }

  function saveChecklist() {
    var state = {};
    checklistItems().forEach(function (checkbox) {
      var id = checkbox.id || checkbox.getAttribute('data-checklist') || checkbox.name;
      if (id) state[id] = checkbox.checked;
    });
    if (!writeJson(keys.workshopChecklist, state)) {
      setStatus('Checklist could not be saved locally.', 'error');
    }
  }

  function exportRecords() {
    var records = {
      scopes: readJson(keys.scopes, []),
      alignments: readJson(keys.alignments, []),
      workshopChecklist: readJson(keys.workshopChecklist, {}),
      exportedAt: new Date().toISOString()
    };
    try {
      var blob = new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = 'brasswell-records.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setStatus('Guild records exported as JSON.', 'success');
    } catch (error) {
      setStatus('Guild records could not be exported.', 'error');
    }
  }

  function bindExportButtons() {
    var selectors = ['#export-records', '[data-action="export-records"]', '.export-records'];
    selectors.forEach(function (selector) {
      document.querySelectorAll(selector).forEach(function (button) {
        button.addEventListener('click', exportRecords);
      });
    });
  }

  function showRecentAlignment() {
    var el = document.getElementById('recent-alignment');
    if (!el) return;
    var alignments = readJson(keys.alignments, []);
    var scopes = readJson(keys.scopes, Array.isArray(BrassData.sampleScopes) ? BrassData.sampleScopes.slice() : []);
    if (!Array.isArray(alignments) || alignments.length === 0) {
      el.textContent = 'No alignment sessions recorded yet. Visit Alignment to record the first session.';
      return;
    }
    var names = {};
    if (Array.isArray(scopes)) {
      scopes.forEach(function (scope) {
        if (scope && scope.id) names[scope.id] = scope.name || 'Unnamed periscope';
      });
    }
    var recent = alignments.slice(-3).reverse();
    var parts = recent.map(function (session) {
      var name = names[session.scopeId] || 'Unknown periscope';
      var status = session.status || 'recorded';
      var date = session.date || 'undated';
      return name + ': ' + status + ' (' + date + ')';
    });
    el.textContent = 'Recent sessions: ' + parts.join('; ') + '.';
  }

  function init() {
    loadChecklist();
    checklistItems().forEach(function (checkbox) {
      checkbox.addEventListener('change', saveChecklist);
    });
    bindExportButtons();
    showRecentAlignment();
  }

  window.Brasswell = {
    storageKeys: keys,
    readJson: readJson,
    writeJson: writeJson,
    storageAvailable: storageAvailable,
    setStatus: setStatus,
    exportRecords: exportRecords,
    init: init
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = window.Brasswell;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
