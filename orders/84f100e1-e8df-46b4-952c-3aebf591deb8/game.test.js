const test = require('node:test');
const assert = require('node:assert/strict');
const DriftGame = require('./game.js');

test('createGame initializes a ready daytime run', () => {
  const state = DriftGame.createGame('daytime');
  assert.equal(state.level.id, 'daytime');
  assert.equal(state.status, 'ready');
  assert.equal(state.score, 0);
  assert.deepEqual(state.collected, []);
  assert.equal(state.balloon.x, 120);
  assert.equal(state.balloon.y, 300);
});

test('unknown level falls back to daytime', () => {
  const state = DriftGame.createGame('does-not-exist');
  assert.equal(state.level.id, 'daytime');
});

test('update starts running and applies rise input', () => {
  const state = DriftGame.createGame('daytime');
  DriftGame.update(state, 0.1, { rise: true });
  assert.equal(state.status, 'running');
  assert.ok(state.balloon.vy < 0);
  assert.ok(state.balloon.y < 300);
});

test('update applies gravity when not rising', () => {
  const state = DriftGame.createGame('daytime');
  DriftGame.update(state, 0.1, {});
  assert.equal(state.status, 'running');
  assert.ok(state.balloon.vy > 0);
  assert.ok(state.balloon.y > 300);
});

test('update pauses and does not advance', () => {
  const state = DriftGame.createGame('daytime');
  state.paused = true;
  const beforeTime = state.time;
  const beforeY = state.balloon.y;
  DriftGame.update(state, 0.5, { rise: true });
  assert.equal(state.status, 'paused');
  assert.equal(state.time, beforeTime);
  assert.equal(state.balloon.y, beforeY);
});

test('collecting a postcard increases score and collected list', () => {
  const state = DriftGame.createGame('daytime');
  state.balloon.x = 300;
  state.balloon.y = 220;
  DriftGame.update(state, 0.01, {});
  assert.equal(state.score, 100);
  assert.deepEqual(state.collected, ['valley']);
  assert.equal(state.level.postcards[0].collected, true);
});

test('hitting an obstacle finishes the run as crashed', () => {
  const state = DriftGame.createGame('daytime');
  state.balloon.x = 420;
  state.balloon.y = 260;
  DriftGame.update(state, 0.01, {});
  assert.equal(state.status, 'crashed');
});

test('flight ends after duration', () => {
  const state = DriftGame.createGame('daytime');
  state.time = 119.9;
  DriftGame.update(state, 0.2, {});
  assert.equal(state.status, 'finished');
  assert.ok(state.time >= 120);
});

test('render guards missing arguments', () => {
  const state = DriftGame.createGame('daytime');
  assert.doesNotThrow(() => DriftGame.render(null, state));
  assert.doesNotThrow(() => DriftGame.render({}, null));
});

test('resultPostcard lists collected cards', () => {
  const state = DriftGame.createGame('daytime');
  state.collected.push('valley', 'castle');
  state.score = 200;
  state.status = 'finished';
  const card = DriftGame.resultPostcard(state);
  assert.equal(card.level, 'Gentle Daytime');
  assert.equal(card.score, 200);
  assert.equal(card.status, 'finished');
  assert.deepEqual(card.cards, ['valley', 'castle']);
});

test('levels exposes both levels', () => {
  assert.ok(DriftGame.levels.daytime);
  assert.ok(DriftGame.levels.snowy);
  assert.equal(DriftGame.levels.daytime.id, 'daytime');
  assert.equal(DriftGame.levels.snowy.id, 'snowy');
});
