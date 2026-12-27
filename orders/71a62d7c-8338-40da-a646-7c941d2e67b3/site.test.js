const test=require('node:test');
const assert=require('node:assert/strict');
const {loadPage}=require('./signalbound-browser.js');

test('dashboard renders counts and carousel svg', async () => {
  const page=await loadPage({root:__dirname});
  assert.match(page.document.getElementById('ready-count').textContent, /Horses ready: 6/);
  assert.match(page.document.getElementById('open-repairs').textContent, /Open repairs: 0/);
  assert.ok(page.document.querySelector('#carousel-svg svg'));
  page.close();
});

test('night lights mode toggles and persists', async () => {
  const page=await loadPage({root:__dirname});
  await page.click('#night-toggle');
  assert.ok(page.document.body.classList.contains('night'));
  assert.equal(page.window.localStorage.getItem('fair.night'), '1');
  page.close();
});

test('horse status update is saved', async () => {
  const page=await loadPage({root:__dirname, page:'horses.html'});
  const select=page.document.querySelector('#horse-list select');
  page.input('#horse-search', 'Dapple');
  await page.flush();
  select.value='Stored';
  select.dispatchEvent(new page.window.Event('change'));
  await page.flush();
  const stored=JSON.parse(page.window.localStorage.getItem('fair.horses'));
  assert.equal(stored.find(h => h.name === 'Dapple').status, 'Stored');
  page.close();
});

test('lights validation and bulb warning', async () => {
  const page=await loadPage({root:__dirname, page:'lights.html'});
  page.input('#bulbs', '99');
  page.input('#light-date', '2025-02-02');
  await page.submit('#light-form', 'button[type="submit"]');
  assert.equal(page.document.getElementById('light-message').textContent, 'Enter 0 to 40 bulbs out.');
  page.input('#bulbs', '5');
  await page.submit('#light-form', 'button[type="submit"]');
  assert.match(page.document.getElementById('light-list').textContent, /Replace bulbs\./);
  page.close();
});

test('ride session refuses when fewer than four horses ready', async () => {
  const page=await loadPage({root:__dirname, page:'sessions.html'});
  page.window.localStorage.setItem('fair.horses', JSON.stringify([{id:1,name:'Dapple',row:'Inner',status:'Ready'},{id:2,name:'Blossom',row:'Outer',status:'Repair'}]));
  page.input('#session-date', '2025-02-03');
  page.input('#riders', '10');
  page.input('#minutes', '5');
  await page.submit('#session-form', 'button[type="submit"]');
  assert.equal(page.document.getElementById('session-message').textContent, 'Not enough horses ready.');
  page.close();
});

test('weather stop marks close the ride at 35 km/h', async () => {
  const page=await loadPage({root:__dirname, page:'weather.html'});
  page.input('#weather-date', '2025-02-04');
  page.input('#wind', '40');
  page.input('#reason', 'High wind');
  await page.submit('#weather-form', 'button[type="submit"]');
  assert.match(page.document.getElementById('weather-list').textContent, /Close the ride\./);
  page.close();
});

test('repair log saves and marks done', async () => {
  const page=await loadPage({root:__dirname, page:'repairs.html'});
  page.input('#repair-note', 'Replace bearing');
  page.input('#repair-date', '2025-02-05');
  await page.submit('#repair-form', 'button[type="submit"]');
  assert.match(page.document.getElementById('repair-list').textContent, /Replace bearing/);
  await page.click('#repair-list button');
  assert.match(page.document.getElementById('repair-list').textContent, /\(done\)/);
  page.close();
});

test('export table filters and csv button exists', async () => {
  const page=await loadPage({root:__dirname, page:'export.html'});
  await page.select('#export-filter', 'light');
  await page.flush();
  assert.ok(page.document.querySelector('#export-table tbody tr'));
  assert.ok(page.document.getElementById('export-csv'));
  page.close();
});
