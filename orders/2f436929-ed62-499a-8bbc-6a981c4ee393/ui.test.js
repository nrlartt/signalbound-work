const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('restart resets the game after keyboard input and dredging', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    const keyEvent = new page.window.Event('keydown');
    keyEvent.key = 'ArrowRight';
    page.window.dispatchEvent(keyEvent);
    await page.flush();
    assert.equal(page.document.getElementById('innerFlow').textContent, '33');

    await page.click('#dredgeBtn');
    await page.flush();
    assert.equal(page.document.getElementById('siltDepth').textContent, '28');
    assert.equal(page.document.getElementById('budget').textContent, '7');
    assert.equal(page.document.getElementById('status').textContent, 'Silt dredged.');

    await page.click('#restartBtn');
    await page.flush();
    assert.equal(page.document.getElementById('season').textContent, '1');
    assert.equal(page.document.getElementById('score').textContent, '0');
    assert.equal(page.document.getElementById('innerFlow').textContent, '30');
    assert.equal(page.document.getElementById('siltDepth').textContent, '40');
    assert.equal(page.document.getElementById('budget').textContent, '8');
    assert.equal(page.document.getElementById('pauseBtn').textContent, 'Pause');
  } finally {
    page.close();
  }
});

test('pause control toggles and difficulty restart applies the selected level', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.select('#difficulty', 'hard');
    await page.click('#restartBtn');
    await page.flush();
    assert.equal(page.document.getElementById('budget').textContent, '5');

    await page.click('#pauseBtn');
    await page.flush();
    assert.equal(page.document.getElementById('pauseBtn').textContent, 'Resume');
  } finally {
    page.close();
  }
});
