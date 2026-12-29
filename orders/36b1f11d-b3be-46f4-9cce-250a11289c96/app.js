(function () {
  'use strict';

  const CONTRACT_ADDRESS = '0xb3F92D398B3f498ddDBAa20f8127a3b6B0cB51Ed';
  const RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';

  const SEL = {
    towerCount: 'ffeb20f8',
    getTower: '455268d1',
    readingCount: 'd05a6425',
    getReading: '8ce42da5',
    towerArchivist: '5b70fdd7'
  };

  function word(value) {
    return BigInt(value).toString(16).padStart(64, '0');
  }

  function encodeUint256(value) {
    return word(value);
  }

  async function ethCall(data) {
    const response = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_call',
        params: [{ to: CONTRACT_ADDRESS, data: '0x' + data }, 'latest']
      })
    });
    if (!response.ok) throw new Error('RPC request failed');
    const json = await response.json();
    if (json.error) throw new Error(json.error.message || 'RPC error');
    return String(json.result == null ? '0x' : json.result);
  }

  function stripHex(value) {
    let h = String(value || '').replace(/^0x/, '');
    if (h.length % 2 !== 0) h = '0' + h;
    return h;
  }

  function readWord(hex, index) {
    const start = index * 64;
    const chunk = hex.slice(start, start + 64);
    return chunk.padEnd(64, '0');
  }

  function decodeUint256(hex, index) {
    let w = readWord(hex, index);
    if (w === '' || /^0+$/.test(w)) return 0n;
    try {
      return BigInt('0x' + w);
    } catch (e) {
      return 0n;
    }
  }

  function decodeBool(hex, index) {
    return readWord(hex, index).slice(-1) === '1';
  }

  function decodeAddress(hex, index) {
    const w = readWord(hex, index);
    return '0x' + w.slice(24).toLowerCase();
  }

  function decodeInt16(wordHex) {
    const clean = String(wordHex || '').padStart(64, '0').slice(-64);
    let value;
    try {
      value = BigInt('0x' + clean);
    } catch (e) {
      return 0;
    }
    return value >= (1n << 15n) ? Number(value - (1n << 16n)) : Number(value);
  }

  function decodeString(hex) {
    try {
      const off = Number(BigInt('0x' + hex.slice(64, 128))) * 2;
      const len = Number(BigInt('0x' + hex.slice(off, off + 64)));
      if (!Number.isFinite(len) || len < 0) return '';
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i += 1) {
        bytes[i] = parseInt(hex.slice(off + 64 + i * 2, off + 66 + i * 2), 16) || 0;
      }
      return new TextDecoder().decode(bytes);
    } catch (e) {
      return '';
    }
  }

  function decodeTower(hex) {
    const id = decodeUint256(hex, 0);
    const neighbourhood = decodeString(hex);
    const retired = decodeBool(hex, 2);
    return { id: Number(id), neighbourhood: neighbourhood, retired: retired };
  }

  function decodeReading(hex) {
    return {
      indoorTenths: decodeInt16(readWord(hex, 0)),
      outdoorTenths: decodeInt16(readWord(hex, 1)),
      windTenths: Number(decodeUint256(hex, 2)),
      coolingDiffTenths: decodeInt16(readWord(hex, 3))
    };
  }

  async function towerCount() {
    let result = await ethCall(SEL.towerCount);
    return Number(decodeUint256(stripHex(result), 0));
  }

  async function getTower(id) {
    let result = await ethCall(SEL.getTower + encodeUint256(id));
    return decodeTower(stripHex(result));
  }

  async function readingCount(id) {
    let result = await ethCall(SEL.readingCount + encodeUint256(id));
    return Number(decodeUint256(stripHex(result), 0));
  }

  async function getReading(towerId, index) {
    let result = await ethCall(SEL.getReading + encodeUint256(towerId) + encodeUint256(index));
    return decodeReading(stripHex(result));
  }

  async function getTowerArchivist() {
    const result = await ethCall(SEL.towerArchivist);
    return decodeAddress(stripHex(result), 0);
  }

  function formatTenths(value) {
    return (value / 10).toFixed(1);
  }

  function setStatus(text) {
    const status = document.querySelector('[role="status"][aria-live="polite"]');
    if (status) status.textContent = text;
  }

  function showState(id, visible) {
    const element = document.getElementById(id);
    if (element) element.hidden = !visible;
  }

  function clearArchive() {
    let list = document.getElementById('tower-list');
    if (list) list.innerHTML = '';
    let filter = document.getElementById('tower-filter');
    if (filter) filter.innerHTML = '';
  }

  async function loadArchive() {
    setStatus('Loading archive…');
    showState('empty-state', false);
    showState('error-state', false);
    clearArchive();

    try {
      try {
        const archivist = await getTowerArchivist();
        let archivistEl = document.getElementById('archivist-address');
        if (archivistEl) archivistEl.textContent = archivist;
      } catch (e) {
        const archivistEl = document.getElementById('archivist-address');
        if (archivistEl && archivistEl.textContent === 'Loading…') {
          archivistEl.textContent = 'Unavailable';
        }
      }

      const count = await towerCount();
      const countEl = document.getElementById('tower-count');
      if (countEl) countEl.textContent = String(count);

      if (count === 0) {
        showState('empty-state', true);
        setStatus('No towers yet. 0 towers registered.');
        return;
      }

      const filter = document.getElementById('tower-filter');
      const list = document.getElementById('tower-list');

      for (let i = 1; i <= count; i += 1) {
        const towerId = i;
        const tower = await getTower(towerId);
        const readings = await readingCount(towerId);
        const readingValues = [];
        for (let j = 0; j < readings; j += 1) {
          readingValues.push(await getReading(towerId, j));
        }

        const latest = readingValues.length ? readingValues[readingValues.length - 1] : null;
        const averageCooling = readingValues.length
          ? readingValues.reduce((sum, item) => sum + item.coolingDiffTenths, 0) / readingValues.length
          : 0;

        if (filter) {
          const option = document.createElement('option');
          option.value = String(tower.id);
          option.textContent = tower.neighbourhood;
          filter.appendChild(option);
        }

        if (list) {
          const panel = document.createElement('article');
          panel.className = 'tower-panel';
          panel.innerHTML =
            '<h2>' + tower.neighbourhood + '</h2>' +
            '<p class="meta">Tower ' + tower.id + (tower.retired ? ' · retired' : '') + '</p>' +
            '<div class="reading-grid">' +
            '<div><strong>Indoor</strong><br>' + (latest ? formatTenths(latest.indoorTenths) + ' °C' : '—') + '</div>' +
            '<div><strong>Outdoor</strong><br>' + (latest ? formatTenths(latest.outdoorTenths) + ' °C' : '—') + '</div>' +
            '</div>' +
            '<p>Average cooling difference: ' + formatTenths(averageCooling) + ' °C</p>' +
            '<div class="cooling-bar"><span style="width:' + Math.max(0, Math.min(100, (averageCooling / 100) * 100)) + '%"></span></div>';
          list.appendChild(panel);
        }
      }

      setStatus(count + ' tower' + (count === 1 ? '' : 's') + ' loaded');
    } catch (error) {
      showState('error-state', true);
      setStatus('Could not load archive: ' + (error && error.message ? error.message : 'unknown error'));
    }
  }

  async function connectWallet() {
    const display = document.getElementById('connected-account');
    if (!window.ethereum || !window.ethereum.request) {
      if (display) display.textContent = 'No wallet found';
      return;
    }
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts', params: [] });
      if (display) display.textContent = accounts && accounts.length ? accounts[0] : 'Not connected';
    } catch (error) {
      if (display) display.textContent = 'Connection failed';
    }
  }

  function retryLoad() {
    loadArchive();
  }

  window.BadgirApp = {
    loadArchive: loadArchive,
    connectWallet: connectWallet,
    retryLoad: retryLoad
  };

  document.addEventListener('DOMContentLoaded', function () {
    const connectButton = document.getElementById('connect-wallet');
    if (connectButton) connectButton.addEventListener('click', connectWallet);
    const retryButton = document.getElementById('retry-button');
    if (retryButton) retryButton.addEventListener('click', retryLoad);
    loadArchive();
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = window.BadgirApp;
  }
})();
