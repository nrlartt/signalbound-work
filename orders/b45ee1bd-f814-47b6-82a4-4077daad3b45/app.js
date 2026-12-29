(function () {
  const CONTRACT_ADDRESS = '0x94C9dc3f52B9C4e57a778369FeFc69f659b1b66f';
  const RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  const word = (value) => BigInt(value).toString(16).padStart(64, '0');
  const selectors = {
    masterBuilder: '0x3a648eb8',
    sessionCount: '0x73cd8336',
    getSession: '0x402ff0db',
    getNotes: '0xc9b9307a',
    getPipe: '0xe0879b9d'
  };

  function encodeUint256(value) { return word(value); }

  async function rpcCall(data) {
    const response = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: CONTRACT_ADDRESS, data: data }, 'latest'] })
    });
    if (!response.ok) throw new Error('RPC request failed');
    const json = await response.json();
    if (json.error) throw new Error(json.error.message || 'RPC error');
    return json.result;
  }

  function decodeAddress(hexWord) {
    return '0x' + hexWord.slice(24, 64);
  }

  function decodeBool(hexWord) {
    return BigInt('0x' + hexWord) !== 0n;
  }

  function decodeUint256(hexWord) {
    return Number(BigInt('0x' + hexWord));
  }

  function decodeInt8(hexWord) {
    const value = Number(BigInt('0x' + hexWord));
    return value >= 128 ? value - 256 : value;
  }

  function decodeBytes32String(hexWord) {
    const bytes = [];
    for (let i = 0; i < 32; i++) {
      const byte = parseInt(hexWord.slice(i * 2, i * 2 + 2), 16);
      if (byte === 0) break;
      bytes.push(byte);
    }
    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  function decodeDynamicUint8Array(result) {
    let h = result.replace(/^0x/, '');
    const offset = Number(BigInt('0x' + h.slice(0, 64))) * 2;
    const length = Number(BigInt('0x' + h.slice(offset, offset + 64)));
    const values = [];
    for (let i = 0; i < length; i++) {
      const itemOffset = offset + 64 + i * 64;
      values.push(Number(BigInt('0x' + h.slice(itemOffset, itemOffset + 64))));
    }
    return values;
  }

  function decodeSession(result) {
    let h = result.replace(/^0x/, '');
    return {
      tuner: decodeAddress(h.slice(0, 64)),
      stopName: decodeBytes32String(h.slice(64, 128)),
      organId: decodeUint256(h.slice(128, 192)),
      closed: decodeBool(h.slice(192, 256)),
      satisfactory: decodeBool(h.slice(256, 320)),
      pipeCount: decodeUint256(h.slice(320, 384))
    };
  }

  function createApp(rootDocument) {
    const doc = rootDocument || document;
    const status = doc.getElementById('status');
    const sessionList = doc.getElementById('session-list');
    const emptyState = doc.getElementById('empty-state');
    const errorState = doc.getElementById('error-state');
    const retryButton = doc.getElementById('retry');
    const sessionCountEl = doc.getElementById('session-count');
    const detailSection = doc.getElementById('session-detail');
    const accountEl = doc.getElementById('account');
    const connectButton = doc.getElementById('connect-wallet');

    function setStatus(text) {
      if (status) status.textContent = text;
    }

    function showEmpty() {
      if (emptyState) emptyState.hidden = false;
      if (errorState) errorState.hidden = true;
      if (sessionList) sessionList.innerHTML = '';
    }

    function showError() {
      if (errorState) errorState.hidden = false;
      if (emptyState) emptyState.hidden = true;
    }

    async function loadSessionCount() {
      let result = await rpcCall(selectors.sessionCount);
      let count = decodeUint256(result.replace(/^0x/, ''));
      if (sessionCountEl) sessionCountEl.textContent = String(count);
      return count;
    }

    async function loadSession(sessionId) {
      let result = await rpcCall(selectors.getSession + encodeUint256(sessionId));
      return decodeSession(result.replace(/^0x/, ''));
    }

    async function loadNotes(sessionId) {
      let result = await rpcCall(selectors.getNotes + encodeUint256(sessionId));
      return decodeDynamicUint8Array(result.replace(/^0x/, ''));
    }

    async function loadPipe(sessionId, note) {
      const result = await rpcCall(selectors.getPipe + encodeUint256(sessionId) + word(note));
      const h = result.replace(/^0x/, '');
      return {
        before: decodeInt8(h.slice(0, 64)),
        after: decodeInt8(h.slice(64, 128)),
        exists: decodeBool(h.slice(128, 192))
      };
    }

    async function renderSession(sessionId) {
      let session = await loadSession(sessionId);
      doc.getElementById('session-stop').textContent = session.stopName;
      doc.getElementById('session-organ').textContent = String(session.organId);
      doc.getElementById('session-tuner').textContent = session.tuner;
      doc.getElementById('session-closed').textContent = session.closed ? 'Yes' : 'No';
      doc.getElementById('session-satisfactory').textContent = session.satisfactory ? 'Yes' : 'No';

      const notes = await loadNotes(sessionId);
      const tbody = doc.getElementById('pipe-table-body');
      tbody.innerHTML = '';
      const keyboard = doc.getElementById('piano-keyboard');
      keyboard.innerHTML = '';

      for (const note of notes) {
        const pipe = await loadPipe(sessionId, note);
        const row = doc.createElement('tr');
        const noteCell = doc.createElement('td');
        noteCell.textContent = String(note);
        const beforeCell = doc.createElement('td');
        beforeCell.textContent = String(pipe.before);
        const afterCell = doc.createElement('td');
        afterCell.textContent = String(pipe.after);
        row.appendChild(noteCell);
        row.appendChild(beforeCell);
        row.appendChild(afterCell);
        tbody.appendChild(row);

        const key = doc.createElement('div');
        key.className = 'key ' + (Math.abs(pipe.after) <= 5 ? 'ok' : 'bad');
        key.textContent = String(note);
        keyboard.appendChild(key);
      }

      detailSection.hidden = false;
    }

    async function loadSessions() {
      try {
        setStatus('Loading sessions...');
        if (emptyState) emptyState.hidden = true;
        if (errorState) errorState.hidden = true;
        if (sessionList) sessionList.innerHTML = '';
        const count = await loadSessionCount();
        if (count === 0) {
          showEmpty();
          setStatus('0 sessions recorded');
          return;
        }
        for (let i = 1; i <= count; i++) {
          const sessionId = i;
          const session = await loadSession(sessionId);
          const item = doc.createElement('li');
          item.tabIndex = 0;
          item.textContent = session.stopName + ' (organ ' + session.organId + ')';
          item.addEventListener('click', function () {
            renderSession(sessionId).catch(function (error) {
              setStatus('Unable to read session: ' + error.message);
            });
          });
          sessionList.appendChild(item);
        }
        setStatus(count + ' sessions recorded');
      } catch (error) {
        showError();
        setStatus('Unable to read sessions: ' + error.message);
      }
    }

    function init() {
      if (connectButton) {
        connectButton.addEventListener('click', async function () {
          if (!window.ethereum || !window.ethereum.request) {
            accountEl.textContent = 'No wallet found';
            return;
          }
          try {
            const accounts = await window.ethereum.request({ method: 'eth_requestAccounts', params: [] });
            accountEl.textContent = accounts && accounts.length ? accounts[0] : 'Not connected';
          } catch (error) {
            accountEl.textContent = 'Connection failed';
          }
        });
      }
      if (retryButton) {
        retryButton.addEventListener('click', function () {
          loadSessions();
        });
      }
      loadSessions();
    }

    return { init: init, loadSessions: loadSessions, renderSession: renderSession };
  }

  const app = createApp(typeof document !== 'undefined' ? document : null);
  window.OrganTuningJournalApp = app;

  if (typeof document !== 'undefined') {
    const start = function () { app.init(); };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start);
    } else {
      start();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { createApp: createApp };
  }
})();
