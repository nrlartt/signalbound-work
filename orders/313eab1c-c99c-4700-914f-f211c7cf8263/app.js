(function () {
  const RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
  const CONTRACT = '0x2473544D4BC0A28e2c0b9a639178f776197dCc9a';
  const NOTE_COUNT_SELECTOR = '0x317a4c76';
  const LAST_NOTE_SELECTOR = '0x200894a9';

  const $ = (id) => document.getElementById(id);
  const statusEl = () => $('status');
  const accountEl = () => $('account');
  const noteCountEl = () => $('note-count');
  const lastNoteEl = () => $('last-note');
  const notesListEl = () => $('notes-list');
  const notesEmptyEl = () => $('notes-empty');
  const notesFilterEl = () => $('notes-filter');

  let account = null;
  let notes = [];

  function word(value) {
    return BigInt(value).toString(16).padStart(64, '0');
  }

  function renderStatus(message) {
    const el = statusEl();
    if (el) el.textContent = message;
  }

  async function rpc(method, params) {
    const response = await fetch(RPC, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })
    });
    if (!response.ok) throw new Error('RPC request failed');
    const json = await response.json();
    if (json.error) throw new Error(json.error.message || 'RPC error');
    return json.result;
  }

  function decodeUint(hex) {
    let h = hex.replace(/^0x/, '');
    return BigInt('0x' + h.slice(-64));
  }

  function decodeDynamicString(hex, offsetWords) {
    const h = hex.replace(/^0x/, '');
    const off = Number(BigInt('0x' + h.slice(offsetWords * 64, offsetWords * 64 + 64))) * 2;
    const len = Number(BigInt('0x' + h.slice(off, off + 64)));
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = parseInt(h.slice(off + 64 + i * 2, off + 66 + i * 2), 16);
    }
    return new TextDecoder().decode(bytes);
  }

  function decodeLog(log) {
    let data = (log.data || '0x').replace(/^0x/, '');
    const authorTopic = log.topics && log.topics[2] ? log.topics[2] : '';
    const author = '0x' + authorTopic.replace(/^0x/, '').slice(-40).padStart(40, '0');
    const message = decodeDynamicString('0x' + data, 0);
    const timestamp = Number(BigInt('0x' + data.slice(64, 128)));
    const id = log.topics && log.topics[1] ? Number(BigInt(log.topics[1])) : 0;
    return { id, author, message, timestamp };
  }

  function renderNotes() {
    const list = notesListEl();
    const empty = notesEmptyEl();
    let filter = notesFilterEl();
    if (!list) return;
    const selected = filter ? filter.value : '';
    const visible = selected ? notes.filter((note) => note.author.toLowerCase() === selected.toLowerCase()) : notes;
    list.innerHTML = '';
    visible.forEach((note) => {
      const item = document.createElement('li');
      item.textContent = '#' + note.id + ' ' + note.author + ': ' + note.message;
      list.appendChild(item);
    });
    if (empty) empty.hidden = visible.length !== 0;
  }

  function populateFilter() {
    let filter = notesFilterEl();
    if (!filter) return;
    const authors = Array.from(new Set(notes.map((note) => note.author)));
    filter.innerHTML = '<option value="">All authors</option>';
    authors.forEach((author) => {
      const option = document.createElement('option');
      option.value = author;
      option.textContent = author;
      filter.appendChild(option);
    });
  }

  async function readState() {
    renderStatus('Loading contract state…');
    noteCountEl().textContent = 'Loading…';
    lastNoteEl().textContent = 'Loading…';
    notesListEl().innerHTML = '';
    notesEmptyEl().hidden = true;

    try {
      const countHex = await rpc('eth_call', [{ to: CONTRACT, data: NOTE_COUNT_SELECTOR }, 'latest']);
      const count = decodeUint(countHex);
      noteCountEl().textContent = count.toString();

      if (account) {
        const data = LAST_NOTE_SELECTOR + word(account);
        const lastHex = await rpc('eth_call', [{ to: CONTRACT, data }, 'latest']);
        lastNoteEl().textContent = decodeUint(lastHex).toString();
      } else {
        lastNoteEl().textContent = 'Connect a wallet';
      }

      const logs = await rpc('eth_getLogs', [{ address: CONTRACT, fromBlock: '0x0', toBlock: 'latest' }]);
      notes = (logs || []).map(decodeLog).sort((a, b) => a.id - b.id);
      populateFilter();
      renderNotes();

      if (notes.length === 0) {
        renderStatus('0 notes posted');
      } else {
        renderStatus(notes.length + ' notes loaded');
      }
    } catch (error) {
      renderStatus('Error loading contract state: ' + (error && error.message ? error.message : 'unknown error'));
      noteCountEl().textContent = 'Error';
      lastNoteEl().textContent = 'Error';
    }
  }

  async function connectWallet() {
    if (!window.ethereum || !window.ethereum.request) {
      renderStatus('No wallet provider found');
      return;
    }
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts', params: [] });
      account = accounts && accounts[0] ? accounts[0] : null;
      accountEl().textContent = account || 'Not connected';
      await readState();
    } catch (error) {
      renderStatus('Wallet connection failed: ' + (error && error.message ? error.message : 'unknown error'));
    }
  }

  function init() {
    const connectButton = $('connect-wallet');
    const retryButton = $('retry');
    const filter = notesFilterEl();
    if (connectButton) connectButton.addEventListener('click', connectWallet);
    if (retryButton) retryButton.addEventListener('click', readState);
    if (filter) filter.addEventListener('change', renderNotes);
    accountEl().textContent = 'Not connected';
    readState();
  }

  window.SignalGuestbookApp = {
    init,
    connectWallet,
    readState,
    renderStatus
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
