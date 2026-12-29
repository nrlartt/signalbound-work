(function () {
  'use strict';

  const STORAGE_KEY = 'knotsalt.batches';
  let sessionBatches = [];
  let timerId = null;
  let timerRemaining = 0;
  let timerEnd = 0;
  let timerRunning = false;
  let timerPaused = false;

  function hasDocument() {
    return typeof document !== 'undefined' && document && typeof document.getElementById === 'function';
  }

  function el(id) {
    if (!hasDocument()) return null;
    return document.getElementById(id);
  }

  function status(message) {
    let node = el('status');
    if (node) node.textContent = message;
  }

  function readStorage() {
    try {
      if (typeof localStorage === 'undefined' || !localStorage) {
        return sessionBatches.slice();
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (error) {
      return sessionBatches.slice();
    }
  }

  function writeStorage(batches) {
    try {
      if (typeof localStorage === 'undefined' || !localStorage) {
        sessionBatches = batches.slice();
        return;
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(batches));
    } catch (error) {
      sessionBatches = batches.slice();
    }
  }

  function numberValue(id, fallback) {
    let node = el(id);
    if (!node) return fallback;
    const value = Number(node.value);
    return Number.isFinite(value) ? value : fallback;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function roundToTenth(value) {
    return Math.round(value * 10) / 10;
  }

  function format(value) {
    return roundToTenth(value);
  }

  function computeRecipe(pretzelCountInput, doughWeightInput, bathTypeInput) {
    let pretzels = clamp(Math.round(Number(pretzelCountInput)), 1, 36);
    let doughWeight = clamp(Number(doughWeightInput), 40, 200);
    let bathType = bathTypeInput === 'lye' ? 'lye' : 'baking-soda';
    const totalDough = pretzels * doughWeight;
    const flour = totalDough / 1.66;
    const water = flour * 0.6;
    const salt = flour * 0.02;
    const butter = flour * 0.03;
    const yeast = flour * 0.01;
    const bathWaterLitres = Math.ceil(pretzels / 8);
    const solutePerLitre = bathType === 'lye' ? 30 : 60;
    const bathSoluteGrams = bathWaterLitres * solutePerLitre;
    return {
      pretzelCount: pretzels,
      doughWeight: doughWeight,
      bathType: bathType,
      totalDough: totalDough,
      flour: flour,
      water: water,
      salt: salt,
      butter: butter,
      yeast: yeast,
      bathWaterLitres: bathWaterLitres,
      solutePerLitre: solutePerLitre,
      bathSoluteGrams: bathSoluteGrams
    };
  }

  function calculate() {
    const pretzels = clamp(Math.round(numberValue('pretzelCount', 8)), 1, 36);
    const doughWeight = clamp(numberValue('doughWeight', 100), 40, 200);
    let bathTypeNode = el('bathType');
    let toppingsNode = el('toppings');
    let bakeMinutesNode = el('bakeMinutes');
    const bathType = bathTypeNode ? bathTypeNode.value : 'baking-soda';
    let recipe = computeRecipe(pretzels, doughWeight, bathType);

    const totalDoughNode = el('totalDough');
    const flourNode = el('flour');
    const waterNode = el('water');
    const saltNode = el('salt');
    const butterNode = el('butter');
    const yeastNode = el('yeast');
    const bathWaterNode = el('bathWaterLitres');
    const bathSoluteNode = el('bathSoluteGrams');

    if (totalDoughNode) totalDoughNode.textContent = String(format(recipe.totalDough));
    if (flourNode) flourNode.textContent = String(format(recipe.flour));
    if (waterNode) waterNode.textContent = String(format(recipe.water));
    if (saltNode) saltNode.textContent = String(format(recipe.salt));
    if (butterNode) butterNode.textContent = String(format(recipe.butter));
    if (yeastNode) yeastNode.textContent = String(format(recipe.yeast));
    if (bathWaterNode) bathWaterNode.textContent = String(recipe.bathWaterLitres);
    if (bathSoluteNode) bathSoluteNode.textContent = String(recipe.bathSoluteGrams);

    updatePretzel();
    return {
      pretzelCount: recipe.pretzelCount,
      doughWeight: recipe.doughWeight,
      bathType: recipe.bathType,
      toppings: toppingsNode ? toppingsNode.value : 'plain',
      bakeMinutes: clamp(Math.round(bakeMinutesNode ? Number(bakeMinutesNode.value) : 12), 8, 20)
    };
  }

  function toppingDotCount(topping) {
    const counts = { plain: 0, 'coarse-salt': 14, sesame: 20, poppy: 26 };
    return counts[topping] || 0;
  }

  function updatePretzel() {
    let toppingsNode = el('toppings');
    const group = el('saltDots');
    if (!toppingsNode || !group || typeof document === 'undefined') return;
    const topping = toppingsNode.value;
    const count = toppingDotCount(topping);
    group.innerHTML = '';
    for (let i = 0; i < count; i += 1) {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      const angle = (i / count) * Math.PI * 2;
      const radius = 28 + (i % 5) * 7;
      dot.setAttribute('cx', String(100 + Math.cos(angle) * radius));
      dot.setAttribute('cy', String(60 + Math.sin(angle) * radius * 0.55));
      dot.setAttribute('r', topping === 'sesame' ? '2.2' : '1.8');
      dot.setAttribute('fill', topping === 'poppy' ? '#2b1d12' : '#FFF8E7');
      group.appendChild(dot);
    }
  }

  function formatTime(ms) {
    const totalSeconds = Math.max(0, Math.ceil(Number(ms) / 1000));
    let minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
  }

  function setTimerDisplay(ms) {
    const node = el('timerDisplay');
    if (node) node.textContent = formatTime(ms);
  }

  function tick() {
    if (!timerRunning || timerPaused) return;
    const remainingMs = timerEnd - Date.now();
    if (remainingMs <= 0) {
      timerRunning = false;
      timerId = null;
      setTimerDisplay(0);
      status('Bake timer finished.');
      return;
    }
    setTimerDisplay(remainingMs);
    timerId = setTimeout(tick, 250);
  }

  function startTimer() {
    if (timerRunning) return;
    const minutes = clamp(Math.round(numberValue('bakeMinutes', 12)), 8, 20);
    timerRemaining = minutes * 60 * 1000;
    timerEnd = Date.now() + timerRemaining;
    timerRunning = true;
    timerPaused = false;
    setTimerDisplay(timerRemaining);
    status('Bake timer started for ' + minutes + ' minutes.');
    timerId = setTimeout(tick, 250);
  }

  function pauseTimer() {
    if (!timerRunning || timerPaused) return;
    timerPaused = true;
    if (timerId) clearTimeout(timerId);
    timerId = null;
    timerRemaining = Math.max(0, timerEnd - Date.now());
    setTimerDisplay(timerRemaining);
    status('Bake timer paused.');
  }

  function resumeTimer() {
    if (!timerRunning || !timerPaused) return;
    timerPaused = false;
    timerEnd = Date.now() + timerRemaining;
    status('Bake timer resumed.');
    timerId = setTimeout(tick, 250);
  }

  function cancelTimer() {
    if (timerId) clearTimeout(timerId);
    timerId = null;
    timerRunning = false;
    timerPaused = false;
    timerRemaining = 0;
    setTimerDisplay(0);
    status('Bake timer cancelled.');
  }

  function renderBatches() {
    const list = el('savedBatches');
    if (!list) return;
    list.innerHTML = '';
    let batches = readStorage();
    if (!batches.length) {
      const empty = document.createElement('li');
      empty.textContent = 'No saved batches yet.';
      list.appendChild(empty);
      return;
    }
    batches.forEach(function (batch, index) {
      const item = document.createElement('li');
      let name = document.createElement('strong');
      name.textContent = batch.name;
      item.appendChild(name);
      item.appendChild(document.createTextNode(' '));
      const loadButton = document.createElement('button');
      loadButton.type = 'button';
      loadButton.textContent = 'Load';
      loadButton.addEventListener('click', function () { loadBatch(index); });
      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.textContent = 'Delete';
      deleteButton.addEventListener('click', function () { deleteBatch(index); });
      item.appendChild(loadButton);
      item.appendChild(document.createTextNode(' '));
      item.appendChild(deleteButton);
      list.appendChild(item);
    });
  }

  function saveBatch() {
    const nameNode = el('batchName');
    const name = nameNode ? nameNode.value.trim() : '';
    if (!name) {
      status('Enter a batch name before saving.');
      return;
    }
    let recipe = calculate();
    let batches = readStorage();
    batches.push({ name: name, recipe: recipe });
    writeStorage(batches);
    renderBatches();
    status('Saved batch: ' + name + '.');
  }

  function loadBatch(index) {
    let batches = readStorage();
    const batch = batches[index];
    if (!batch || !batch.recipe) {
      status('Batch could not be loaded.');
      return;
    }
    const recipe = batch.recipe;
    let pretzelCountNode = el('pretzelCount');
    let doughWeightNode = el('doughWeight');
    let bathTypeNode = el('bathType');
    let toppingsNode = el('toppings');
    let bakeMinutesNode = el('bakeMinutes');
    if (pretzelCountNode) pretzelCountNode.value = recipe.pretzelCount;
    if (doughWeightNode) doughWeightNode.value = recipe.doughWeight;
    if (bathTypeNode) bathTypeNode.value = recipe.bathType;
    if (toppingsNode) toppingsNode.value = recipe.toppings;
    if (bakeMinutesNode) bakeMinutesNode.value = recipe.bakeMinutes;
    calculate();
    status('Loaded batch: ' + batch.name + '.');
  }

  function deleteBatch(index) {
    const batches = readStorage();
    const removed = batches.splice(index, 1)[0];
    writeStorage(batches);
    renderBatches();
    status(removed ? 'Deleted batch: ' + removed.name + '.' : 'Batch deleted.');
  }

  function resetForm() {
    const pretzelCountNode = el('pretzelCount');
    const doughWeightNode = el('doughWeight');
    const bathTypeNode = el('bathType');
    let toppingsNode = el('toppings');
    const bakeMinutesNode = el('bakeMinutes');
    const batchNameNode = el('batchName');
    if (pretzelCountNode) pretzelCountNode.value = 8;
    if (doughWeightNode) doughWeightNode.value = 100;
    if (bathTypeNode) bathTypeNode.value = 'baking-soda';
    if (toppingsNode) toppingsNode.value = 'plain';
    if (bakeMinutesNode) bakeMinutesNode.value = 12;
    if (batchNameNode) batchNameNode.value = '';
    calculate();
    status('Form reset.');
  }

  function init() {
    const form = el('batch-form');
    const calculateButton = el('calculate');
    const resetButton = el('reset');
    const toppingsNode = el('toppings');
    const timerStartButton = el('timerStart');
    const timerPauseButton = el('timerPause');
    const timerResumeButton = el('timerResume');
    const timerCancelButton = el('timerCancel');
    const saveBatchButton = el('saveBatch');

    if (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        calculate();
        status('Recipe calculated.');
      });
    }
    if (calculateButton) {
      calculateButton.addEventListener('click', function (event) {
        event.preventDefault();
        calculate();
        status('Recipe calculated.');
      });
    }
    if (resetButton) resetButton.addEventListener('click', resetForm);
    if (toppingsNode) toppingsNode.addEventListener('change', updatePretzel);
    if (timerStartButton) timerStartButton.addEventListener('click', startTimer);
    if (timerPauseButton) timerPauseButton.addEventListener('click', pauseTimer);
    if (timerResumeButton) timerResumeButton.addEventListener('click', resumeTimer);
    if (timerCancelButton) timerCancelButton.addEventListener('click', cancelTimer);
    if (saveBatchButton) saveBatchButton.addEventListener('click', saveBatch);

    calculate();
    renderBatches();
    status('Ready offline.');
  }

  if (typeof document !== 'undefined' && document && typeof document.addEventListener === 'function') {
    document.addEventListener('DOMContentLoaded', init);
  }

  const api = {
    STORAGE_KEY: STORAGE_KEY,
    computeRecipe: computeRecipe,
    formatTime: formatTime,
    toppingDotCount: toppingDotCount,
    calculate: calculate,
    saveBatch: saveBatch,
    loadBatch: loadBatch,
    deleteBatch: deleteBatch,
    startTimer: startTimer,
    pauseTimer: pauseTimer,
    resumeTimer: resumeTimer,
    cancelTimer: cancelTimer,
    resetForm: resetForm
  };

  if (typeof window !== 'undefined' && window) {
    window.KnotSalt = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
