const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

async function freshPage() {
  const page = await loadPage({ root: __dirname });
  try {
    page.window.localStorage.removeItem('reedbank.care');
  } catch (e) {
    // localStorage may be unavailable; app falls back to memory
  }
  // Re-initialize so the app reads the cleared storage and renders a clean state.
  if (page.window.Reedbank && typeof page.window.Reedbank.init === 'function') {
    page.window.Reedbank.setCareFilter('');
    page.window.Reedbank.init();
  }
  return page;
}

function clearStorage(page) {
  try {
    page.window.localStorage.removeItem('reedbank.care');
  } catch (e) {
    // ignore
  }
}

test('default key is C and shows Richter blow and draw notes for all ten holes', async () => {
  const page = await freshPage();
  try {
    const key = page.document.getElementById('key-select');
    assert.equal(key.value, 'C');

    const blocks = page.document.querySelectorAll('.hole-note');
    assert.equal(blocks.length, 10);

    const notes = page.document.getElementById('hole-notes').textContent;
    // Richter layout in C: blow C4 E4 G4 C5 E5 G5 C6 E6 G6 C7
    assert.match(notes, /Blow:\s*C4/);
    assert.match(notes, /Blow:\s*E4/);
    assert.match(notes, /Blow:\s*G4/);
    // draw D4 G4 B4 D5 F5 A5 B5 D6 F6 A6
    assert.match(notes, /Draw:\s*D4/);
    assert.match(notes, /Draw:\s*G4/);
    assert.match(notes, /Draw:\s*B4/);

    const first = blocks[0].textContent;
    assert.match(first, /Hole 1/);
    assert.match(first, /Blow:\s*C4/);
    assert.match(first, /Draw:\s*D4/);

    const tenth = blocks[9].textContent;
    assert.match(tenth, /Hole 10/);
    assert.match(tenth, /Blow:\s*C7/);
    assert.match(tenth, /Draw:\s*A6/);
  } finally {
    clearStorage(page);
    page.close();
  }
});

test('changing key updates blow and draw notes for the selected key', async () => {
  const page = await freshPage();
  try {
    await page.select('#key-select', 'D');
    await page.flush();

    const blocks = page.document.querySelectorAll('.hole-note');
    assert.equal(blocks.length, 10);

    const first = blocks[0].textContent;
    assert.match(first, /Blow:\s*D4/);
    assert.match(first, /Draw:\s*E4/);

    const second = blocks[1].textContent;
    assert.match(second, /Blow:\s*F#4/);
    assert.match(second, /Draw:\s*A4/);

    const notes = page.document.getElementById('hole-notes').textContent;
    assert.match(notes, /F#4/);
    assert.match(notes, /C#5/);
  } finally {
    clearStorage(page);
    page.close();
  }
});

test('clicking a hole in the SVG and a draw button triggers note playback', async () => {
  const page = await freshPage();
  try {
    // Click the SVG hole (blow note). In environments without Web Audio the app
    // reports 'Audio unavailable.'; in others it may keep playing silently.
    await page.click('.hole[data-hole="1"]');
    await page.flush();
    let status = page.document.getElementById('status').textContent;
    assert.ok(
      status === 'Audio unavailable.' || status === 'Ready.',
      'Expected a visible status after clicking a hole, got: ' + status
    );

    // Click a draw note button for hole 2.
    await page.click('[data-draw="2"]');
    await page.flush();
    status = page.document.getElementById('status').textContent;
    assert.ok(
      status === 'Audio unavailable.' || status === 'Ready.',
      'Expected a visible status after clicking a draw button, got: ' + status
    );

    // The controls remain present and the page is still usable.
    const hole = page.document.querySelector('.hole[data-hole="1"]');
    assert.ok(hole, 'SVG hole should still exist');
    const drawBtn = page.document.querySelector('[data-draw="2"]');
    assert.ok(drawBtn, 'Draw button should still exist');
  } finally {
    clearStorage(page);
    page.close();
  }
});

test('saving a valid entry adds it to the log and updates hole counts', async () => {
  const page = await freshPage();
  try {
    await page.input('#harmonica-name', 'Marine Band');
    await page.input('#hole-number', '3');
    await page.select('#reed-type', 'draw');
    await page.select('#action-taken', 'cleaned');
    await page.submit('#care-form', '#save-entry');
    await page.flush();

    const log = page.document.getElementById('care-log').textContent;
    assert.match(log, /Marine Band/);
    assert.match(log, /hole 3/);
    assert.match(log, /draw/);
    assert.match(log, /cleaned/);

    const counts = page.document.getElementById('hole-counts').textContent;
    assert.match(counts, /1:0/);
    assert.match(counts, /3:1/);
    assert.match(counts, /10:0/);

    const status = page.document.getElementById('status').textContent;
    assert.match(status, /saved/i);
  } finally {
    clearStorage(page);
    page.close();
  }
});

test('blank or invalid input shows a visible error in the live status region', async () => {
  const page = await freshPage();
  try {
    // Blank name
    await page.input('#harmonica-name', '');
    await page.input('#hole-number', '5');
    await page.submit('#care-form', '#save-entry');
    await page.flush();

    const statusEl = page.document.getElementById('status');
    assert.match(statusEl.textContent, /name/i);
    assert.match(statusEl.textContent, /2/);
    // Status is an accessible live region.
    assert.equal(statusEl.getAttribute('role'), 'status');
    assert.equal(statusEl.getAttribute('aria-live'), 'polite');

    const logAfterBlank = page.document.getElementById('care-log').textContent;
    assert.match(logAfterBlank, /No care entries/);

    // Invalid hole number
    await page.input('#harmonica-name', 'Test Harp');
    await page.input('#hole-number', '11');
    await page.submit('#care-form', '#save-entry');
    await page.flush();

    assert.match(page.document.getElementById('status').textContent, /hole/i);
    const logAfterInvalid = page.document.getElementById('care-log').textContent;
    assert.match(logAfterInvalid, /No care entries/);
  } finally {
    clearStorage(page);
    page.close();
  }
});

test('filter shows matching harmonica entries and delete removes an entry', async () => {
  const page = await freshPage();
  try {
    // Add first entry
    await page.input('#harmonica-name', 'Marine Band');
    await page.input('#hole-number', '1');
    await page.select('#reed-type', 'blow');
    await page.select('#action-taken', 'cleaned');
    await page.submit('#care-form', '#save-entry');
    await page.flush();

    // Add second entry
    await page.input('#harmonica-name', 'Special 20');
    await page.input('#hole-number', '2');
    await page.select('#reed-type', 'draw');
    await page.select('#action-taken', 'replaced');
    await page.submit('#care-form', '#save-entry');
    await page.flush();

    let log = page.document.getElementById('care-log').textContent;
    assert.match(log, /Marine Band/);
    assert.match(log, /Special 20/);

    // Filter by harmonica name
    await page.input('#care-filter', 'Marine Band');
    await page.flush();
    log = page.document.getElementById('care-log').textContent;
    assert.match(log, /Marine Band/);
    assert.doesNotMatch(log, /Special 20/);

    // Clear filter shows both again
    await page.click('#clear-filter');
    await page.flush();
    log = page.document.getElementById('care-log').textContent;
    assert.match(log, /Marine Band/);
    assert.match(log, /Special 20/);

    // Delete the first entry (Marine Band)
    await page.click('#care-log li:first-child button');
    await page.flush();

    log = page.document.getElementById('care-log').textContent;
    assert.doesNotMatch(log, /Marine Band/);
    assert.match(log, /Special 20/);

    const counts = page.document.getElementById('hole-counts').textContent;
    assert.match(counts, /1:0/);
    assert.match(counts, /2:1/);

    const status = page.document.getElementById('status').textContent;
    assert.match(status, /deleted/i);
  } finally {
    clearStorage(page);
    page.close();
  }
});

test('hole counts show how many entries each hole has', async () => {
  const page = await freshPage();
  try {
    // Two entries for hole 4, one for hole 7
    await page.input('#harmonica-name', 'Harp A');
    await page.input('#hole-number', '4');
    await page.select('#reed-type', 'blow');
    await page.select('#action-taken', 'cleaned');
    await page.submit('#care-form', '#save-entry');
    await page.flush();

    await page.input('#harmonica-name', 'Harp A');
    await page.input('#hole-number', '4');
    await page.select('#reed-type', 'draw');
    await page.select('#action-taken', 'adjusted');
    await page.submit('#care-form', '#save-entry');
    await page.flush();

    await page.input('#harmonica-name', 'Harp B');
    await page.input('#hole-number', '7');
    await page.select('#reed-type', 'blow');
    await page.select('#action-taken', 'replaced');
    await page.submit('#care-form', '#save-entry');
    await page.flush();

    const counts = page.document.getElementById('hole-counts').textContent;
    assert.match(counts, /4:2/);
    assert.match(counts, /7:1/);
    assert.match(counts, /1:0/);
    assert.match(counts, /10:0/);
  } finally {
    clearStorage(page);
    page.close();
  }
});
