(function () {
  'use strict';

  const CONTRACT = '0x505f03DCa230d38B442291A5987B030186989E45';
  const RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
  const MATERIALS = { 1: 'Charcoal', 2: 'Bone', 3: 'Wood', 4: 'Shell' };

  const $ = (id) => document.getElementById(id);
  const word = (value) => BigInt(value).toString(16).padStart(64, '0');

  function rpcCall(data) {
    return fetch(RPC, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: CONTRACT, data: data }, 'latest'] })
    }).then((response) => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then((json) => {
      if (json.error) throw new Error(json.error.message || 'RPC error');
      if (!json.result || json.result === '0x') throw new Error('Empty RPC result');
      return json.result.replace(/^0x/, '');
    });
  }

  function encodeUint(value) {
    return word(value);
  }

  function decodeAddress(hexWordValue) {
    return '0x' + hexWordValue.slice(24);
  }

  function decodeBytes12(hexWordValue) {
    const bytes = [];
    for (let i = 0; i < 32; i++) {
      const b = parseInt(hexWordValue.slice(i * 2, i * 2 + 2), 16);
      if (b === 0) break;
      bytes.push(b);
    }
    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  function setStatus(message, kind) {
    const status = $('status');
    if (status) {
      status.textContent = message;
      status.dataset.kind = kind || 'info';
    }
  }

  function showState(state) {
    const empty = $('empty-state');
    const error = $('error-state');
    if (empty) empty.hidden = state !== 'empty';
    if (error) error.hidden = state !== 'error';
  }

  async function connectWallet() {
    const accountEl = $('wallet-account');
    if (!window.ethereum || typeof window.ethereum.request !== 'function') {
      if (accountEl) accountEl.textContent = 'No wallet provider found';
      setStatus('Wallet provider unavailable', 'error');
      return;
    }
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts', params: [] });
      const account = Array.isArray(accounts) && accounts.length ? accounts[0] : 'No account returned';
      if (accountEl) accountEl.textContent = account;
      setStatus('Wallet connected', 'success');
    } catch (error) {
      if (accountEl) accountEl.textContent = 'Connection failed';
      setStatus(error && error.message ? error.message : 'Wallet connection failed', 'error');
    }
  }

  async function loadLabDirector() {
    let result = await rpcCall('0x639b04b4');
    const director = decodeAddress(result.slice(0, 64));
    let el = $('lab-director');
    if (el) el.textContent = director;
  }

  async function loadSampleCount() {
    const result = await rpcCall('0xda112e21');
    let count = Number(BigInt('0x' + result.slice(0, 64)));
    const el = $('sample-count');
    if (el) el.textContent = String(count);
    return count;
  }

  async function loadSample(id) {
    const sampleResult = await rpcCall('0x07e72129' + encodeUint(id));
    const code = decodeBytes12(sampleResult.slice(0, 64));
    const material = Number(BigInt('0x' + sampleResult.slice(64, 128)));
    const pretreated = sampleResult.slice(128, 192).endsWith('1');
    const rejected = sampleResult.slice(192, 256).endsWith('1');

    let revision = null;
    try {
      const revisionResult = await rpcCall('0x45aff0f7' + encodeUint(id));
      revision = {
        age: Number(BigInt('0x' + revisionResult.slice(0, 64))),
        uncertainty: Number(BigInt('0x' + revisionResult.slice(64, 128))),
        analyst: decodeAddress(revisionResult.slice(128, 192)),
        submittedAt: Number(BigInt('0x' + revisionResult.slice(192, 256))),
        previousRevision: Number(BigInt('0x' + revisionResult.slice(256, 320)))
      };
    } catch (error) {
      revision = null;
    }

    return { id: id, code: code, material: material, pretreated: pretreated, rejected: rejected, revision: revision };
  }

  function renderSamples(samples) {
    const list = $('sample-list');
    if (!list) return;
    list.innerHTML = '';
    const selectedMaterial = $('material-filter') ? $('material-filter').value : 'all';
    const filtered = selectedMaterial === 'all'
      ? samples
      : samples.filter((sample) => String(sample.material) === selectedMaterial);

    filtered.forEach((sample) => {
      const item = document.createElement('li');
      const title = document.createElement('strong');
      title.textContent = sample.code || ('Sample ' + sample.id);
      item.appendChild(title);

      const meta = document.createElement('p');
      meta.className = 'meta';
      const materialName = MATERIALS[sample.material] || 'Unknown';
      const statusText = sample.rejected ? 'Rejected' : (sample.pretreated ? 'Pretreated' : 'Untreated');
      let text = 'ID ' + sample.id + ' · ' + materialName + ' · ' + statusText;
      if (sample.revision) {
        text += ' · ' + sample.revision.age + ' ± ' + sample.revision.uncertainty + ' BP';
      } else {
        text += ' · No result';
      }
      meta.textContent = text;
      item.appendChild(meta);
      list.appendChild(item);
    });
  }

  function renderTimeline(samples) {
    const svg = $('timeline');
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const width = 900;
    const height = 320;
    const margin = 40;
    const maxAge = 50000;
    const usable = width - margin * 2;

    const axis = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    axis.setAttribute('x1', String(margin));
    axis.setAttribute('y1', String(height - margin));
    axis.setAttribute('x2', String(width - margin));
    axis.setAttribute('y2', String(height - margin));
    axis.setAttribute('stroke', '#6b5d4d');
    svg.appendChild(axis);

    const measured = samples.filter((sample) => sample.revision);
    measured.forEach((sample, index) => {
      const y = margin + index * 34;
      const age = sample.revision.age;
      const uncertainty = sample.revision.uncertainty;
      const x = margin + (age / maxAge) * usable;
      const half = (uncertainty / maxAge) * usable;

      const range = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      range.setAttribute('x1', String(Math.max(margin, x - half)));
      range.setAttribute('y1', String(y));
      range.setAttribute('x2', String(Math.min(width - margin, x + half)));
      range.setAttribute('y2', String(y));
      range.setAttribute('stroke', '#7a4b2a');
      range.setAttribute('stroke-width', '3');
      svg.appendChild(range);

      const point = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      point.setAttribute('cx', String(x));
      point.setAttribute('cy', String(y));
      point.setAttribute('r', '5');
      point.setAttribute('fill', '#2f6f5e');
      svg.appendChild(point);

      const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('x', String(margin));
      label.setAttribute('y', String(y + 4));
      label.setAttribute('font-size', '12');
      label.setAttribute('fill', '#2b241c');
      label.textContent = sample.code + ' ' + age + ' BP';
      svg.appendChild(label);
    });
  }

  let loadedSamples = [];

  async function loadSamples() {
    setStatus('Loading samples...', 'loading');
    showState('loading');
    try {
      await loadLabDirector();
      const count = await loadSampleCount();
      const samples = [];
      for (let i = 1; i <= count; i++) {
        const sampleId = i;
        samples.push(await loadSample(sampleId));
      }
      loadedSamples = samples;
      renderSamples(loadedSamples);
      renderTimeline(loadedSamples);
      if (loadedSamples.length === 0) {
        showState('empty');
        setStatus('0 samples', 'ready');
      } else {
        showState('none');
        setStatus(loadedSamples.length + ' samples loaded', 'ready');
      }
    } catch (error) {
      showState('error');
      setStatus(error && error.message ? error.message : 'Unable to load samples', 'error');
    }
  }

  function populateFilter() {
    const select = $('material-filter');
    if (!select) return;
    if (select.options.length <= 1) {
      Object.keys(MATERIALS).forEach((key) => {
        const option = document.createElement('option');
        option.value = key;
        option.textContent = MATERIALS[key];
        select.appendChild(option);
      });
    }
  }

  function init() {
    populateFilter();
    const connect = $('connect-wallet');
    if (connect) connect.addEventListener('click', connectWallet);
    const reload = $('reload-samples');
    if (reload) reload.addEventListener('click', loadSamples);
    const retry = $('retry-load');
    if (retry) retry.addEventListener('click', loadSamples);
    const filter = $('material-filter');
    if (filter) filter.addEventListener('change', () => renderSamples(loadedSamples));
    loadSamples();
  }

  const api = { connectWallet: connectWallet, loadSamples: loadSamples, renderTimeline: renderTimeline, setStatus: setStatus };
  window.RadiocarbonLabBookApp = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
