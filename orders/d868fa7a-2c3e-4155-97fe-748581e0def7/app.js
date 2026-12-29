(function () {
  'use strict';

  const CONTRACT_ADDRESS = '0xD172441b9BCdFD44B16318756422cE7918b14Bae';
  const RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  const SELECTORS = {
    accessionCount: '0xb9c3ee48',
    curator: '0xe66f53b7',
    getAccession: '0xd48d86ea'
  };

  let loadedAccessions = [];

  function word(value) {
    return BigInt(value).toString(16).padStart(64, '0');
  }

  function setStatus(message) {
    const status = document.getElementById('status');
    if (status) status.textContent = message;
  }

  async function rpcCall(data) {
    const response = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_call',
        params: [{ to: CONTRACT_ADDRESS, data: data }, 'latest']
      })
    });
    if (!response.ok) throw new Error('RPC request failed');
    const json = await response.json();
    if (json.error) throw new Error(json.error.message || 'RPC error');
    return json.result;
  }

  function decodeUint256(result) {
    let hex = result.replace(/^0x/, '');
    return BigInt('0x' + hex.slice(0, 64));
  }

  function decodeAddress(result) {
    const hex = result.replace(/^0x/, '');
    return '0x' + hex.slice(24, 64);
  }

  function decodeDynamicString(result, headStart) {
    let h = result.replace(/^0x/, '');
    const off = Number(BigInt('0x' + h.slice(headStart, headStart + 64))) * 2;
    const len = Number(BigInt('0x' + h.slice(off, off + 64)));
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = parseInt(h.slice(off + 64 + i * 2, off + 66 + i * 2), 16);
    }
    return new TextDecoder().decode(bytes);
  }

  function decodeAccession(result) {
    const h = result.replace(/^0x/, '');
    const codeWord = h.slice(0, 64);
    const seedCount = BigInt('0x' + h.slice(128, 192));
    const percent = BigInt('0x' + h.slice(192, 256));
    const flagged = BigInt('0x' + h.slice(256, 320)) !== 0n;
    const cropName = decodeDynamicString(result, 64);
    const codeBytes = new Uint8Array(16);
    for (let i = 0; i < 16; i++) {
      codeBytes[i] = parseInt(codeWord.slice(i * 2, i * 2 + 2), 16);
    }
    const code = new TextDecoder().decode(codeBytes).replace(/\u0000+$/g, '');
    return {
      code: code || '0x' + codeWord,
      cropName: cropName,
      seedCount: seedCount,
      lastGerminationPercent: percent,
      needsRegeneration: flagged
    };
  }

  function renderTable() {
    const body = document.getElementById('accessions-body');
    const empty = document.getElementById('empty-state');
    if (!body) return;
    body.innerHTML = '';
    let sort = document.getElementById('sort-accessions');
    let filter = document.getElementById('filter-accessions');
    const sortValue = sort ? sort.value : 'flagged-first';
    const filterValue = filter ? filter.value : 'all';

    let rows = loadedAccessions.slice();
    if (filterValue === 'flagged') rows = rows.filter(function (r) { return r.needsRegeneration; });
    if (filterValue === 'healthy') rows = rows.filter(function (r) { return !r.needsRegeneration; });
    rows.sort(function (a, b) {
      if (sortValue === 'flagged-first' && a.needsRegeneration !== b.needsRegeneration) {
        return a.needsRegeneration ? -1 : 1;
      }
      if (sortValue === 'code') return String(a.code).localeCompare(String(b.code));
      if (sortValue === 'crop') return String(a.cropName).localeCompare(String(b.cropName));
      if (sortValue === 'seeds') return Number(b.seedCount - a.seedCount);
      return 0;
    });

    rows.forEach(function (record) {
      const tr = document.createElement('tr');
      if (record.needsRegeneration) tr.className = 'flagged';
      const cells = [
        record.code,
        record.cropName,
        String(record.seedCount),
        String(record.lastGerminationPercent) + '%',
        record.needsRegeneration ? 'Yes' : 'No'
      ];
      cells.forEach(function (value) {
        const td = document.createElement('td');
        td.textContent = value;
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });

    if (empty) {
      empty.hidden = rows.length !== 0;
    }
  }

  function renderAccessions(records) {
    loadedAccessions = Array.isArray(records) ? records.slice() : [];
    renderTable();
  }

  async function load() {
    try {
      setStatus('Loading accessions...');
      const countResult = await rpcCall(SELECTORS.accessionCount);
      const curatorResult = await rpcCall(SELECTORS.curator);
      const count = decodeUint256(countResult);
      const curator = decodeAddress(curatorResult);
      const countEl = document.getElementById('accession-count');
      const curatorEl = document.getElementById('curator-address');
      if (countEl) countEl.textContent = String(count);
      if (curatorEl) curatorEl.textContent = curator;
      renderTable();
      if (count === 0n) {
        setStatus('No accessions registered yet');
      } else if (loadedAccessions.length === 0) {
        setStatus(String(count) + ' accessions on-chain. Enter a code to load details.');
      } else {
        setStatus(String(count) + ' accessions on-chain, ' + loadedAccessions.length + ' loaded');
      }
    } catch (error) {
      setStatus('Error loading accessions: ' + (error && error.message ? error.message : 'unknown error'));
      const retry = document.getElementById('refresh-accessions');
      if (retry) retry.focus();
    }
  }

  async function connectWallet() {
    if (!window.ethereum || !window.ethereum.request) {
      setStatus('Wallet provider not available');
      return;
    }
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts', params: [] });
      const account = Array.isArray(accounts) && accounts.length ? accounts[0] : 'Not connected';
      const el = document.getElementById('wallet-account');
      if (el) el.textContent = account;
    } catch (error) {
      setStatus('Wallet connection failed: ' + (error && error.message ? error.message : 'unknown error'));
    }
  }

  const App = {
    load: load,
    connectWallet: connectWallet,
    renderAccessions: renderAccessions,
    setStatus: setStatus,
    decodeAccession: decodeAccession
  };

  window.site = window.site || {};
  window.site.App = App;

  document.addEventListener('DOMContentLoaded', function () {
    const connect = document.getElementById('connect-wallet');
    if (connect) connect.addEventListener('click', connectWallet);
    const refresh = document.getElementById('refresh-accessions');
    if (refresh) refresh.addEventListener('click', load);
    const sort = document.getElementById('sort-accessions');
    if (sort) sort.addEventListener('change', function () { renderTable(); });
    const filter = document.getElementById('filter-accessions');
    if (filter) filter.addEventListener('change', function () { renderTable(); });
    load();
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = App;
  }
})();
