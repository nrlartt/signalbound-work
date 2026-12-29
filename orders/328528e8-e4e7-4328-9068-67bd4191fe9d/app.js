(function () {
  'use strict';

  var STORAGE = {
    packets: 'seedlot.packets',
    tests: 'seedlot.tests',
    loans: 'seedlot.loans'
  };

  function readStorage(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  var seed = window.SeedData || { packets: [], tests: [], loans: [] };
  var packets = readStorage(STORAGE.packets, seed.packets || []);
  var tests = readStorage(STORAGE.tests, seed.tests || []);
  var loans = readStorage(STORAGE.loans, seed.loans || []);

  function packetById(id) {
    return packets.filter(function (packet) { return packet.id === id; })[0] || null;
  }

  function setStatus(id, message, type) {
    var node = document.getElementById(id);
    if (!node) return;
    node.textContent = message;
    node.className = 'status-region' + (type ? ' ' + type : '');
  }

  function escapeText(value) {
    return String(value === null || value === undefined ? '' : value);
  }

  function todayString() {
    return new Date().toISOString().slice(0, 10);
  }

  function isOverdue(loan) {
    return !loan.returned && String(loan.dueDate || '') < todayString();
  }

  function renderIndex() {
    var stored = packets.filter(function (packet) { return packet.status === 'Stored'; }).length;
    var low = packets.filter(function (packet) { return packet.status === 'Low'; }).length;
    var open = loans.filter(function (loan) { return !loan.returned; }).length;
    var storedNode = document.getElementById('packets-stored');
    var lowNode = document.getElementById('low-packets');
    var openNode = document.getElementById('open-loans');
    if (storedNode) storedNode.textContent = String(stored);
    if (lowNode) lowNode.textContent = String(low);
    if (openNode) openNode.textContent = String(open);
    setStatus('status-region', 'Bank overview loaded from browser storage.', 'success');
  }

  function renderPackets() {
    var list = document.getElementById('packet-list');
    if (!list) return;
    var crop = (document.getElementById('crop-filter') || {}).value || 'all';
    var search = ((document.getElementById('packet-search') || {}).value || '').trim().toLowerCase();
    var filtered = packets.filter(function (packet) {
      if (crop !== 'all' && packet.crop !== crop) return false;
      if (search && String(packet.name || '').toLowerCase().indexOf(search) === -1) return false;
      return true;
    });

    list.innerHTML = '';
    if (!filtered.length) {
      var empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = 'No packets match the current filters.';
      list.appendChild(empty);
      setStatus('packet-status', 'No packets match the current filters.', '');
      return;
    }

    filtered.forEach(function (packet) {
      var card = document.createElement('article');
      card.className = 'card packet-card';
      card.innerHTML =
        '<div class="packet-name"></div>' +
        '<div class="packet-meta"></div>' +
        '<div class="toolbar"></div>';
      card.querySelector('.packet-name').textContent = escapeText(packet.name);
      var meta = card.querySelector('.packet-meta');
      meta.innerHTML = '<span></span><span></span><span class="badge"></span>';
      meta.children[0].textContent = 'ID: ' + escapeText(packet.id);
      meta.children[1].textContent = escapeText(packet.crop) + ' - ' + escapeText(packet.grams) + ' g';
      var badge = meta.querySelector('.badge');
      badge.textContent = escapeText(packet.status);
      badge.className = 'badge ' + String(packet.status || '').toLowerCase();

      var toolbar = card.querySelector('.toolbar');
      var field = document.createElement('div');
      field.className = 'field';
      var label = document.createElement('label');
      label.textContent = 'Status';
      var select = document.createElement('select');
      select.setAttribute('data-status-select', packet.id);
      ['Stored', 'Low', 'Reserved'].forEach(function (status) {
        var option = document.createElement('option');
        option.value = status;
        option.textContent = status;
        if (status === packet.status) option.selected = true;
        select.appendChild(option);
      });
      field.appendChild(label);
      field.appendChild(select);
      toolbar.appendChild(field);

      var button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('data-action', 'update-status');
      button.setAttribute('data-id', packet.id);
      button.textContent = 'Update status';
      toolbar.appendChild(button);
      list.appendChild(card);
    });
    setStatus('packet-status', filtered.length + ' packet(s) shown.', 'success');
  }

  function populatePacketSelect(selectId) {
    var select = document.getElementById(selectId);
    if (!select) return;
    var current = select.value;
    select.innerHTML = '';
    packets.forEach(function (packet) {
      var option = document.createElement('option');
      option.value = packet.id;
      option.textContent = packet.id + ' - ' + packet.name;
      select.appendChild(option);
    });
    if (current) select.value = current;
  }

  function renderTests() {
    var tbody = document.getElementById('test-list');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!tests.length) {
      var row = document.createElement('tr');
      var cell = document.createElement('td');
      cell.colSpan = 6;
      cell.className = 'empty-state';
      cell.textContent = 'No germination tests recorded yet.';
      row.appendChild(cell);
      tbody.appendChild(row);
      setStatus('test-status', 'No germination tests recorded yet.', '');
      return;
    }

    tests.slice().reverse().forEach(function (test) {
      var packet = packetById(test.packetId);
      var percent = test.sown > 0 ? Math.round((test.germinated / test.sown) * 100) : 0;
      var row = document.createElement('tr');
      row.innerHTML =
        '<td></td><td></td><td></td><td></td><td></td><td></td>';
      row.children[0].textContent = escapeText(test.id);
      row.children[1].textContent = packet ? escapeText(packet.name) : escapeText(test.packetId);
      row.children[2].textContent = escapeText(test.germinated) + ' / ' + escapeText(test.sown);
      row.children[3].textContent = percent + '%';
      row.children[4].textContent = escapeText(test.date);
      var result = row.children[5];
      if (percent < 70) {
        var badge = document.createElement('span');
        badge.className = 'badge low-germination';
        badge.textContent = 'Low germination';
        result.appendChild(badge);
      } else {
        result.textContent = 'Acceptable';
      }
      tbody.appendChild(row);
    });
    setStatus('test-status', tests.length + ' germination test(s) recorded.', 'success');
  }

  function renderLoans() {
    var tbody = document.getElementById('loan-list');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!loans.length) {
      var row = document.createElement('tr');
      var cell = document.createElement('td');
      cell.colSpan = 6;
      cell.className = 'empty-state';
      cell.textContent = 'No grower loans recorded yet.';
      row.appendChild(cell);
      tbody.appendChild(row);
      setStatus('loan-status', 'No grower loans recorded yet.', '');
      renderLoanChart();
      return;
    }

    loans.slice().reverse().forEach(function (loan) {
      var packet = packetById(loan.packetId);
      var row = document.createElement('tr');
      row.innerHTML = '<td></td><td></td><td></td><td></td><td></td><td></td>';
      row.children[0].textContent = escapeText(loan.id);
      row.children[1].textContent = packet ? escapeText(packet.name) : escapeText(loan.packetId);
      row.children[2].textContent = escapeText(loan.grower);
      row.children[3].textContent = escapeText(loan.dueDate);
      var statusCell = row.children[4];
      if (loan.returned) {
        statusCell.textContent = 'Returned';
      } else if (isOverdue(loan)) {
        var badge = document.createElement('span');
        badge.className = 'badge overdue';
        badge.textContent = 'Overdue';
        statusCell.appendChild(badge);
      } else {
        statusCell.textContent = 'Open';
      }
      var actionCell = row.children[5];
      if (!loan.returned) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'secondary';
        button.setAttribute('data-action', 'return-loan');
        button.setAttribute('data-id', loan.id);
        button.textContent = 'Mark returned';
        actionCell.appendChild(button);
      } else {
        actionCell.textContent = 'Complete';
      }
      tbody.appendChild(row);
    });
    var open = loans.filter(function (loan) { return !loan.returned; }).length;
    setStatus('loan-status', loans.length + ' loan(s), ' + open + ' open.', 'success');
    renderLoanChart();
  }

  function renderLoanChart() {
    var svg = document.getElementById('loan-chart');
    if (!svg) return;
    Array.prototype.slice.call(svg.querySelectorAll('.dynamic-bar')).forEach(function (node) {
      node.parentNode.removeChild(node);
    });
    var counts = {};
    loans.forEach(function (loan) {
      var packet = packetById(loan.packetId);
      var crop = packet ? packet.crop : 'Unknown';
      counts[crop] = (counts[crop] || 0) + 1;
    });
    var crops = Object.keys(counts).sort();
    var max = crops.reduce(function (highest, crop) {
      return Math.max(highest, counts[crop]);
    }, 1);
    var startX = 70;
    var width = 70;
    var gap = 25;
    crops.forEach(function (crop, index) {
      var count = counts[crop];
      var height = Math.max(8, Math.round((count / max) * 150));
      var x = startX + index * (width + gap);
      var y = 220 - height;

      var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('class', 'chart-bar dynamic-bar');
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', String(y));
      rect.setAttribute('width', String(width));
      rect.setAttribute('height', String(height));
      svg.appendChild(rect);

      var label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('class', 'chart-label dynamic-bar');
      label.setAttribute('x', String(x + width / 2));
      label.setAttribute('y', '238');
      label.setAttribute('text-anchor', 'middle');
      label.textContent = crop + ' (' + count + ')';
      svg.appendChild(label);
    });
  }

  function handleUpdateStatus(button) {
    var id = button.getAttribute('data-id');
    var select = document.querySelector('[data-status-select="' + id + '"]');
    var packet = packetById(id);
    if (!packet || !select) return;
    packet.status = select.value;
    if (writeStorage(STORAGE.packets, packets)) {
      setStatus('packet-status', 'Status updated for ' + packet.name + '.', 'success');
      renderPackets();
    } else {
      setStatus('packet-status', 'Could not save packet status.', 'error');
    }
  }

  function handleReturnLoan(button) {
    var id = button.getAttribute('data-id');
    var loan = loans.filter(function (item) { return item.id === id; })[0];
    if (!loan) return;
    loan.returned = true;
    if (writeStorage(STORAGE.loans, loans)) {
      setStatus('loan-status', 'Loan marked returned.', 'success');
      renderLoans();
    } else {
      setStatus('loan-status', 'Could not save loan update.', 'error');
      loan.returned = false;
    }
  }

  document.addEventListener('click', function (event) {
    var button = event.target && event.target.closest ? event.target.closest('[data-action]') : null;
    if (!button) return;
    var action = button.getAttribute('data-action');
    if (action === 'update-status') handleUpdateStatus(button);
    if (action === 'return-loan') handleReturnLoan(button);
  });

  var page = document.body ? document.body.dataset.page : '';

  if (page === 'index') {
    renderIndex();
  }

  if (page === 'packets') {
    var searchInput = document.getElementById('packet-search');
    var cropFilter = document.getElementById('crop-filter');
    if (searchInput) searchInput.addEventListener('input', renderPackets);
    if (cropFilter) cropFilter.addEventListener('change', renderPackets);
    renderPackets();
  }

  if (page === 'tests') {
    populatePacketSelect('test-packet');
    var testForm = document.getElementById('test-form');
    if (testForm) {
      testForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var packetId = (document.getElementById('test-packet') || {}).value;
        var sown = Number((document.getElementById('test-sown') || {}).value);
        var germinated = Number((document.getElementById('test-germinated') || {}).value);
        var date = (document.getElementById('test-date') || {}).value;
        if (!packetId || !date || !Number.isInteger(sown) || sown < 5 || sown > 100 || !Number.isInteger(germinated) || germinated < 0) {
          setStatus('test-status', 'Enter valid test values.', 'error');
          return;
        }
        if (germinated > sown) {
          setStatus('test-status', 'Germinated cannot exceed sown.', 'error');
          return;
        }
        tests.push({
          id: 'T' + Date.now(),
          packetId: packetId,
          germinated: germinated,
          sown: sown,
          date: date
        });
        if (writeStorage(STORAGE.tests, tests)) {
          testForm.reset();
          populatePacketSelect('test-packet');
          renderTests();
          setStatus('test-status', 'Germination test recorded.', 'success');
        } else {
          tests.pop();
          setStatus('test-status', 'Could not save germination test.', 'error');
        }
      });
    }
    renderTests();
  }

  if (page === 'loans') {
    populatePacketSelect('loan-packet');
    var loanForm = document.getElementById('loan-form');
    if (loanForm) {
      loanForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var grower = ((document.getElementById('loan-grower') || {}).value || '').trim();
        var packetId = (document.getElementById('loan-packet') || {}).value;
        var dueDate = (document.getElementById('loan-due') || {}).value;
        if (grower.length < 2 || grower.length > 40) {
          setStatus('loan-status', 'Enter a grower name.', 'error');
          return;
        }
        if (!packetId || !dueDate) {
          setStatus('loan-status', 'Enter a packet and due date.', 'error');
          return;
        }
        var packet = packetById(packetId);
        if (packet && packet.status === 'Reserved') {
          setStatus('loan-status', 'Reserved packet cannot be lent.', 'error');
          return;
        }
        var alreadyOnLoan = loans.some(function (loan) {
          return loan.packetId === packetId && !loan.returned;
        });
        if (alreadyOnLoan) {
          setStatus('loan-status', 'Packet already on loan.', 'error');
          return;
        }
        loans.push({
          id: 'L' + Date.now(),
          packetId: packetId,
          grower: grower,
          dueDate: dueDate,
          returned: false
        });
        if (writeStorage(STORAGE.loans, loans)) {
          loanForm.reset();
          populatePacketSelect('loan-packet');
          renderLoans();
          setStatus('loan-status', 'Loan recorded.', 'success');
        } else {
          loans.pop();
          setStatus('loan-status', 'Could not save loan.', 'error');
        }
      });
    }
    renderLoans();
  }
})();