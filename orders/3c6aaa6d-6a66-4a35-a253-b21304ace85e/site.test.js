const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

test('water slider reports dry levels', async () => {
  const page = await loadPage({ root: __dirname });
  page.input('#waterSlider', '3');
  await page.flush();
  assert.equal(page.document.querySelector('#waterStatus').textContent, '3 of 5 levels submerged; 2 levels stay dry.');
  page.close();
});

test('quiz gives instant feedback and restarts', async () => {
  const page = await loadPage({ root: __dirname });
  await page.click('#quizContainer .question .options button:nth-child(2)');
  await page.flush();
  assert.match(page.document.querySelector('.feedback').textContent, /Correct\./);
  assert.match(page.document.querySelector('#quizScore').textContent, /Score: 1 \/ 5 \(1 answered\)/);

  await page.click('#restartQuiz');
  await page.flush();
  assert.match(page.document.querySelector('#quizScore').textContent, /Score: 0 \/ 5 \(0 answered\)/);
  assert.equal(page.document.querySelectorAll('.feedback').length, 0);
  page.close();
});
