(function () {
  'use strict';
  var BOOKMARKS_KEY = 'waypoint-bookmarks';
  function $(id) { return document.getElementById(id); }
  function money(n) { return '$' + Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 }); }
  function pct(n) { return (Number(n || 0) >= 0 ? '+' : '') + Number(n || 0).toFixed(2) + '%'; }

  function initIndex() {
    var list = $('protocol-list');
    if (!list) return;
    var loading = $('loading');
    var errorBanner = $('error-banner');
    var offline = $('offline-notice');
    var empty = $('empty-state');
    var bookmarksEl = $('bookmarks');
    var protocols = [];
    var bookmarks = [];
    try { bookmarks = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || '[]'); } catch (e) { bookmarks = []; }

    function saveBookmarks() { localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks)); }
    function renderBookmarks() {
      bookmarksEl.innerHTML = bookmarks.length ? bookmarks.map(function (b) { return '<span class="bookmark">' + b + '</span>'; }).join('') : '<p>No bookmarked protocols yet.</p>';
    }
    function filtered() {
      var q = ($('search').value || '').toLowerCase();
      var cat = $('category').value;
      var chain = $('chain').value;
      var sort = $('sort').value;
      var rows = protocols.filter(function (p) {
        return (!q || (p.name || '').toLowerCase().includes(q)) &&
          (cat === 'all' || p.category === cat) &&
          (chain === 'all' || (p.chains || []).includes(chain));
      });
      rows.sort(function (a, b) {
        if (sort === 'name') return String(a.name).localeCompare(String(b.name));
        if (sort === 'change24h') return Number(b.change_1d || 0) - Number(a.change_1d || 0);
        return Number(b.tvl || 0) - Number(a.tvl || 0);
      });
      return rows;
    }
    function render() {
      var rows = filtered();
      empty.hidden = rows.length !== 0;
      list.innerHTML = rows.map(function (p) {
        var saved = bookmarks.indexOf(p.name) >= 0;
        return '<article class="protocol-card"><h3>' + p.name + '</h3><p>' + (p.category || '') + ' · ' + (p.chains || []).join(', ') + '</p><p>TVL: ' + money(p.tvl) + '</p><p>24h: ' + pct(p.change_1d) + '</p><button type="button" data-bookmark="' + p.name + '">' + (saved ? 'Bookmarked' : 'Bookmark') + '</button></article>';
      }).join('');
      list.querySelectorAll('[data-bookmark]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var name = btn.getAttribute('data-bookmark');
          if (bookmarks.indexOf(name) >= 0) bookmarks = bookmarks.filter(function (x) { return x !== name; });
          else bookmarks.push(name);
          saveBookmarks();
          renderBookmarks();
          render();
        });
      });
    }
    function load() {
      loading.hidden = false;
      errorBanner.hidden = true;
      if (!navigator.onLine) offline.hidden = false;
      fetch('https://api.llama.fi/protocols')
        .then(function (r) { if (!r.ok) throw new Error('bad response'); return r.json(); })
        .then(function (data) {
          protocols = Array.isArray(data) ? data : [];
          loading.hidden = true;
          render();
          renderBookmarks();
        })
        .catch(function () {
          loading.hidden = true;
          errorBanner.hidden = false;
        });
    }
    ['search', 'category', 'chain', 'sort'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', render);
      if (el) el.addEventListener('change', render);
    });
    var retry = $('retry');
    if (retry) retry.addEventListener('click', load);
    renderBookmarks();
    load();
  }

  function initCompare() {
    var select = $('protocol-select');
    if (!select) return;
    var status = $('compare-status');
    var error = $('compare-error');
    var empty = $('compare-empty');
    var body = $('comparison-body');
    var chart = $('tvl-chart');
    var protocols = [];
    function load() {
      fetch('https://api.llama.fi/protocols')
        .then(function (r) { if (!r.ok) throw new Error('bad response'); return r.json(); })
        .then(function (data) {
          protocols = Array.isArray(data) ? data : [];
          select.innerHTML = protocols.map(function (p) { return '<option value="' + p.name + '">' + p.name + '</option>'; }).join('');
          if (!protocols.length) empty.hidden = false;
        })
        .catch(function () { error.hidden = false; });
    }
    function compare() {
      var chosen = Array.from(select.selectedOptions).slice(0, 3).map(function (o) { return protocols.find(function (p) { return p.name === o.value; }); }).filter(Boolean);
      if (!chosen.length) { status.textContent = 'Select at least one protocol.'; return; }
      status.textContent = 'Comparing ' + chosen.map(function (p) { return p.name; }).join(', ') + '.';
      body.innerHTML = ['Name', 'Category', 'TVL', '24h change', 'Chains'].map(function (metric) {
        return '<tr><th scope="row">' + metric + '</th>' + chosen.map(function (p) {
          var value = metric === 'Name' ? p.name : metric === 'Category' ? p.category : metric === 'TVL' ? money(p.tvl) : metric === '24h change' ? pct(p.change_1d) : (p.chains || []).join(', ');
          return '<td>' + value + '</td>';
        }).join('') + '</tr>';
      }).join('');
      var max = Math.max.apply(null, chosen.map(function (p) { return Number(p.tvl || 0); }));
      chart.innerHTML = chosen.map(function (p, i) {
        var width = max ? (Number(p.tvl || 0) / max) * 560 : 0;
        return '<rect x="20" y="' + (30 + i * 60) + '" width="' + width + '" height="32" fill="#1f6f78"></rect><text x="20" y="' + (24 + i * 60) + '" font-size="12" fill="#172126">' + p.name + '</text>';
      }).join('');
    }
    $('compare').addEventListener('click', compare);
    $('clear-selection').addEventListener('click', function () { select.selectedIndex = -1; body.innerHTML = ''; chart.innerHTML = ''; status.textContent = 'Selection cleared.'; });
    var retry = $('retry-compare');
    if (retry) retry.addEventListener('click', load);
    load();
  }

  function initFaq() {
    var list = $('faq-list');
    if (!list) return;
    var terms = [
      { q: 'TVL', a: 'Total Value Locked is the value of assets deposited in a protocol.' },
      { q: 'Bridge', a: 'A bridge moves assets between blockchains.' },
      { q: 'Slippage', a: 'The difference between expected and executed price.' },
      { q: 'Fee (bps)', a: 'Basis points charged on a transaction.' }
    ];
    function render() {
      var q = ($('faq-search').value || '').toLowerCase();
      var rows = terms.filter(function (t) { return !q || t.q.toLowerCase().includes(q) || t.a.toLowerCase().includes(q); });
      list.innerHTML = rows.map(function (t) { return '<details class="faq-item"><summary>' + t.q + '</summary><p>' + t.a + '</p></details>'; }).join('');
      $('faq-empty').hidden = rows.length !== 0;
      list.querySelectorAll('details.faq-item summary').forEach(function (summary) {
        summary.addEventListener('click', function (e) {
          e.preventDefault();
          var details = summary.parentNode;
          if (details && details.tagName && details.tagName.toLowerCase() === 'details') {
            details.open = !details.open;
          }
        });
      });
    }
    $('faq-search').addEventListener('input', render);
    render();
    var form = $('calc-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var amount = Number($('amount').value);
      var fee = Number($('fee-bps').value);
      var slip = Number($('slippage-bps').value);
      var error = $('calc-error');
      var result = $('calc-result');
      if (!isFinite(amount) || amount < 0 || !isFinite(fee) || fee < 0 || !isFinite(slip) || slip < 0) {
        error.hidden = false;
        result.textContent = 'Invalid input.';
        return;
      }
      error.hidden = true;
      var totalBps = fee + slip;
      var received = amount * (1 - totalBps / 10000);
      result.textContent = 'Estimated received: ' + received.toFixed(2) + ' (cost ' + (amount - received).toFixed(2) + ')';
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initIndex();
    initCompare();
    initFaq();
  });
})();
