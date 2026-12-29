const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('mode switching shows the selected experience', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('#modeGame');
    await page.flush();
    assert.equal(page.isHidden('#game'), false);
    assert.equal(page.isHidden('#simulator'), true);

    await page.click('#modeSimulator');
    await page.flush();
    assert.equal(page.isHidden('#simulator'), false);
    assert.equal(page.isHidden('#game'), true);
    page.assertHealthy();
  } finally {
    await page.close();
  }
});

test('simulator reset updates the status and water film', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    page.input('#rain', '100');
    page.input('#wind', '0');
    page.input('#cloud', '10');
    await page.click('#resetSim');
    await page.flush();

    assert.equal(page.document.querySelector('#rain').value, '35');
    assert.equal(page.document.querySelector('#wind').value, '18');
    assert.equal(page.document.querySelector('#cloud').value, '45');
    assert.match(page.document.querySelector('#simStatus').textContent, /Water film 42%/);
    assert.equal(page.document.querySelector('#waterFilm').style.opacity, '0.42');
    page.assertHealthy();
  } finally {
    await page.close();
  }
});

test('game start, planting, movement, and restart work', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('#modeGame');
    await page.click('#startGame');
    await page.flush();

    assert.match(page.document.querySelector('#gameStatus').textContent, /Plant markers/);
    assert.equal(page.document.querySelector('#score').textContent, '0');
    assert.equal(page.document.querySelector('#time').textContent, '60');

    await page.click('#plant');
    await page.flush();
    assert.equal(page.document.querySelector('#score').textContent, '10');
    assert.ok(page.document.querySelector('#gameGrid .cell.marker'));

    await page.click('#right');
    await page.flush();
    const cells = Array.from(page.document.querySelectorAll('#gameGrid .cell'));
    assert.equal(cells.findIndex((cell) => cell.classList.contains('rover')), 18);

    const ev = new page.window.Event('keydown', { bubbles: true });
    ev.key = 'ArrowDown';
    page.document.dispatchEvent(ev);
    await page.flush();
    const afterKeyboard = Array.from(page.document.querySelectorAll('#gameGrid .cell'));
    assert.equal(afterKeyboard.findIndex((cell) => cell.classList.contains('rover')), 25);

    await page.click('#restartGame');
    await page.flush();
    assert.equal(page.document.querySelector('#score').textContent, '0');
    assert.equal(page.document.querySelector('#time').textContent, '60');
    assert.equal(page.document.querySelectorAll('#gameGrid .cell.marker').length, 0);
    page.assertHealthy();
  } finally {
    await page.close();
  }
});
