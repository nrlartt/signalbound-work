window.signalbook = (function () {
  'use strict';

  var CONTRACT_ADDRESS = '0x68BcEe3AC908BA80F8a249a551f5c8750D95632A';
  var RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  var CHAIN_ID = 11155111;
  var NETWORK_NAME = 'Ethereum Sepolia';

  var selectors = {
    entryCount: '0x0cbb0f83',
    entryOf: '0x2bb4350c',
    owner: '0x8da5cb5b',
    paused: '0x5c975abb'
  };

  var statusEl = document.getElementById('status');
  var contractAddressEl = document.getElementById('contractAddress');
  var pausedEl = document.getElementById('paused');
  var entryCountEl = document.getElementById('entryCount');
  var ownerEl = document.getElementById('owner');
  var connectBtn = document.getElementById('connect');
  var accountEl = document.getElementById('account');
  var entriesEl = document.getElementById('entries');
  var entriesEmptyEl = document.getElementById('entriesEmpty');

  var connectedAccount = null;
  var entryCountValue = 0;

  function setStatus(message, kind) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.className = 'status';
    if (kind) statusEl.classList.add(kind);
  }

  function hexToBytes(hex) {
    var h = hex.startsWith('0x') ? hex.slice(2) : hex;
    var bytes = [];
    for (var i = 0; i < h.length; i += 2) {
      bytes.push(parseInt(h.slice(i, i + 2), 16));
    }
    return bytes;
  }

  function bytesToHex(bytes) {
    var hex = '0x';
    for (var i = 0; i < bytes.length; i++) {
      var h = bytes[i].toString(16);
      if (h.length === 1) hex += '0';
      hex += h;
    }
    return hex;
  }

  function padLeftHex(hex, length) {
    var h = hex.startsWith('0x') ? hex.slice(2) : hex;
    while (h.length < length) h = '0' + h;
    return h;
  }

  function encodeUint256(value) {
    return padLeftHex(value.toString(16), 64);
  }

  function encodeBool(value) {
    return encodeUint256(value ? 1 : 0);
  }

  function encodeAddress(address) {
    return padLeftHex(address.slice(2), 64);
  }

  function decodeUint256(data) {
    var word = data.startsWith('0x') ? data.slice(2) : data;
    return BigInt('0x' + word);
  }

  function decodeBool(data) {
    return decodeUint256(data) !== 0n;
  }

  function decodeAddress(data) {
    var word = data.startsWith('0x') ? data.slice(2) : data;
    return '0x' + word.slice(-40);
  }

  function decodeString(data) {
    var hex = data.startsWith('0x') ? data.slice(2) : data;
    var offset = parseInt(hex.slice(64, 128), 16);
    var start = offset * 2;
    var length = parseInt(hex.slice(start + 64, start + 128), 16);
    var bytes = hexToBytes('0x' + hex.slice(start + 128, start + 128 + length * 2));
    var chars = [];
    for (var i = 0; i < bytes.length; i++) {
      chars.push(String.fromCharCode(bytes[i]));
    }
    return chars.join('');
  }

  function rpcCall(data, callback) {
    var body = JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'eth_call',
      params: [{ to: CONTRACT_ADDRESS, data: data }, 'latest']
    });
    fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: body
    })
      .then(function (response) {
        if (!response.ok) throw new Error('RPC status ' + response.status);
        return response.json();
      })
      .then(function (json) {
        if (json.error) throw new Error(json.error.message || 'RPC error');
        callback(null, json.result);
      })
      .catch(function (error) {
        callback(error, null);
      });
  }

  function readEntryCount(callback) {
    rpcCall(selectors.entryCount, function (error, result) {
      if (error) { callback(error); return; }
      var value = decodeUint256(result);
      callback(null, value);
    });
  }

  function readPaused(callback) {
    rpcCall(selectors.paused, function (error, result) {
      if (error) { callback(error); return; }
      callback(null, decodeBool(result));
    });
  }

  function readOwner(callback) {
    rpcCall(selectors.owner, function (error, result) {
      if (error) { callback(error); return; }
      callback(null, decodeAddress(result));
    });
  }

  function readEntry(id, callback) {
    var data = selectors.entryOf + encodeUint256(id);
    rpcCall(data, function (error, result) {
      if (error) { callback(error); return; }
      var author = decodeAddress(result);
      var message = decodeString(result);
      callback(null, { author: author, message: message });
    });
  }

  function formatAddress(address) {
    if (!address) return address;
    if (address.length <= 10) return address;
    return address.slice(0, 6) + '…' + address.slice(-4);
  }

  function decodeResult(selector, data) {
    if (selector === selectors.entryCount) return decodeUint256(data).toString();
    if (selector === selectors.paused) return decodeBool(data) ? 'true' : 'false';
    if (selector === selectors.owner) return decodeAddress(data);
    if (selector === selectors.entryOf) {
      return { author: decodeAddress(data), message: decodeString(data) };
    }
    return data;
  }

  function renderEntry(id, author, message) {
    var li = document.createElement('li');
    li.className = 'entry';
    li.setAttribute('aria-label', 'Entry ' + id);

    var idDiv = document.createElement('div');
    idDiv.className = 'id';
    idDiv.textContent = 'Entry ' + id;

    var authorDiv = document.createElement('div');
    authorDiv.className = 'author';
    authorDiv.textContent = author === '0x' + '0'.repeat(40) ? '(removed)' : formatAddress(author);

    var messageDiv = document.createElement('div');
    messageDiv.className = 'message';
    messageDiv.textContent = message;

    li.appendChild(idDiv);
    li.appendChild(authorDiv);
    li.appendChild(messageDiv);
    return li;
  }

  function renderEntries(count) {
    entriesEl.innerHTML = '';
    entriesEmptyEl.hidden = true;

    if (count === 0) {
      entriesEmptyEl.hidden = false;
      return;
    }

    var loaded = 0;
    var errorOccurred = false;

    function checkDone() {
      loaded++;
      if (loaded === count && !errorOccurred) {
        setStatus('Loaded ' + count + ' entr' + (count === 1 ? 'y' : 'ies'), 'ok');
      }
    }

    for (var id = 1; id <= count; id++) {
      readEntry(id, function (error, entry) {
        if (error) {
          errorOccurred = true;
          setStatus('Failed to read entry: ' + error.message, 'error');
          checkDone();
          return;
        }
        var li = renderEntry(id, entry.author, entry.message);
        entriesEl.appendChild(li);
        checkDone();
      });
    }
  }

  function render() {
    contractAddressEl.textContent = CONTRACT_ADDRESS;
    pausedEl.textContent = '…';
    entryCountEl.textContent = '…';
    ownerEl.textContent = '…';
    accountEl.textContent = connectedAccount ? formatAddress(connectedAccount) : 'Not connected';

    setStatus('Reading contract state…', 'loading');

    readPaused(function (error, paused) {
      if (error) {
        setStatus('Failed to read paused: ' + error.message, 'error');
        pausedEl.textContent = 'error';
      } else {
        pausedEl.textContent = paused ? 'true' : 'false';
      }
    });

    readEntryCount(function (error, count) {
      if (error) {
        setStatus('Failed to read entry count: ' + error.message, 'error');
        entryCountEl.textContent = 'error';
        return;
      }
      entryCountValue = Number(count);
      entryCountEl.textContent = entryCountValue;
      renderEntries(entryCountValue);
    });

    readOwner(function (error, owner) {
      if (error) {
        ownerEl.textContent = 'error';
      } else {
        ownerEl.textContent = formatAddress(owner);
      }
    });
  }

  function connect() {
    if (!window.ethereum) {
      setStatus('No Ethereum provider found. Install a wallet to connect.', 'error');
      return;
    }
    setStatus('Connecting wallet…', 'loading');
    window.ethereum.request({ method: 'eth_requestAccounts', params: [] })
      .then(function (accounts) {
        if (!accounts || accounts.length === 0) {
          setStatus('No accounts returned by wallet.', 'error');
          return;
        }
        connectedAccount = accounts[0];
        accountEl.textContent = formatAddress(connectedAccount);
        setStatus('Connected: ' + formatAddress(connectedAccount), 'ok');
      })
      .catch(function (error) {
        setStatus('Connection failed: ' + (error.message || error), 'error');
      });
  }

  function load() {
    render();
  }

  connectBtn.addEventListener('click', connect);

  return {
    connect: connect,
    load: load,
    render: render,
    formatAddress: formatAddress,
    decodeResult: decodeResult
  };
})();

document.addEventListener('DOMContentLoaded', function () {
  window.signalbook.load();
});