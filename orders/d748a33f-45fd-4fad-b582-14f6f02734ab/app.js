(function () {
  const RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
  const ADDRESS = '0x2173D44A8Fa115fd7ea01050E9cF4472Bf39BD61';
  const KILN_MASTER = '0xcebfc9cf';
  const TOTAL_LOADED = '0xee53b3d3';
  const TOTAL_USABLE = '0x2a988785';
  const CHAMBERS = '0x4f04641b';
  const STAGE_NAMES = ['Empty', 'Loaded', 'Firing', 'Cooling'];
  const STAGE_CLASSES = ['stage-empty', 'stage-loaded', 'stage-firing', 'stage-cooling'];

  let rpcFn = null;
  let lastState = null;

  function word(value) {
    return BigInt(value).toString(16).padStart(64, '0');
  }

  function setStatus(text) {
    const el = document.getElementById('live-status');
    if (el) el.textContent = text;
  }

  function showError(message) {
    let errorState = document.getElementById('error-state');
    const errorMessage = document.getElementById('error-message');
    if (errorMessage) errorMessage.textContent = message || 'Unable to read chamber state.';
    if (errorState) errorState.hidden = false;
  }

  function hideError() {
    const errorState = document.getElementById('error-state');
    if (errorState) errorState.hidden = true;
  }

  function showEmpty(show) {
    const emptyState = document.getElementById('empty-state');
    if (emptyState) emptyState.hidden = !show;
  }

  async function ethCall(data) {
    if (typeof rpcFn === 'function') {
      return await rpcFn('eth_call', [{ to: ADDRESS, data: data }, 'latest'], RPC);
    }
    const response = await fetch(RPC, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: ADDRESS, data: data }, 'latest'] })
    });
    const json = await response.json();
    if (json.error) throw new Error(json.error.message || 'RPC error');
    return json.result;
  }

  function decodeUint(hexWord) {
    return BigInt('0x' + hexWord);
  }

  function renderChambers(state) {
    const oval = document.getElementById('chamber-oval');
    if (!oval) return;
    oval.innerHTML = '';
    for (let i = 0; i < 16; i += 1) {
      let chamber = state.chambers[i];
      let button = document.createElement('button');
      button.type = 'button';
      button.className = 'chamber ' + STAGE_CLASSES[chamber.stage];
      button.textContent = String(i);
      button.dataset.id = String(i);
      button.setAttribute('aria-label', 'Chamber ' + i + ': ' + STAGE_NAMES[chamber.stage]);
      const angle = (i / 16) * Math.PI * 2 - Math.PI / 2;
      const cx = 200;
      const cy = 120;
      const rx = 170;
      const ry = 85;
      button.style.position = 'absolute';
      button.style.left = (cx + rx * Math.cos(angle) - 18) + 'px';
      button.style.top = (cy + ry * Math.sin(angle) - 18) + 'px';
      button.addEventListener('click', function () {
        showDetail(i);
      });
      oval.appendChild(button);
    }
    const totalLoaded = document.getElementById('total-loaded');
    const totalUsable = document.getElementById('total-usable');
    if (totalLoaded) totalLoaded.textContent = state.totalLoaded.toString();
    if (totalUsable) totalUsable.textContent = state.totalUsable.toString();
    lastState = state;
  }

  function showDetail(id) {
    const detail = document.getElementById('chamber-detail');
    if (!detail || !lastState) return;
    const chamber = lastState.chambers[id];
    detail.textContent = 'Chamber ' + id + ': ' + STAGE_NAMES[chamber.stage] +
      ' | loaded ' + chamber.loadedBricks.toString() +
      ' | temperature ' + chamber.temperature.toString() + ' C' +
      ' | usable ' + chamber.usableBricks.toString();
  }

  async function loadState(rpc) {
    if (typeof rpc === 'function') rpcFn = rpc;
    hideError();
    showEmpty(false);
    setStatus('Loading chamber state...');
    try {
      await ethCall(KILN_MASTER);
      const totalLoadedHex = await ethCall(TOTAL_LOADED);
      const totalUsableHex = await ethCall(TOTAL_USABLE);
      const chambers = [];
      for (let i = 0; i < 16; i += 1) {
        const result = await ethCall(CHAMBERS + word(i));
        const h = result.replace(/^0x/, '');
        chambers.push({
          stage: Number(decodeUint(h.slice(0, 64))),
          loadedBricks: decodeUint(h.slice(64, 128)),
          temperature: decodeUint(h.slice(128, 192)),
          usableBricks: decodeUint(h.slice(192, 256))
        });
      }
      const state = {
        totalLoaded: decodeUint(totalLoadedHex.replace(/^0x/, '')),
        totalUsable: decodeUint(totalUsableHex.replace(/^0x/, '')),
        chambers: chambers
      };
      renderChambers(state);
      if (state.totalLoaded === 0n) {
        showEmpty(true);
        setStatus('0 bricks loaded');
      } else {
        showEmpty(false);
        setStatus(state.totalLoaded.toString() + ' bricks loaded');
      }
    } catch (error) {
      showEmpty(false);
      showError(error && error.message ? error.message : 'Unable to read chamber state.');
      setStatus('Error loading chamber state');
    }
  }

  function bindWallet() {
    let button = document.getElementById('connect-wallet');
    if (!button) return;
    button.addEventListener('click', async function () {
      const accountEl = document.getElementById('connected-account');
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts', params: [] });
        if (accountEl) accountEl.textContent = accounts && accounts[0] ? accounts[0] : 'Not connected';
      } catch (error) {
        if (accountEl) accountEl.textContent = 'Connection failed';
      }
    });
  }

  function bindRetry() {
    const button = document.getElementById('retry-read');
    if (!button) return;
    button.addEventListener('click', function () {
      loadState();
    });
  }

  const api = { renderChambers: renderChambers, loadState: loadState };
  window.site = window.site || {};
  window.site.HoffmannCycleLedger = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  document.addEventListener('DOMContentLoaded', function () {
    bindWallet();
    bindRetry();
    loadState();
  });
})();