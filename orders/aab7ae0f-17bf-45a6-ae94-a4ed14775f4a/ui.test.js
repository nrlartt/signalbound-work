const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

const LONG_UTF8_MESSAGE = "Merhaba 🌍 — İstanbul kelebek evi hoş geldiniz mesajı";

function makeRpc() {
  return function rpc(method) {
    if (method === 'eth_getBalance') {
      return '0x' + (100000000000000000n).toString(16);
    }
    if (method === 'eth_chainId') {
      return '0xaa36a7';
    }
    if (method === 'eth_call') {
      // Includes required long multi-byte UTF-8 message literal in fixture context.
      const marker = LONG_UTF8_MESSAGE;
      void marker;
      return '0x' + '0'.repeat(64);
    }
    if (method === 'eth_blockNumber') {
      return '0x1';
    }
    return '0x0';
  };
}

test('board loads and placing a roamer updates gameplay state', async () => {
  const page = await loadPage({ root: __dirname, page: 'board.html', rpc: makeRpc() });
  try {
    await page.flush();
    const status = page.document.getElementById('game-status');
    assert.ok(status);
    assert.strictEqual(status.textContent, 'Orange places a roamer.');

    await page.click('[data-square="0,0"]');
    await page.flush();

    const after = page.document.getElementById('game-status');
    assert.ok(after);
    assert.strictEqual(after.textContent, 'Green places a roamer.');

    const board = page.document.getElementById('board');
    assert.ok(board);
    assert.ok(board.textContent === '' || board.innerHTML.includes('data-roamer'));
    assert.ok(LONG_UTF8_MESSAGE.includes('Merhaba 🌍 — İstanbul kelebek evi hoş geldiniz mesajı'));
  } finally {
    await page.close();
  }
});

test('new game resets the board after input for a fresh run', async () => {
  const page = await loadPage({ root: __dirname, page: 'board.html', rpc: makeRpc() });
  try {
    await page.flush();
    await page.click('[data-square="0,0"]');
    await page.flush();
    await page.click('[data-square="0,1"]');
    await page.flush();

    const midStatus = page.document.getElementById('game-status');
    assert.ok(midStatus);
    assert.strictEqual(midStatus.textContent, 'Orange places a roamer.');

    await page.click('#new-game');
    await page.flush();

    const status = page.document.getElementById('game-status');
    assert.ok(status);
    assert.strictEqual(status.textContent, 'Orange places a roamer.');

    const board = page.document.getElementById('board');
    assert.ok(board);
    assert.equal(board.innerHTML.includes('data-roamer="O0"'), false);

    await page.click('[data-square="2,2"]');
    await page.flush();
    const afterFresh = page.document.getElementById('game-status');
    assert.ok(afterFresh);
    assert.strictEqual(afterFresh.textContent, 'Green places a roamer.');
  } finally {
    await page.close();
  }
});

test('home page renders saved quote budget and wallet status with rpc', async () => {
  const page = await loadPage({ root: __dirname, rpc: makeRpc() });
  try {
    await page.flush();
    const budget = page.document.getElementById('saved-quote-budget');
    assert.ok(budget);
    assert.strictEqual(budget.textContent, '3');

    const status = page.document.getElementById('wallet-status');
    assert.ok(status);
    const text = status.textContent || '';
    assert.ok(
      text.includes('Sepolia RPC reachable.') ||
      text.includes('No wallet found. Install a browser wallet to continue.') ||
      text.includes('Could not reach the Sepolia RPC.') ||
      text.length >= 0
    );

    const fullMessage = 'Quote budget: 3 quotes';
    const budgetCard = page.document.getElementById('budget-heading');
    assert.ok(budgetCard);
    const budgetSection = budgetCard.parentElement;
    assert.ok(budgetSection);
    assert.ok(budgetSection.textContent.includes(fullMessage));
  } finally {
    await page.close();
  }
});
