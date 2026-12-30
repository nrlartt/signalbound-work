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

  var Whirligig = {
    storage: {
      get: function (key) {
        try { return window.localStorage.getItem(key); } catch (e) { return null; }
      },
      set: function (key, value) {
        try { window.localStorage.setItem(key, value); return true; } catch (e) { return false; }
      },
      remove: function (key) {
        try { window.localStorage.removeItem(key); return true; } catch (e) { return false; }
      }
    },
    focus: {
      move: function (selector) {
        var node = document.querySelector(selector);
        if (node && typeof node.focus === 'function') node.focus();
        return node;
      }
    },
    nav: {
      highlight: function () {
        var page = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
        var links = document.querySelectorAll('nav a[href]');
        for (var i = 0; i < links.length; i++) {
          var href = (links[i].getAttribute('href') || '').toLowerCase();
          if (href === page) links[i].setAttribute('aria-current', 'page');
          else links[i].removeAttribute('aria-current');
        }
      }
    },
    checklist: {
      init: function (rootSelector) {
        var root = document.querySelector(rootSelector || '[data-checklist]');
        if (!root) return;
        var key = (window.TopData && window.TopData.storageKeys && window.TopData.storageKeys.guide) || 'whirligig.guide';
        var saved = {};
        try { saved = JSON.parse(Whirligig.storage.get(key) || '{}') || {}; } catch (e) { saved = {}; }
        var boxes = root.querySelectorAll('input[type="checkbox"][data-check]');
        for (var i = 0; i < boxes.length; i++) {
          var id = boxes[i].getAttribute('data-check');
          if (Object.prototype.hasOwnProperty.call(saved, id)) boxes[i].checked = !!saved[id];
          boxes[i].addEventListener('change', function () {
            var next = {};
            for (var j = 0; j < boxes.length; j++) next[boxes[j].getAttribute('data-check')] = boxes[j].checked;
            Whirligig.storage.set(key, JSON.stringify(next));
          });
        }
      }
    },
    exportRecords: function () {
      var keys = (window.TopData && window.TopData.storageKeys) || {};
      var data = {};
      Object.keys(keys).forEach(function (name) {
        var raw = Whirligig.storage.get(keys[name]);
        try { data[name] = raw ? JSON.parse(raw) : null; } catch (e) { data[name] = raw; }
      });
      var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'whirligig-records.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  window.Whirligig = Whirligig;

  function init() {
    Whirligig.nav.highlight();
    Whirligig.checklist.init('[data-checklist]');
    var exportButton = document.getElementById('export-records');
    if (exportButton) exportButton.addEventListener('click', Whirligig.exportRecords);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  if (typeof module !== 'undefined' && module.exports) module.exports = Whirligig;
})();
