(function () {
  'use strict';

  const CONTRACT = '0xfB2BaAa05b6A0db0ee860023F674D890eC5E6974';
  const RPC = 'https://ethereum-sepolia-rpc.publicnode.com';

  const word = (value) => BigInt(value).toString(16).padStart(64, '0');

  function hexWord(value) {
    return word(value);
  }

  function stripHex(value) {
    return String(value || '').replace(/^0x/i, '');
  }

  async function rpcCall(data) {
    const response = await fetch(RPC, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_call',
        params: [{ to: CONTRACT, data: data }, 'latest']
      })
    });
    if (!response.ok) throw new Error('RPC request failed');
    const json = await response.json();
    if (json.error) throw new Error(json.error.message || 'RPC error');
    return json.result;
  }

  function decodeUint(hex) {
    return BigInt('0x' + stripHex(hex));
  }

  function decodeAddress(hexWordValue) {
    const clean = stripHex(hexWordValue);
    return '0x' + clean.slice(24, 64);
  }

  function decodeString(result, offsetWordIndex) {
    let h = stripHex(result);
    const off = Number(BigInt('0x' + h.slice(offsetWordIndex * 64, offsetWordIndex * 64 + 64))) * 2;
    const len = Number(BigInt('0x' + h.slice(off, off + 64)));
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = parseInt(h.slice(off + 64 + i * 2, off + 66 + i * 2), 16);
    }
    return new TextDecoder().decode(bytes);
  }

  function decodeClearance(result) {
    const h = stripHex(result);
    let segment = Number(BigInt('0x' + h.slice(0, 64)));
    const cubicMetres = BigInt('0x' + h.slice(64, 128));
    const bedDepthCm = BigInt('0x' + h.slice(128, 192));
    const clerk = decodeAddress(h.slice(192, 256));
    const time = BigInt('0x' + h.slice(256, 320));
    const annotation = decodeString(result, 5);
    return { segment: segment, cubicMetres: cubicMetres, bedDepthCm: bedDepthCm, clerk: clerk, time: time, annotation: annotation };
  }

  const els = {};
  function cache() {
    els.status = document.getElementById('status');
    els.connect = document.getElementById('connect-wallet');
    els.refresh = document.getElementById('refresh');
    els.contract = document.getElementById('contract-address');
    els.count = document.getElementById('clearance-count');
    els.surveyor = document.getElementById('surveyor');
    els.segments = document.getElementById('segments');
    els.records = document.getElementById('records');
    els.empty = document.getElementById('empty-state');
    els.error = document.getElementById('error-state');
    els.retry = document.getElementById('retry');
    els.select = document.getElementById('segment-select');
  }

  function setStatus(text) {
    if (els.status) els.status.textContent = text;
  }

  function showError() {
    if (els.error) els.error.hidden = false;
    if (els.empty) els.empty.hidden = true;
  }

  function hideError() {
    if (els.error) els.error.hidden = true;
  }

  function renderSegments(segments, latestBySegment) {
    if (!els.segments) return;
    els.segments.innerHTML = '';
    for (let i = 1; i <= 40; i++) {
      const node = document.createElement('div');
      node.className = 'segment';
      node.textContent = String(i);
      const total = segments[i] || 0n;
      if (total > 0n) node.classList.add('active');
      if (latestBySegment[i]) node.classList.add('recent');
      els.segments.appendChild(node);
    }
  }

  function renderRecords(records) {
    if (!els.records) return;
    els.records.innerHTML = '';
    records.forEach(function (record, index) {
      const article = document.createElement('article');
      article.className = 'record';
      const heading = document.createElement('h2');
      heading.textContent = 'Clearance ' + index;
      article.appendChild(heading);
      const lines = [
        'Segment: ' + record.segment,
        'Cubic metres: ' + record.cubicMetres.toString(),
        'Bed depth (cm): ' + record.bedDepthCm.toString(),
        'Clerk: ' + record.clerk,
        'Time: ' + record.time.toString(),
        'Annotation: ' + (record.annotation || '(none)')
      ];
      lines.forEach(function (line) {
        const p = document.createElement('p');
        p.textContent = line;
        article.appendChild(p);
      });
      els.records.appendChild(article);
    });
  }

  function populateSelect(records) {
    if (!els.select) return;
    els.select.innerHTML = '';
    const all = document.createElement('option');
    all.value = 'all';
    all.textContent = 'All segments';
    els.select.appendChild(all);
    const seen = {};
    records.forEach(function (record) {
      if (!seen[record.segment]) {
        seen[record.segment] = true;
        const option = document.createElement('option');
        option.value = String(record.segment);
        option.textContent = 'Segment ' + record.segment;
        els.select.appendChild(option);
      }
    });
  }

  function renderState(state) {
    if (!state) return;
    if (els.count) els.count.textContent = state.count != null ? String(state.count) : '—';
    if (els.surveyor) els.surveyor.textContent = state.surveyor || '—';
    renderSegments(state.segmentTotals || {}, state.latestBySegment || {});
    renderRecords(state.records || []);
    populateSelect(state.records || []);
    if (els.empty) els.empty.hidden = !(state.records && state.records.length === 0);
  }

  async function refresh() {
    cache();
    hideError();
    setStatus('Loading contract state…');
    try {
      const countResult = await rpcCall('0x7f5e8238');
      const count = Number(decodeUint(countResult));
      const surveyorResult = await rpcCall('0xd54f0dfb');
      const surveyor = decodeAddress(stripHex(surveyorResult));

      const records = [];
      const segmentTotals = {};
      const latestBySegment = {};

      for (let i = 0; i < count; i++) {
        const id = i;
        let data = '0x3304bf52' + hexWord(id);
        let result = await rpcCall(data);
        const record = decodeClearance(result);
        records.push(record);
        if (!latestBySegment[record.segment] || record.time > latestBySegment[record.segment]) {
          latestBySegment[record.segment] = record.time;
        }
      }

      for (let segment = 1; segment <= 40; segment++) {
        const data = '0xf8d38c9d' + hexWord(segment);
        const result = await rpcCall(data);
        segmentTotals[segment] = decodeUint(result);
      }

      const state = { count: count, surveyor: surveyor, records: records, segmentTotals: segmentTotals, latestBySegment: latestBySegment };
      renderState(state);
      if (records.length === 0) {
        setStatus('0 clearances recorded');
      } else {
        setStatus(count + ' clearances recorded');
      }
    } catch (error) {
      showError();
      setStatus('Unable to read contract state.');
    }
  }

  async function connectWallet() {
    cache();
    if (!window.ethereum || !window.ethereum.request) {
      setStatus('No wallet provider found.');
      return;
    }
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts', params: [] });
      if (accounts && accounts.length) {
        if (els.connect) els.connect.textContent = 'Connected: ' + accounts[0];
        setStatus('Wallet connected.');
      }
    } catch (error) {
      setStatus('Wallet connection cancelled.');
    }
  }

  function init() {
    cache();
    if (els.contract) els.contract.textContent = CONTRACT;
    if (els.refresh) els.refresh.addEventListener('click', refresh);
    if (els.retry) els.retry.addEventListener('click', refresh);
    if (els.connect) els.connect.addEventListener('click', connectWallet);
    refresh();
  }

  const api = { init: init, refresh: refresh, connectWallet: connectWallet, renderState: renderState };
  window.SiltRemovalTallyApp = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
