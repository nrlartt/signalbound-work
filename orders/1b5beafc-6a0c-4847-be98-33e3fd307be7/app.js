(function () {
  'use strict';
  const RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
  const CONTRACT = '0x42C7AA601eC0Cc1c5D8FB71536b95e3Da76de9b0';
  const SEL = {
    readingCount: '0x5c87450d',
    getReading: '0x8c8f0e4a',
    networkCoordinator: '0x5ced984f',
    totalSunshine: '0xe862a2d8',
    lastDay: '0xd006aa86'
  };

  function word(value) { return BigInt(value).toString(16).padStart(64, '0'); }
  function encUint(value) { return word(value); }
  function strip0x(value) { return String(value || '').replace(/^0x/i, ''); }

  function rpcCall(data) {
    return fetch(RPC, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: CONTRACT, data: data }, 'latest'] })
    }).then(function (response) {
      if (!response.ok) throw new Error('rpc-http');
      return response.json();
    }).then(function (json) {
      if (json.error) throw new Error(json.error.message || 'rpc-error');
      return json.result;
    });
  }

  function decodeUint(result, start) {
    let h = strip0x(result);
    return BigInt('0x' + h.slice(start, start + 64));
  }

  function decodeReading(result) {
    let h = strip0x(result);
    return {
      stationId: Number(BigInt('0x' + h.slice(0, 64))),
      day: Number(BigInt('0x' + h.slice(64, 128))),
      sunshineTenths: Number(BigInt('0x' + h.slice(128, 192))),
      cloudOktas: Number(BigInt('0x' + h.slice(192, 256))),
      flagged: BigInt('0x' + h.slice(256, 320)) !== 0n
    };
  }

  function showState(loading, empty, error) {
    const loadingEl = document.getElementById('loading-state');
    const emptyEl = document.getElementById('empty-state');
    const errorEl = document.getElementById('error-state');
    if (loadingEl) loadingEl.hidden = !loading;
    if (emptyEl) emptyEl.hidden = !empty;
    if (errorEl) errorEl.hidden = !error;
  }

  function setStatus(text) {
    const status = document.getElementById('read-status');
    if (status) status.textContent = text;
  }

  function renderChart(readings) {
    const chart = document.getElementById('sunshine-chart');
    if (!chart) return;
    if (!readings.length) {
      chart.innerHTML = '';
      return;
    }
    const width = 640;
    const height = 220;
    const max = Math.max.apply(null, readings.map(function (r) { return r.sunshineTenths; }).concat([1]));
    const barWidth = Math.max(8, Math.floor(width / readings.length) - 6);
    let svg = '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Daily sunshine hours">';
    readings.forEach(function (r, i) {
      const h = Math.round((r.sunshineTenths / max) * (height - 40));
      const x = 20 + i * (barWidth + 6);
      const y = height - 20 - h;
      const fill = r.flagged ? '#9ca3af' : '#d97706';
      svg += '<rect x="' + x + '" y="' + y + '" width="' + barWidth + '" height="' + h + '" fill="' + fill + '" rx="3"></rect>';
      svg += '<text x="' + (x + barWidth / 2) + '" y="' + (height - 4) + '" text-anchor="middle" font-size="10">' + r.day + '</text>';
    });
    svg += '</svg>';
    chart.innerHTML = svg;
  }

  function renderList(readings) {
    const list = document.getElementById('readings-list');
    if (!list) return;
    list.innerHTML = '';
    readings.forEach(function (r) {
      const li = document.createElement('li');
      if (r.flagged) li.className = 'flagged';
      li.textContent = 'Day ' + r.day + ' - ' + (r.sunshineTenths / 10).toFixed(1) + ' h - ' + r.cloudOktas + ' oktas' + (r.flagged ? ' (flagged)' : '');
      list.appendChild(li);
    });
  }

  let currentStation = 1;

  function loadStation(stationId) {
    currentStation = stationId;
    showState(true, false, false);
    setStatus('Loading station ' + stationId + '...');
    const countData = SEL.readingCount + encUint(stationId);
    rpcCall(countData).then(function (countResult) {
      const count = Number(decodeUint(countResult, 0));
      if (count === 0) {
        renderChart([]);
        renderList([]);
        showState(false, true, false);
        setStatus('No readings for station ' + stationId);
        return;
      }
      const reads = [];
      for (let i = 0; i < count; i += 1) {
        const idx = i;
        reads.push(rpcCall(SEL.getReading + encUint(stationId) + encUint(idx)).then(function (result) {
          return decodeReading(result);
        }));
      }
      return Promise.all(reads).then(function (items) {
        renderChart(items);
        renderList(items);
        showState(false, false, false);
        setStatus(count + ' reading(s) for station ' + stationId);
      });
    }).catch(function () {
      renderChart([]);
      renderList([]);
      showState(false, false, true);
      setStatus('Failed to load station readings. Check the connection and try again.');
    });
  }

  function populateStations() {
    let select = document.getElementById('station-select');
    if (!select) return;
    if (select.options.length) return;
    for (let i = 1; i <= 10; i += 1) {
      const option = document.createElement('option');
      option.value = String(i);
      option.textContent = 'Station ' + i;
      select.appendChild(option);
    }
    select.value = '1';
  }

  function connectWallet() {
    const button = document.getElementById('connect-wallet');
    if (!button) return;
    button.addEventListener('click', function () {
      if (!window.ethereum || typeof window.ethereum.request !== 'function') {
        let account = document.getElementById('account');
        if (account) account.textContent = 'No wallet provider found';
        return;
      }
      window.ethereum.request({ method: 'eth_requestAccounts', params: [] }).then(function (accounts) {
        let account = document.getElementById('account');
        if (account) account.textContent = (accounts && accounts[0]) ? accounts[0] : 'Not connected';
      }).catch(function () {
        const account = document.getElementById('account');
        if (account) account.textContent = 'Connection failed';
      });
    });
  }

  function init() {
    populateStations();
    connectWallet();
    const select = document.getElementById('station-select');
    if (select) {
      select.addEventListener('change', function () {
        loadStation(Number(select.value));
      });
    }
    const retry = document.getElementById('retry-readings');
    if (retry) {
      retry.addEventListener('click', function () {
        loadStation(currentStation);
      });
    }
    loadStation(1);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
