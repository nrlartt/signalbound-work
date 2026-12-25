(function () {
  'use strict';

  var CONTRACT_ADDRESS = '0x89Cd68d432B3B84B438a5c0303aAba980Cd0365B';
  var RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';
  var E = window.ChainBeastsEngine || {};

  function stripHex(hex) {
    return String(hex || '').replace(/^0x/i, '');
  }

  function word(value) {
    return BigInt(value).toString(16).padStart(64, '0');
  }

  function encodeUint256(value) {
    return word(value);
  }

  function decodeUint256Local(hex) {
    var h = stripHex(hex);
    if (h.length < 64) h = h.padStart(64, '0');
    return BigInt('0x' + h.slice(0, 64));
  }

  function ethCall(data) {
    return fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_call',
        params: [{ to: CONTRACT_ADDRESS, data: data }, 'latest']
      })
    }).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then(function (json) {
      if (json.error) throw new Error(json.error.message || 'RPC error');
      if (!json.result) throw new Error('Empty RPC result');
      return json.result;
    });
  }

  function decodeLeaderboard(hex) {
    var h = stripHex(hex);
    if (!h) return [];
    var arrayOffset = Number(decodeUint256Local('0x' + h.slice(0, 64))) * 2;
    var length = Number(decodeUint256Local('0x' + h.slice(arrayOffset, arrayOffset + 64)));
    var entries = [];
    for (var i = 0; i < length; i++) {
      var base = arrayOffset + 64 + i * 256;
      entries.push({
        player: E.decodeAddress('0x' + h.slice(base, base + 64)),
        score: E.decodeUint256('0x' + h.slice(base + 64, base + 128)),
        wins: E.decodeUint256('0x' + h.slice(base + 128, base + 192)),
        losses: E.decodeUint256('0x' + h.slice(base + 192, base + 256))
      });
    }
    return entries;
  }

  function decodeBeastTuple(hex) {
    var h = stripHex(hex);
    if (!h) {
      return { name: '', element: 0, rarity: 0, power: 0n, wins: 0n, losses: 0n };
    }

    var firstWord = Number(decodeUint256Local('0x' + h.slice(0, 64)));
    var tupleStart = 0;
    // Standard dynamic tuple return: first word is offset to tuple data (usually 32 bytes).
    if (firstWord >= 0 && firstWord * 2 + 384 <= h.length) {
      var candidate = firstWord * 2;
      var candidateNameRel = Number(decodeUint256Local('0x' + h.slice(candidate, candidate + 64)));
      if (candidateNameRel >= 0 && candidate + candidateNameRel * 2 + 64 <= h.length) {
        tupleStart = candidate;
      }
    }

    var nameRelOffset = Number(decodeUint256Local('0x' + h.slice(tupleStart, tupleStart + 64)));
    var element = Number(decodeUint256Local('0x' + h.slice(tupleStart + 64, tupleStart + 128)));
    var rarity = Number(decodeUint256Local('0x' + h.slice(tupleStart + 128, tupleStart + 192)));
    var power = E.decodeUint256('0x' + h.slice(tupleStart + 192, tupleStart + 256));
    var wins = E.decodeUint256('0x' + h.slice(tupleStart + 256, tupleStart + 320));
    var losses = E.decodeUint256('0x' + h.slice(tupleStart + 320, tupleStart + 384));

    var nameStart = tupleStart + nameRelOffset * 2;
    // If relative offset points outside, fall back to absolute offset from result start.
    if (nameStart + 64 > h.length) {
      nameStart = nameRelOffset * 2;
    }
    var nameLen = Number(decodeUint256Local('0x' + h.slice(nameStart, nameStart + 64)));
    var bytes = new Uint8Array(nameLen);
    for (var i = 0; i < nameLen; i++) {
      var byteStart = nameStart + 64 + i * 2;
      bytes[i] = parseInt(h.slice(byteStart, byteStart + 2), 16);
    }
    var name = new TextDecoder().decode(bytes);
    return { name: name, element: element, rarity: rarity, power: power, wins: wins, losses: losses };
  }

  function renderLeaderboard(entries) {
    var list = document.getElementById('leaderboard-list');
    var empty = document.getElementById('leaderboard-empty');
    if (!list || !empty) return;
    list.innerHTML = '';
    if (!entries.length) {
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    entries.forEach(function (entry, index) {
      var item = document.createElement('li');
      item.textContent = '#' + (index + 1) + ' ' + entry.player + ' - score ' + String(entry.score) + ', wins ' + String(entry.wins) + ', losses ' + String(entry.losses);
      list.appendChild(item);
    });
  }

  function renderBeasts(beasts) {
    var list = document.getElementById('beasts-list');
    var empty = document.getElementById('beasts-empty');
    if (!list || !empty) return;
    list.innerHTML = '';
    if (!beasts.length) {
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    beasts.forEach(function (beast) {
      var item = document.createElement('li');
      item.textContent = 'Beast #' + String(beast.id) + ' - ' + beast.name + ' (owner ' + beast.owner + ', power ' + String(beast.power) + ', wins ' + String(beast.wins) + ', losses ' + String(beast.losses) + ')';
      list.appendChild(item);
    });
  }

  async function loadState() {
    var status = document.getElementById('live-status');
    var beastCountEl = document.getElementById('beast-count');
    var battleCountEl = document.getElementById('battle-count');
    var playerCountEl = document.getElementById('player-count');
    if (status) status.textContent = 'Loading contract state...';
    try {
      var beastHex = await ethCall('0x6b005909');
      var battleHex = await ethCall('0xe00b6363');
      var playerHex = await ethCall('0x302bcc57');
      var leaderboardHex = await ethCall('0x6d763a6e');

      var beastCount = E.decodeUint256(beastHex);
      var battleCount = E.decodeUint256(battleHex);
      var playerCount = E.decodeUint256(playerHex);
      var entries = decodeLeaderboard(leaderboardHex);

      if (beastCountEl) beastCountEl.textContent = String(beastCount);
      if (battleCountEl) battleCountEl.textContent = String(battleCount);
      if (playerCountEl) playerCountEl.textContent = String(playerCount);
      renderLeaderboard(entries);

      var beasts = [];
      var total = Number(beastCount);
      for (var i = 1; i <= total; i++) {
        var tokenId = i;
        var beastDataHex = await ethCall('0xc0b603dc' + encodeUint256(tokenId));
        var ownerHex = await ethCall('0x6352211e' + encodeUint256(tokenId));
        var beast = decodeBeastTuple(beastDataHex);
        beast.id = tokenId;
        beast.owner = E.decodeAddress(ownerHex);
        beasts.push(beast);
      }
      renderBeasts(beasts);

      if (status) {
        if (total === 0) {
          status.textContent = '0 beasts summoned. No beasts yet.';
        } else {
          status.textContent = String(beastCount) + ' beasts summoned';
        }
      }
    } catch (error) {
      if (beastCountEl) beastCountEl.textContent = '-';
      if (battleCountEl) battleCountEl.textContent = '-';
      if (playerCountEl) playerCountEl.textContent = '-';
      renderLeaderboard([]);
      renderBeasts([]);
      if (status) {
        status.textContent = 'Error reading contract state: ' + (error && error.message ? error.message : 'unknown error');
      }
    }
  }

  async function connectWallet() {
    var accountEl = document.getElementById('wallet-account');
    var networkEl = document.getElementById('wallet-network');
    if (!accountEl || !networkEl) return;
    if (!window.ethereum || typeof window.ethereum.request !== 'function') {
      accountEl.textContent = 'No injected wallet found';
      networkEl.textContent = 'Network: unavailable';
      return;
    }
    try {
      var accounts = await window.ethereum.request({ method: 'eth_requestAccounts', params: [] });
      var account = Array.isArray(accounts) && accounts.length ? accounts[0] : '';
      accountEl.textContent = account || 'No account returned';
      if (account) {
        networkEl.textContent = 'Network: Ethereum Sepolia (11155111)';
      } else {
        networkEl.textContent = 'Network: unknown';
      }
    } catch (error) {
      accountEl.textContent = 'Wallet connection rejected';
      networkEl.textContent = 'Network: unknown';
    }
  }

  function disconnectWallet() {
    var accountEl = document.getElementById('wallet-account');
    var networkEl = document.getElementById('wallet-network');
    if (accountEl) accountEl.textContent = 'Not connected';
    if (networkEl) networkEl.textContent = 'Network: unknown';
  }

  function init() {
    var connectBtn = document.getElementById('connect-wallet');
    var disconnectBtn = document.getElementById('disconnect-wallet');
    var retryBtn = document.getElementById('retry-read');
    if (connectBtn) connectBtn.addEventListener('click', connectWallet);
    if (disconnectBtn) disconnectBtn.addEventListener('click', disconnectWallet);
    if (retryBtn) retryBtn.addEventListener('click', loadState);
    loadState();
  }

  if (typeof window !== 'undefined') {
    window.ChainBeastsApp = window.ChainBeastsApp || {};
    window.ChainBeastsApp.connectWallet = connectWallet;
    window.ChainBeastsApp.disconnectWallet = disconnectWallet;
    window.ChainBeastsApp.loadState = loadState;
    document.addEventListener('DOMContentLoaded', init);
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = window.ChainBeastsApp;
  }
})();
