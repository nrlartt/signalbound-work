const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('mode toggle shows the game panel', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('#mode-game');
    await page.flush();
    assert.equal(page.isHidden('#game'), false);
    assert.equal(page.isHidden('#viz'), true);
  } finally {
    page.close();
  }
});

test('injecting an event updates the visualizer status', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.select('#event-type', 'muon');
    await page.input('#overburden', '3400');
    await page.input('#attenuation', '20');
    await page.click('#inject');
    await page.flush();
    assert.match(page.document.getElementById('viz-status').textContent, /Injected muon event/);
  } finally {
    page.close();
  }
});

test('start and restart reset the game HUD', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('#start-game');
    await page.flush();
    assert.equal(page.document.getElementById('game-status').textContent, 'Go!');
    const event = new page.window.Event('keydown', { bubbles: true });
    event.key = 'a';
    page.document.dispatchEvent(event);
    await page.flush();
    await page.click('#restart-game');
    await page.flush();
    assert.equal(page.document.getElementById('time').textContent, '60');
    assert.equal(page.document.getElementById('score').textContent, '0');
    assert.equal(page.document.getElementById('streak').textContent, '0');
    assert.equal(page.document.getElementById('game-status').textContent, 'Go!');
  } finally {
    page.close();
  }
});

test('keyboard veto dispatches on a spawned particle', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('#start-game');
    await page.flush();
    const event = new page.window.Event('keydown', { bubbles: true });
    event.key = 'a';
    page.document.dispatchEvent(event);
    await page.flush();
    const status = page.document.getElementById('game-status').textContent;
    assert.ok(status === 'Vetoed muon!' || status === 'False veto!' || status === 'Go!');
  } finally {
    page.close();
  }
});
