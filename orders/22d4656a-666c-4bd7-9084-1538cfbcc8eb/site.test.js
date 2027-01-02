const test=require('node:test');
const assert=require('node:assert/strict');
const {loadPage}=require('./signalbound-browser.js');

test('Folio Pace presets update the timer display', async () => {
  const page=await loadPage({root:__dirname});
  await page.click('#preset-15');
  assert.equal(page.document.getElementById('timer-status').textContent, '15:00');
  await page.click('#preset-30');
  assert.equal(page.document.getElementById('timer-status').textContent, '30:00');
  await page.click('#preset-45');
  assert.equal(page.document.getElementById('timer-status').textContent, '45:00');
  page.close();
});

test('Start/Pause/Reset controls update their visible state', async () => {
  const page=await loadPage({root:__dirname});
  const toggle=page.document.getElementById('toggle');
  assert.equal(toggle.textContent, 'Start');
  await page.click('#toggle');
  assert.equal(toggle.textContent, 'Pause');
  await page.click('#toggle');
  assert.equal(toggle.textContent, 'Start');
  await page.click('#reset');
  assert.equal(page.document.getElementById('timer-status').textContent, '25:00');
  page.close();
});

test('keyboard shortcuts toggle and reset the timer', async () => {
  const page=await loadPage({root:__dirname});
  page.document.dispatchEvent(new page.window.KeyboardEvent('keydown', {code: 'Space', bubbles: true}));
  assert.equal(page.document.getElementById('toggle').textContent, 'Pause');
  page.document.dispatchEvent(new page.window.KeyboardEvent('keydown', {key: 'r', bubbles: true}));
  assert.equal(page.document.getElementById('toggle').textContent, 'Start');
  assert.equal(page.document.getElementById('timer-status').textContent, '25:00');
  page.close();
});

test('page counter increments, decrements, and persists', async () => {
  const page=await loadPage({root:__dirname});
  assert.equal(page.document.getElementById('pages-count').textContent, '0');
  await page.click('#page-inc');
  await page.click('#page-inc');
  assert.equal(page.document.getElementById('pages-count').textContent, '2');
  await page.click('#page-dec');
  assert.equal(page.document.getElementById('pages-count').textContent, '1');
  assert.equal(page.window.localStorage.getItem('folio-pace-pages'), '1');
  page.close();
});

test('theme toggle switches the dark class', async () => {
  const page=await loadPage({root:__dirname});
  assert.equal(page.document.body.classList.contains('dark'), false);
  await page.click('#theme');
  assert.equal(page.document.body.classList.contains('dark'), true);
  await page.click('#theme');
  assert.equal(page.document.body.classList.contains('dark'), false);
  page.close();
});

test('empty session state is shown initially', async () => {
  const page=await loadPage({root:__dirname});
  assert.equal(page.isHidden('#empty-sessions'), false);
  assert.equal(page.document.getElementById('session-list').children.length, 0);
  page.close();
});
