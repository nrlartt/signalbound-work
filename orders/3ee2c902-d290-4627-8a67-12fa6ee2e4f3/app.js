(function () {
  'use strict';

  function $(id) {
    return document.getElementById(id);
  }

  const connectButton = $('connect-wallet');
  const accountEl = $('account');
  const contractAddressEl = $('contract-address');
  const barrierChiefEl = $('barrier-chief');
  const closureCountEl = $('closure-count');
  const refreshButton = $('refresh');
  const retryButton = $('retry');
  const closureSelect = $('closure-select');
  const closuresList = $('closures-list');
  const emptyState = $('empty-state');
  const statusEl = $('status');

  let connectedAccount = null;

  function setStatus(text, kind) {
    statusEl.textContent = text;
    statusEl.classList.toggle('error', kind === 'error');
    statusEl.classList.toggle('ready', kind === 'ready');
  }

  function setRetryVisible(visible) {
    retryButton.hidden = !visible;
  }

  async function connectWallet() {
    if (!window.ethereum || typeof window.ethereum.request !== 'function') {
      setStatus('No wallet provider found.', 'error');
      return;
    }
    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
        params: []
      });
      connectedAccount = Array.isArray(accounts) && accounts.length ? accounts[0] : null;
      accountEl.textContent = connectedAccount || 'Not connected';
      setStatus(connectedAccount ? 'Wallet connected.' : 'No account returned.', connectedAccount ? 'ready' : 'error');
    } catch (error) {
      accountEl.textContent = 'Not connected';
      setStatus('Wallet connection failed: ' + (error && error.message ? error.message : error), 'error');
    }
  }

  function renderClosures(closures) {
    closureSelect.innerHTML = '';
    closuresList.innerHTML = '';

    closures.forEach(function (closure) {
      const option = document.createElement('option');
      option.value = String(closure.idx);
      option.textContent = 'Closure ' + closure.idx + ' (sector ' + closure.sectorId + ')';
      closureSelect.appendChild(option);

      const item = document.createElement('li');
      item.textContent =
        'Sector ' + closure.sectorId +
        ' · Water level ' + closure.waterLevelCmNap + ' cm NAP' +
        ' · Wind ' + closure.windKnots + ' knots' +
        ' · Recorder ' + closure.recorder +
        ' · Closed at ' + closure.closedAt;
      closuresList.appendChild(item);
    });
  }

  async function loadState() {
    setStatus('Loading contract state...', null);
    setRetryVisible(false);
    emptyState.hidden = true;
    closuresList.innerHTML = '';
    closureSelect.innerHTML = '';
    barrierChiefEl.textContent = 'Loading...';
    closureCountEl.textContent = 'Loading...';

    try {
      const chief = await window.StormSurgeGateLog.readBarrierChief();
      const count = await window.StormSurgeGateLog.readClosureCount();
      const total = Number(count);

      barrierChiefEl.textContent = chief;
      closureCountEl.textContent = count.toString();
      contractAddressEl.textContent = window.StormSurgeGateLog.address;

      if (total === 0) {
        emptyState.hidden = false;
        setStatus('Ready: 0 closures recorded.', 'ready');
        return;
      }

      const closures = [];
      for (let i = 0; i < total; i += 1) {
        const idx = i;
        const closure = await window.StormSurgeGateLog.readClosure(idx);
        closures.push({
          idx: idx,
          sectorId: closure.sectorId,
          waterLevelCmNap: closure.waterLevelCmNap,
          windKnots: closure.windKnots,
          recorder: closure.recorder,
          closedAt: closure.closedAt
        });
      }

      renderClosures(closures);
      setStatus('Ready: ' + total + ' closure(s) recorded.', 'ready');
    } catch (error) {
      barrierChiefEl.textContent = 'Unavailable';
      closureCountEl.textContent = 'Unavailable';
      emptyState.hidden = true;
      setRetryVisible(true);
      setStatus('Failed to read contract state: ' + (error && error.message ? error.message : error), 'error');
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    connectButton.addEventListener('click', connectWallet);
    refreshButton.addEventListener('click', loadState);
    retryButton.addEventListener('click', loadState);
    loadState();
  });
})();
