(function (global) {
  'use strict';

  var LEVELS = {
    daytime: {
      id: 'daytime',
      name: 'Gentle Daytime',
      duration: 120,
      gravity: 42,
      rise: -78,
      windLayers: [
        { minY: 0, maxY: 180, speed: 24 },
        { minY: 180, maxY: 360, speed: 46 },
        { minY: 360, maxY: 720, speed: 18 }
      ],
      obstacles: [
        { x: 420, y: 260, w: 42, h: 96 },
        { x: 980, y: 410, w: 36, h: 72 }
      ],
      postcards: [
        { id: 'valley', title: 'Rose Valley', x: 300, y: 220, collected: false },
        { id: 'castle', title: 'Uchisar Castle', x: 760, y: 300, collected: false },
        { id: 'chimneys', title: 'Fairy Chimneys', x: 1240, y: 360, collected: false }
      ]
    },
    snowy: {
      id: 'snowy',
      name: 'Snowy Ascent',
      duration: 120,
      gravity: 52,
      rise: -70,
      windLayers: [
        { minY: 0, maxY: 180, speed: 30 },
        { minY: 180, maxY: 360, speed: 58 },
        { minY: 360, maxY: 720, speed: 12 }
      ],
      obstacles: [
        { x: 300, y: 230, w: 48, h: 110 },
        { x: 620, y: 390, w: 40, h: 84 },
        { x: 1040, y: 250, w: 44, h: 100 }
      ],
      postcards: [
        { id: 'snow', title: 'Snowy Peaks', x: 470, y: 180, collected: false },
        { id: 'balloon', title: 'Balloon Fleet', x: 860, y: 330, collected: false },
        { id: 'dawn', title: 'Winter Dawn', x: 1320, y: 290, collected: false }
      ]
    }
  };

  function cloneLevel(level) {
    return {
      id: level.id,
      name: level.name,
      duration: level.duration,
      gravity: level.gravity,
      rise: level.rise,
      windLayers: level.windLayers.map(function (layer) {
        return { minY: layer.minY, maxY: layer.maxY, speed: layer.speed };
      }),
      obstacles: level.obstacles.map(function (obstacle) {
        return { x: obstacle.x, y: obstacle.y, w: obstacle.w, h: obstacle.h };
      }),
      postcards: level.postcards.map(function (card) {
        return { id: card.id, title: card.title, x: card.x, y: card.y, collected: false };
      })
    };
  }

  function createGame(levelId) {
    var level = LEVELS[levelId] || LEVELS.daytime;
    return {
      level: cloneLevel(level),
      status: 'ready',
      time: 0,
      score: 0,
      collected: [],
      balloon: { x: 120, y: 300, vy: 0 },
      paused: false
    };
  }

  function windSpeed(level, y) {
    for (var i = 0; i < level.windLayers.length; i += 1) {
      var layer = level.windLayers[i];
      if (y >= layer.minY && y < layer.maxY) return layer.speed;
    }
    return level.windLayers[level.windLayers.length - 1].speed;
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function update(state, dt, input) {
    if (!state || !state.level) return state;
    if (state.status === 'finished' || state.status === 'crashed') return state;
    if (state.paused) {
      state.status = 'paused';
      return state;
    }
    if (state.status === 'ready') state.status = 'running';
    if (state.status !== 'running') return state;

    var safeDt = Math.max(0, Math.min(Number(dt) || 0, 0.25));
    var level = state.level;
    var balloon = state.balloon;
    var rising = !!(input && input.rise);

    balloon.vy += rising ? level.rise * safeDt : level.gravity * safeDt;
    balloon.vy = Math.max(-180, Math.min(180, balloon.vy));
    balloon.y += balloon.vy * safeDt;
    balloon.x += windSpeed(level, balloon.y) * safeDt;
    balloon.y = Math.max(24, Math.min(696, balloon.y));

    state.time += safeDt;

    var balloonBox = { x: balloon.x - 20, y: balloon.y - 24, w: 40, h: 48 };
    for (var i = 0; i < level.postcards.length; i += 1) {
      var card = level.postcards[i];
      if (!card.collected && overlaps(balloonBox, { x: card.x - 18, y: card.y - 18, w: 36, h: 36 })) {
        card.collected = true;
        state.collected.push(card.id);
        state.score += 100;
      }
    }
    for (var j = 0; j < level.obstacles.length; j += 1) {
      var obstacle = level.obstacles[j];
      if (overlaps(balloonBox, obstacle)) {
        state.status = 'crashed';
        return state;
      }
    }
    if (state.time >= level.duration) {
      state.status = 'finished';
    }
    return state;
  }

  function render(ctx, state) {
    if (!ctx || !state || !state.level) return;
    var canvas = ctx.canvas || {};
    var width = canvas.width || 960;
    var height = canvas.height || 540;
    if (typeof ctx.clearRect === 'function') ctx.clearRect(0, 0, width, height);
    if (typeof ctx.fillRect === 'function') {
      ctx.fillStyle = state.level.id === 'snowy' ? '#dfefff' : '#bfe7ff';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#7a5a35';
      ctx.fillRect(0, height - 70, width, 70);
      ctx.fillStyle = '#d94b4b';
      ctx.fillRect(state.balloon.x - 18, state.balloon.y - 22, 36, 44);
    }
  }

  function resultPostcard(state) {
    if (!state || !state.level) return { level: '', score: 0, cards: [] };
    return {
      level: state.level.name,
      score: state.score,
      status: state.status,
      cards: state.collected.slice()
    };
  }

  var DriftGame = {
    createGame: createGame,
    update: update,
    render: render,
    resultPostcard: resultPostcard,
    levels: LEVELS
  };

  global.DriftGame = DriftGame;
  if (typeof module !== 'undefined' && module.exports) module.exports = DriftGame;
})(typeof window !== 'undefined' ? window : globalThis);
