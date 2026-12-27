(function () {
  'use strict';

  var CONTRACT = '0x90Db11f3C72796438e07CeB9DaB86F0Ea6BA89bd';
  var RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
  var engine = window.MuonVetoTelemetryEngine || {};

  function word(value) {
    return (engine.word || function (v) { return BigInt(v).toString(16).padStart(64, '0'); })(value);
  }

  function decodeUint(value) { return (engine.decodeUint || function (v) { return BigInt('0x' + String(v || '').replace(/^0x/i, '').padStart(64, '0').slice(-64)); })(value); }
  function decodeBool(value) { return (engine.decodeBool || function (v) { return decodeUint(v) !== 0n; })(value); }
  function decodeAddress(value) { return (engine.decodeAddress || function (v) { var h = String(v || '').replace(/^0x/i, '').padStart(64, '0'); return '0x' + h.slice(24); })(value); }

  function setStatus(message) {
    var status = document.getElementById('status');
    if (status) status.textContent = message;
  }

  function showState(name) {
    ['loadingState', 'emptyState', 'errorState'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.hidden = id !== name;
    });
    var retry = document.getElementById('retry');
    if (retry) retry.hidden = name !== 'errorState';
  }

  async function ethCall(data) {
    var response = await fetch(RPC, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: CONTRACT, data: data }, 'latest'] })
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    var json = await response.json();
    if (json.error) throw new Error(json.error.message || 'RPC error');
    return json.result;
  }

  function renderQuadrants(quadrants) {
    var list = document.getElementById('quadrantList');
    var select = document.getElementById('quadrantSelect');
    if (list) {
      list.innerHTML = '';
      quadrants.forEach(function (q) {
        var item = document.createElement('li');
        item.textContent = 'Quadrant ' + q.quadrantId + ': muon rate ' + q.muonRatePerSqmHr + ' per sqm/hr, resistivity ' + q.resistivityKOhmCm + ' kOhm cm, hits ' + q.hitTotal + ', veto ' + (q.vetoArmed ? 'armed' : 'disarmed') + ', timestamp ' + q.timestamp;
        list.appendChild(item);
      });
    }
    if (select) {
      select.innerHTML = '<option value="">All quadrants</option>';
      quadrants.forEach(function (q) {
        var option = document.createElement('option');
        option.value = String(q.quadrantId);
        option.textContent = 'Quadrant ' + q.quadrantId;
        select.appendChild(option);
      });
    }
  }

  async function loadState() {
    showState('loadingState');
    setStatus('Loading quadrant telemetry…');
    try {
      var stewardResult = await ethCall('0x637eea19');
      var countResult = await ethCall('0xf99ac64e');
      var stewardEl = document.getElementById('steward');
      var countEl = document.getElementById('quadrantCount');
      if (stewardEl) stewardEl.textContent = decodeAddress(stewardResult);
      var count = Number(decodeUint(countResult));
      if (countEl) countEl.textContent = String(count);

      var quadrants = [];
      for (var i = 0; i < count; i++) {
        var idResult = await ethCall('0x04cd616c' + word(i));
        var id = decodeUint(idResult);
        var qResult = await ethCall('0x632ef7db' + word(id));
        var h = String(qResult).replace(/^0x/i, '');
        quadrants.push({
          quadrantId: decodeUint('0x' + h.slice(0, 64)),
          muonRatePerSqmHr: decodeUint('0x' + h.slice(64, 128)),
          resistivityKOhmCm: decodeUint('0x' + h.slice(128, 192)),
          hitTotal: decodeUint('0x' + h.slice(192, 256)),
          vetoArmed: decodeBool('0x' + h.slice(256, 320)),
          timestamp: decodeUint('0x' + h.slice(320, 384))
        });
      }

      renderQuadrants(quadrants);
      if (quadrants.length === 0) {
        showState('emptyState');
        setStatus('No quadrants recorded yet.');
      } else {
        showState(null);
        setStatus('Loaded ' + quadrants.length + ' quadrant' + (quadrants.length === 1 ? '' : 's') + '.');
      }
    } catch (error) {
      showState('errorState');
      setStatus('Unable to read contract state: ' + (error && error.message ? error.message : 'unknown error'));
    }
  }

  async function connectWallet() {
    var accountEl = document.getElementById('account');
    if (!window.ethereum || !window.ethereum.request) {
      if (accountEl) accountEl.textContent = 'No wallet found';
      setStatus('No EIP-1193 wallet is available.');
      return;
    }
    try {
      var accounts = await window.ethereum.request({ method: 'eth_requestAccounts', params: [] });
      if (accountEl) accountEl.textContent = Array.isArray(accounts) && accounts.length ? accounts[0] : 'No account';
      setStatus('Wallet connected.');
    } catch (error) {
      if (accountEl) accountEl.textContent = 'Connection failed';
      setStatus('Wallet connection failed: ' + (error && error.message ? error.message : 'unknown error'));
    }
  }

  var app = { connectWallet: connectWallet, loadState: loadState, renderQuadrants: renderQuadrants, setStatus: setStatus };
  window.MuonVetoTelemetryApp = app;

  document.addEventListener('DOMContentLoaded', function () {
    var connect = document.getElementById('connectWallet');
    if (connect) connect.addEventListener('click', connectWallet);
    var refresh = document.getElementById('refresh');
    if (refresh) refresh.addEventListener('click', loadState);
    var retry = document.getElementById('retry');
    if (retry) retry.addEventListener('click', loadState);
    loadState();
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = app;
  }
})();