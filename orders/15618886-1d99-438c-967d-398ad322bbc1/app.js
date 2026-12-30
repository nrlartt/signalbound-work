(function () {
  'use strict';

  const CONTRACT_ADDRESS = '0xA7F53A97C4338D29E1a457786bAc2fFE3B843c52';
  const RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  const PARTICLE_NAMES = { 1: 'Alpha', 2: 'Beta', 3: 'Muon', 4: 'Cosmic shower' };

  const word = (value) => BigInt(value).toString(16).padStart(64, '0');

  let allRecords = [];
  let currentFilters = { session: 'all', particle: 'all' };

  function setStatus(message, kind) {
    const status = document.getElementById('status');
    if (!status) return;
    status.textContent = message;
    status.dataset.kind = kind || 'info';
  }

  function hexWordAt(hex, index) {
    return hex.slice(index * 64, (index + 1) * 64);
  }

  function decodeAddress(wordHex) {
    return '0x' + wordHex.slice(24, 64);
  }

  function decodeUint(hex, start, length) {
    return BigInt('0x' + hex.slice(start, start + length));
  }

  function decodeObservation(result) {
    const h = String(result || '').replace(/^0x/, '');
    const sessionNumber = Number(decodeUint(h, 0, 64));
    const particleType = Number(decodeUint(h, 64, 64));
    const trackLengthMm = Number(decodeUint(h, 128, 64));
    let curvature = Number(decodeUint(h, 192, 64));
    if (curvature >= 128) curvature -= 256;
    const demonstrator = decodeAddress(hexWordAt(h, 4));
    const misidentified = decodeUint(h, 320, 64) !== 0n;
    return {
      sessionNumber: sessionNumber,
      particleType: particleType,
      trackLengthMm: trackLengthMm,
      curvatureCode: curvature,
      demonstrator: demonstrator,
      misidentified: misidentified
    };
  }

  async function rpcCall(method, params, rpc) {
    const caller = typeof rpc === 'function' ? rpc : null;
    if (caller) {
      return caller(method, params, RPC_URL);
    }
    const response = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params })
    });
    if (!response.ok) throw new Error('RPC request failed');
    const json = await response.json();
    if (json.error) throw new Error(json.error.message || 'RPC error');
    return json.result;
  }

  async function ethCall(data, rpc) {
    return rpcCall('eth_call', [{ to: CONTRACT_ADDRESS, data: data }, 'latest'], rpc);
  }

  function encodeUint256(value) {
    return word(value);
  }

  async function readState(rpc) {
    setStatus('Loading observations...', 'loading');
    let observationsEl = document.getElementById('observations');
    if (observationsEl) observationsEl.innerHTML = '';

    try {
      const totalHex = await ethCall('0x83cead12', rpc);
      const total = Number(BigInt(totalHex || '0x0'));

      const countsHex = await ethCall('0x776a109a', rpc);
      const countsH = String(countsHex || '').replace(/^0x/, '');
      const counts = [0, 1, 2, 3].map(function (i) {
        return Number(decodeUint(countsH, i * 64, 64));
      });

      const records = [];
      for (let i = 0; i < total; i++) {
        const id = i;
        const result = await ethCall('0xf5fec8b1' + encodeUint256(id), rpc);
        const observation = decodeObservation(result);
        records.push(Object.assign({ id: id }, observation));
      }

      allRecords = records;
      renderObservations(records);

      const supervisorHex = await ethCall('0x57fb867d', rpc);
      const supervisor = decodeAddress(String(supervisorHex || '').replace(/^0x/, ''));

      if (records.length === 0) {
        setStatus('0 observations recorded', 'ready');
      } else {
        setStatus(records.length + ' observations recorded', 'ready');
      }

      let accountEl = document.getElementById('wallet-account');
      if (accountEl && accountEl.dataset.supervisor !== 'set') {
        accountEl.dataset.supervisor = supervisor;
      }
    } catch (error) {
      setStatus('Unable to load observations: ' + (error && error.message ? error.message : 'unknown error'), 'error');
      const observationsEl = document.getElementById('observations');
      if (observationsEl) observationsEl.innerHTML = '';
    }
  }

  function populateSessionFilter(records) {
    const select = document.getElementById('session-filter');
    if (!select) return;
    const selected = select.value || 'all';
    const sessions = Array.from(new Set(records.map(function (r) { return r.sessionNumber; }))).sort(function (a, b) { return a - b; });
    select.innerHTML = '';
    const allOption = document.createElement('option');
    allOption.value = 'all';
    allOption.textContent = 'All sessions';
    select.appendChild(allOption);
    sessions.forEach(function (session) {
      const option = document.createElement('option');
      option.value = String(session);
      option.textContent = 'Session ' + session;
      select.appendChild(option);
    });
    if (Array.from(select.options).some(function (o) { return o.value === selected; })) {
      select.value = selected;
    } else {
      select.value = 'all';
    }
  }

  function filteredRecords() {
    return allRecords.filter(function (record) {
      if (currentFilters.session !== 'all' && String(record.sessionNumber) !== currentFilters.session) return false;
      if (currentFilters.particle !== 'all' && String(record.particleType) !== currentFilters.particle) return false;
      return true;
    });
  }

  function renderObservations(records) {
    const container = document.getElementById('observations');
    if (!container) return;
    populateSessionFilter(records.length ? records : allRecords);
    const visible = filteredRecords();
    container.innerHTML = '';

    if (visible.length === 0) {
      const empty = document.createElement('p');
      empty.textContent = allRecords.length === 0 ? 'No observations recorded yet.' : 'No observations match the selected filters.';
      container.appendChild(empty);
      return;
    }

    visible.forEach(function (record) {
      const card = document.createElement('article');
      card.className = 'observation' + (record.misidentified ? ' misidentified' : '');
      card.tabIndex = 0;

      const title = document.createElement('h3');
      title.textContent = 'Observation ' + record.id + ' - ' + (PARTICLE_NAMES[record.particleType] || 'Unknown');
      card.appendChild(title);

      const list = document.createElement('dl');
      const fields = [
        ['Session', record.sessionNumber],
        ['Particle type', record.particleType + ' (' + (PARTICLE_NAMES[record.particleType] || 'unknown') + ')'],
        ['Track length', record.trackLengthMm + ' mm'],
        ['Curvature code', record.curvatureCode],
        ['Demonstrator', record.demonstrator],
        ['Misidentified', record.misidentified ? 'Yes' : 'No']
      ];
      fields.forEach(function (field) {
        const dt = document.createElement('dt');
        dt.textContent = field[0];
        const dd = document.createElement('dd');
        dd.textContent = field[1];
        list.appendChild(dt);
        list.appendChild(dd);
      });
      card.appendChild(list);
      container.appendChild(card);
    });
  }

  function drawTrack(canvas, observation) {
    if (!canvas) return;
    const ctx = canvas.getContext ? canvas.getContext('2d') : null;
    if (!ctx) return;
    const width = canvas.width || 640;
    const height = canvas.height || 320;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#050a14';
    ctx.fillRect(0, 0, width, height);

    const length = Math.max(1, Math.min(300, Number(observation.trackLengthMm || 0)));
    const curvature = Math.max(-100, Math.min(100, Number(observation.curvatureCode || 0)));
    const startX = width * 0.12;
    const endX = startX + (length / 300) * (width * 0.76);
    const midX = (startX + endX) / 2;
    const bend = (curvature / 100) * (height * 0.35);
    const startY = height / 2;
    const endY = height / 2;
    const controlY = startY - bend;

    ctx.strokeStyle = observation.misidentified ? '#fb7185' : '#5eead4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(midX, controlY, endX, endY);
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(startX, startY, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  async function connectWallet() {
    const accountEl = document.getElementById('wallet-account');
    if (!window.ethereum || !window.ethereum.request) {
      setStatus('No wallet provider found.', 'error');
      if (accountEl) accountEl.textContent = 'No wallet provider found';
      return;
    }
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts', params: [] });
      const account = Array.isArray(accounts) && accounts.length ? accounts[0] : 'Not connected';
      if (accountEl) accountEl.textContent = account;
      setStatus('Wallet connected.', 'ready');
    } catch (error) {
      setStatus('Wallet connection failed: ' + (error && error.message ? error.message : 'unknown error'), 'error');
      if (accountEl) accountEl.textContent = 'Connection failed';
    }
  }

  function bindEvents() {
    const walletButton = document.getElementById('wallet-button');
    if (walletButton) walletButton.addEventListener('click', connectWallet);

    const retryButton = document.getElementById('retry-button');
    if (retryButton) retryButton.addEventListener('click', function () { readState(); });

    const sessionFilter = document.getElementById('session-filter');
    if (sessionFilter) {
      sessionFilter.addEventListener('change', function (event) {
        currentFilters.session = event.target.value;
        renderObservations(allRecords);
      });
    }

    const particleFilter = document.getElementById('particle-filter');
    if (particleFilter) {
      particleFilter.addEventListener('change', function (event) {
        currentFilters.particle = event.target.value;
        renderObservations(allRecords);
      });
    }
  }

  function init() {
    bindEvents();
    readState();
  }

  const api = {
    init: init,
    connectWallet: connectWallet,
    readState: readState,
    renderObservations: renderObservations,
    drawTrack: drawTrack,
    setStatus: setStatus
  };

  if (typeof window !== 'undefined') {
    window.CloudChamberLogApp = api;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
