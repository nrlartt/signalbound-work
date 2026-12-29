const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('safety quiz gives feedback for each answer', async () => {
  const page = await loadPage({ root: __dirname });
  await page.check('#quiz-open-field', true);
  assert.equal(
    page.document.getElementById('feedback-open-field').textContent,
    'Correct: choose a wide open field.'
  );
  await page.check('#quiz-bystanders', true);
  assert.equal(
    page.document.getElementById('feedback-bystanders').textContent,
    'Correct: check for bystanders.'
  );
  await page.check('#quiz-hard-surfaces', true);
  assert.equal(
    page.document.getElementById('feedback-hard-surfaces').textContent,
    'Correct: throw away from hard surfaces.'
  );
  page.close();
});

test('design page updates mass estimate and saves a named design', async () => {
  const page = await loadPage({ root: __dirname, page: 'design.html' });
  await page.input('#design-name', 'Balsa Light');
  await page.input('#wing-length', '200');
  await page.input('#elbow-angle', '110');
  await page.input('#thickness', '6');
  await page.select('#material', 'balsa');

  assert.equal(
    page.document.getElementById('mass-estimate').textContent,
    'Estimated mass: 15 g'
  );

  await page.submit('#design-form', '#save-design');
  assert.match(
    page.document.getElementById('design-status').textContent,
    /Saved Balsa Light/
  );
  assert.match(
    page.document.getElementById('saved-design-count').textContent,
    /1 of 8 designs saved/
  );

  await page.click('#reset-design');
  assert.equal(page.document.getElementById('design-name').value, '');
  await page.select('#saved-design-list', 'Balsa Light');
  await page.click('#load-design');
  assert.equal(page.document.getElementById('design-name').value, 'Balsa Light');
  assert.equal(page.document.getElementById('wing-length').value, '200');
  page.close();
});

test('carve page tracks progress and locks final balancing', async () => {
  const page = await loadPage({ root: __dirname, page: 'carve.html' });
  page.window.localStorage.setItem(
    'meridian.designs',
    JSON.stringify([
      {
        name: 'Test Wing',
        wingLength: 250,
        elbowAngle: 100,
        thickness: 6,
        material: 'plywood',
        progress: {}
      }
    ])
  );

  const select = page.document.getElementById('carve-design-select');
  select.innerHTML = '';
  const opt = page.document.createElement('option');
  opt.value = 'Test Wing';
  opt.textContent = 'Test Wing';
  select.appendChild(opt);
  await page.select('#carve-design-select', 'Test Wing');

  const balance = page.document.getElementById('stage-balance');
  assert.equal(balance.disabled, true);

  await page.check('#stage-trace', true);
  await page.check('#stage-rough-cut', true);
  await page.check('#stage-shape', true);
  await page.check('#stage-airfoil', true);
  await page.check('#stage-elbow', true);
  await page.check('#stage-smooth', true);

  assert.equal(balance.disabled, false);

  await page.check('#stage-balance', true);
  assert.equal(page.document.getElementById('progress-percent').textContent, '100');
  page.close();
});

test('throws page plots throws and shows return rates', async () => {
  const page = await loadPage({ root: __dirname, page: 'throws.html' });
  page.window.localStorage.setItem(
    'meridian.designs',
    JSON.stringify([
      {
        name: 'Returner',
        wingLength: 250,
        elbowAngle: 100,
        thickness: 6,
        material: 'plywood',
        progress: {}
      }
    ])
  );

  const select = page.document.getElementById('throw-design');
  select.innerHTML = '';
  const opt = page.document.createElement('option');
  opt.value = 'Returner';
  opt.textContent = 'Returner';
  select.appendChild(opt);
  await page.select('#throw-design', 'Returner');

  await page.input('#wind-speed', '3');
  await page.input('#throw-distance', '25');
  await page.select('#throw-outcome', 'Returned');
  await page.submit('#throw-form', '#record-throw');

  const dots = page.document.getElementById('throw-dots');
  assert.equal(dots.children.length, 1);

  const rates = page.document.getElementById('return-rates').textContent;
  assert.match(rates, /Returner: 100% returned \(1\/1\)/);
  page.close();
});
