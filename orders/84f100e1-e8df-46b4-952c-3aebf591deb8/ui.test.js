const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function keyEvent(page, type, code) {
  const event = new page.window.Event(type, { bubbles: true, cancelable: true });
  event.code = code;
  return event;
}

test('start button begins a flight', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('#start-button');
    await page.flush();
    assert.equal(page.document.getElementById('status').textContent, 'Flying...');
    assert.equal(page.document.getElementById('score-gauge').textContent, 'Score: 0');
  } finally {
    await page.close();
  }
});

test('keyboard rise input keeps the flight running', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('#start-button');
    await page.flush();
    const event = keyEvent(page, 'keydown', 'Space');
    page.document.dispatchEvent(event);
    await page.flush();
    assert.equal(page.document.getElementById('status').textContent, 'Flying...');
    const upEvent = keyEvent(page, 'keyup', 'Space');
    page.document.dispatchEvent(upEvent);
    await page.flush();
    assert.equal(page.document.getElementById('status').textContent, 'Flying...');
  } finally {
    await page.close();
  }
});

test('pause button pauses the flight', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('#start-button');
    await page.flush();
    await page.click('#pause-button');
    await page.flush();
    assert.equal(page.document.getElementById('status').textContent, 'Paused.');
  } finally {
    await page.close();
  }
});

test('restart button creates a fresh run after input', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.click('#start-button');
    await page.flush();
    const event = keyEvent(page, 'keydown', 'ArrowUp');
    page.document.dispatchEvent(event);
    await page.flush();
    await page.click('#restart-button');
    await page.flush();
    assert.equal(page.document.getElementById('status').textContent, 'Flying...');
    assert.equal(page.document.getElementById('score-gauge').textContent, 'Score: 0');
    assert.equal(page.document.getElementById('postcard-score').textContent, 'Score: 0');
  } finally {
    await page.close();
  }
});

test('snowy level can be selected and started', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    await page.select('#level-select', 'snowy');
    await page.click('#start-button');
    await page.flush();
    assert.equal(page.document.getElementById('status').textContent, 'Flying...');
    assert.equal(page.document.getElementById('postcard-level').textContent, 'Snowy Ascent');
  } finally {
    await page.close();
  }
});
