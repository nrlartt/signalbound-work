const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function word(value) {
  return BigInt(value).toString(16).padStart(64, '0');
}

function encodeUint256(value) {
  return word(value);
}

function encodeAddress(address) {
  const clean = String(address).toLowerCase().replace(/^0x/, '');
  return clean.padStart(64, '0');
}

function encodeString(value) {
  const bytes = Buffer.from(String(value), 'utf8');
  const length = bytes.length;
  const paddedLength = Math.ceil(length / 32) * 32;
  const padded = Buffer.alloc(paddedLength);
  bytes.copy(padded);
  return word(length) + padded.toString('hex');
}

function encodeTupleWithString(name, element, rarity, power, wins, losses) {
  const headSize = 6 * 32;
  const nameOffset = word(headSize);
  const head = [
    nameOffset,
    word(element),
    word(rarity),
    word(power),
    word(wins),
    word(losses)
  ].join('');
  const tail = encodeString(name);
  const tupleBody = head + tail;
  return '0x' + word(32) + tupleBody;
}

function encodeLeaderboard(entries) {
  const offset = word(32);
  const count = word(entries.length);
  let body = count;
  for (const entry of entries) {
    body += encodeAddress(entry.player);
    body += word(entry.score);
    body += word(entry.wins);
    body += word(entry.losses);
  }
  return '0x' + offset + body;
}

function makeRpcFixture(options) {
  const beastCount = options && typeof options.beastCount === 'number' ? options.beastCount : 0;
  const battleCount = options && typeof options.battleCount === 'number' ? options.battleCount : 0;
  const playerCount = options && typeof options.playerCount === 'number' ? options.playerCount : 0;
  const leaderboard = options && Array.isArray(options.leaderboard) ? options.leaderboard : [];
  const beasts = options && Array.isArray(options.beasts) ? options.beasts : [];
  const fail = options && options.fail === true;

  return async function rpc(method, params) {
    if (fail) {
      throw new Error('RPC unavailable');
    }
    if (method !== 'eth_call') {
      throw new Error('Unsupported method');
    }
    const call = params && params[0] ? params[0] : {};
    const data = String(call.data || '').toLowerCase();

    if (data.startsWith('0x6b005909')) {
      return '0x' + word(beastCount);
    }
    if (data.startsWith('0xe00b6363')) {
      return '0x' + word(battleCount);
    }
    if (data.startsWith('0x302bcc57')) {
      return '0x' + word(playerCount);
    }
    if (data.startsWith('0x6d763a6e')) {
      return encodeLeaderboard(leaderboard);
    }
    if (data.startsWith('0xc0b603dc')) {
      const tokenId = Number(BigInt('0x' + data.slice(10)));
      const beast = beasts.find((item) => item.id === tokenId);
      if (!beast) {
        throw new Error('Unknown beast');
      }
      return encodeTupleWithString(beast.name, beast.element, beast.rarity, beast.power, beast.wins, beast.losses);
    }
    if (data.startsWith('0x6352211e')) {
      const tokenId = Number(BigInt('0x' + data.slice(10)));
      const beast = beasts.find((item) => item.id === tokenId);
      if (!beast) {
        throw new Error('Unknown owner');
      }
      return '0x' + encodeAddress(beast.owner);
    }
    if (data.startsWith('0x06fdde03')) {
      return '0x' + word(32) + encodeString('ChainBeasts');
    }
    throw new Error('Unexpected selector');
  };
}

test('renders empty contract state and settled status', async () => {
  const page = await loadPage({
    root: __dirname,
    rpc: makeRpcFixture({ beastCount: 0, battleCount: 0, playerCount: 0, leaderboard: [], beasts: [] })
  });
  try {
    await page.flush();
    await page.flush();
    const beastCount = page.document.getElementById('beast-count').textContent;
    const battleCount = page.document.getElementById('battle-count').textContent;
    const playerCount = page.document.getElementById('player-count').textContent;
    const status = page.document.getElementById('live-status').textContent;
    const leaderboard = page.document.getElementById('leaderboard-list').textContent;
    const beasts = page.document.getElementById('beasts-list').textContent;

    assert.strictEqual(beastCount, '0');
    assert.strictEqual(battleCount, '0');
    assert.strictEqual(playerCount, '0');
    assert.ok(status.includes('0 beasts summoned'));
    assert.ok(!status.toLowerCase().includes('loading'));
    assert.ok(page.document.getElementById('leaderboard-empty').hidden === false);
    assert.ok(page.document.getElementById('beasts-empty').hidden === false);
    assert.strictEqual(leaderboard.trim(), '');
    assert.strictEqual(beasts.trim(), '');
  } finally {
    await page.close();
  }
});

test('renders populated beast record with decoded owner and full UTF-8 name', async () => {
  const longName = 'Aşil the Ember Guardian 🌋 of İstanbul and beyond';
  const owner = '0x9ec5647f6f553cfc734c3e8d54b6c0c36585e3e6';
  const page = await loadPage({
    root: __dirname,
    rpc: makeRpcFixture({
      beastCount: 1,
      battleCount: 2,
      playerCount: 1,
      leaderboard: [
        { player: owner, score: 18, wins: 1, losses: 0 }
      ],
      beasts: [
        { id: 1, owner: owner, name: longName, element: 0, rarity: 2, power: 70, wins: 1, losses: 0 }
      ]
    })
  });
  try {
    await page.flush();
    await page.flush();
    await page.flush();

    const beastCount = page.document.getElementById('beast-count').textContent;
    const battleCount = page.document.getElementById('battle-count').textContent;
    const playerCount = page.document.getElementById('player-count').textContent;
    const status = page.document.getElementById('live-status').textContent;
    const beastsText = page.document.getElementById('beasts-list').textContent;
    const leaderboardText = page.document.getElementById('leaderboard-list').textContent;

    assert.strictEqual(beastCount, '1');
    assert.strictEqual(battleCount, '2');
    assert.strictEqual(playerCount, '1');
    assert.ok(status.includes('1 beasts summoned'));
    assert.ok(beastsText.includes(owner));
    assert.ok(beastsText.includes(longName));
    assert.ok(leaderboardText.includes(owner));
    assert.ok(leaderboardText.includes('score 18'));
  } finally {
    await page.close();
  }
});

test('connect and disconnect wallet buttons update visible state', async () => {
  const owner = '0x9ec5647f6f553cfc734c3e8d54b6c0c36585e3e6';
  const page = await loadPage({
    root: __dirname,
    rpc: makeRpcFixture({ beastCount: 0, battleCount: 0, playerCount: 0, leaderboard: [], beasts: [] })
  });
  try {
    await page.flush();
    page.window.ethereum = {
      request: async function (request) {
        if (request && request.method === 'eth_requestAccounts') {
          return [owner];
        }
        throw new Error('Unsupported request');
      }
    };

    await page.click('#connect-wallet');
    await page.flush();
    assert.strictEqual(page.document.getElementById('wallet-account').textContent, owner);
    assert.ok(page.document.getElementById('wallet-network').textContent.includes('11155111'));

    await page.click('#disconnect-wallet');
    await page.flush();
    assert.strictEqual(page.document.getElementById('wallet-account').textContent, 'Not connected');
    assert.ok(page.document.getElementById('wallet-network').textContent.includes('unknown'));
  } finally {
    await page.close();
  }
});

test('failing RPC shows error and retry control reloads data', async () => {
  let fail = true;
  const owner = '0x9ec5647f6f553cfc734c3e8d54b6c0c36585e3e6';
  const page = await loadPage({
    root: __dirname,
    rpc: async function (method, params) {
      if (fail) {
        throw new Error('RPC unavailable');
      }
      return makeRpcFixture({
        beastCount: 1,
        battleCount: 0,
        playerCount: 1,
        leaderboard: [{ player: owner, score: 10, wins: 1, losses: 0 }],
        beasts: [{ id: 1, owner: owner, name: 'Retry Çığ Beast', element: 1, rarity: 1, power: 25, wins: 1, losses: 0 }]
      })(method, params);
    }
  });
  try {
    await page.flush();
    await page.flush();
    const status = page.document.getElementById('live-status').textContent;
    assert.ok(status.toLowerCase().includes('error'));
    assert.ok(!status.toLowerCase().includes('loading contract state...') || status.toLowerCase().includes('error'));
    const retryButton = page.document.getElementById('retry-read');
    assert.ok(retryButton);

    fail = false;
    await page.click('#retry-read');
    await page.flush();
    await page.flush();
    await page.flush();

    const statusAfter = page.document.getElementById('live-status').textContent;
    assert.ok(statusAfter.includes('1 beasts summoned'));
    assert.strictEqual(page.document.getElementById('beast-count').textContent, '1');
    assert.ok(page.document.getElementById('beasts-list').textContent.includes('Retry Çığ Beast'));
  } finally {
    await page.close();
  }
});
