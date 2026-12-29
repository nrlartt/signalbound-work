(function () {
  const CONTRACT_ADDRESS = '0xafAE89295C21B5235EAe1737700bA7a4A5449687';
  const RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  const STATUS_LABELS = ['Open', 'Restricted', 'Closed'];
  const word = (value) => BigInt(value).toString(16).padStart(64, '0');

  const accountEl = document.getElementById('account');
  const openCountEl = document.getElementById('open-count');
  const statusEl = document.getElementById('status');
  const galleriesEl = document.getElementById('galleries');
  const emptyEl = document.getElementById('empty-state');
  const errorEl = document.getElementById('error-state');
  const errorTextEl = document.getElementById('error-message');

  function setStatus(text) { statusEl.textContent = text; }

  function encodeUint8(value) { return word(value); }

  async function ethCall(data) {
    const response = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: CONTRACT_ADDRESS, data: data }, 'latest'] })
    });
    if (!response.ok) throw new Error('RPC request failed');
    const json = await response.json();
    if (json.error) throw new Error(json.error.message || 'RPC error');
    if (typeof json.result !== 'string') throw new Error('Invalid RPC result');
    return json.result.replace(/^0x/, '');
  }

  function decodeAddress(hex) { return '0x' + hex.slice(24, 64); }
  function decodeUint256(hex) { return BigInt('0x' + hex); }
  function decodeBytes(hex) {
    const offset = Number(BigInt('0x' + hex.slice(0, 64))) * 2;
    const length = Number(BigInt('0x' + hex.slice(offset, offset + 64)));
    const bytes = new Uint8Array(length);
    for (let i = 0; i < length; i++) bytes[i] = parseInt(hex.slice(offset + 64 + i * 2, offset + 66 + i * 2), 16);
    return new TextDecoder().decode(bytes);
  }

  function renderGallery(gallery, status, note, updatedAt) {
    const card = document.createElement('article');
    card.className = 'gallery-card';
    const title = document.createElement('h3');
    title.textContent = 'Gallery ' + gallery;
    const statusSpan = document.createElement('span');
    statusSpan.className = 'gallery-status ' + STATUS_LABELS[status].toLowerCase();
    statusSpan.textContent = STATUS_LABELS[status];
    const noteP = document.createElement('p');
    noteP.className = 'gallery-note';
    noteP.textContent = note || 'No note recorded.';
    const updatedP = document.createElement('p');
    updatedP.className = 'gallery-updated';
    updatedP.textContent = 'Last update: ' + (updatedAt === 0n ? 'Never' : new Date(Number(updatedAt) * 1000).toLocaleString());
    card.append(title, statusSpan, noteP, updatedP);
    return card;
  }

  async function loadState() {
    setStatus('Loading gallery state...');
    galleriesEl.innerHTML = '';
    emptyEl.hidden = true;
    errorEl.hidden = true;
    try {
      const inspectorHex = await ethCall('ed2cee9e');
      const inspector = decodeAddress(inspectorHex);
      const openCountHex = await ethCall('cfaf380e');
      openCountEl.textContent = decodeUint256(openCountHex).toString();
      const cards = [];
      for (let gallery = 1; gallery <= 5; gallery++) {
        const statusHex = await ethCall('6392d5aa' + encodeUint8(gallery));
        const noteHex = await ethCall('4279167e' + encodeUint8(gallery));
        const updatedHex = await ethCall('ba48616e' + encodeUint8(gallery));
        cards.push(renderGallery(gallery, Number(decodeUint256(statusHex)), decodeBytes(noteHex), decodeUint256(updatedHex)));
      }
      if (cards.length === 0) {
        emptyEl.hidden = false;
        setStatus('No galleries to display.');
      } else {
        cards.forEach((card) => galleriesEl.appendChild(card));
        setStatus('Gallery state ready. Inspector: ' + inspector);
      }
    } catch (error) {
      errorTextEl.textContent = error && error.message ? error.message : 'Unable to load gallery state.';
      errorEl.hidden = false;
      setStatus('Unable to load gallery state.');
    }
  }

  document.getElementById('connect-wallet').addEventListener('click', async function () {
    if (!window.ethereum || typeof window.ethereum.request !== 'function') {
      accountEl.textContent = 'No wallet provider found.';
      return;
    }
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts', params: [] });
      accountEl.textContent = Array.isArray(accounts) && accounts.length ? accounts[0] : 'Connected';
    } catch (error) {
      accountEl.textContent = error && error.message ? error.message : 'Wallet connection failed.';
    }
  });

  document.getElementById('refresh').addEventListener('click', loadState);
  document.getElementById('retry').addEventListener('click', loadState);
  loadState();
})();