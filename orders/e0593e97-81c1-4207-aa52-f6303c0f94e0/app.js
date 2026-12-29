(function () {
  'use strict';

  const STORAGE_KEY = 'snowlet.globes';
  const RATIOS = [
    { label: '9:1', water: 9, glycerin: 1 },
    { label: '4:1', water: 4, glycerin: 1 },
    { label: '3:1', water: 3, glycerin: 1 }
  ];
  const GLITTER = { fine: 0.2, stars: 0.4, mixed: 0.6 };

  function round(value, places) {
    const factor = Math.pow(10, places);
    return Math.round(value * factor) / factor;
  }

  function calculate(diameterCm, comfortRatio, glitterType) {
    let diameter = Number(diameterCm);
    const ratioIndex = Number(comfortRatio);
    if (!Number.isFinite(diameter) || diameter < 5 || diameter > 30) return null;
    if (!Number.isInteger(ratioIndex) || ratioIndex < 0 || ratioIndex > 2) return null;
    if (!Object.prototype.hasOwnProperty.call(GLITTER, glitterType)) return null;

    let radius = diameter / 2;
    const capacityMl = (4 / 3) * Math.PI * Math.pow(radius, 3) * 0.92;
    const ratio = RATIOS[ratioIndex];
    const parts = ratio.water + ratio.glycerin;
    const waterMl = capacityMl * ratio.water / parts;
    const glycerinMl = capacityMl * ratio.glycerin / parts;
    const glitterGrams = capacityMl / 100 * GLITTER[glitterType];

    return {
      diameterCm: diameter,
      capacityMl: round(capacityMl, 1),
      waterMl: round(waterMl, 1),
      glycerinMl: round(glycerinMl, 1),
      glitterGrams: round(glitterGrams, 2),
      ratioLabel: ratio.label,
      glitterType: glitterType
    };
  }

  function loadGlobes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = JSON.parse(raw || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function saveGlobes(globes) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(globes));
    } catch (error) {
      // Continue without storage if the browser refuses it.
    }
  }

  function setStatus(message) {
    const status = document.getElementById('status');
    if (status) status.textContent = message;
  }

  function updateGlobeSize(diameter) {
    const sphere = document.getElementById('globeSphere');
    if (!sphere) return;
    const d = Number(diameter);
    if (!Number.isFinite(d)) return;
    const clamped = Math.max(5, Math.min(30, d));
    const radius = round(25 + (clamped - 5) * 2.8, 2);
    sphere.setAttribute('r', String(radius));
  }

  function updateRecipe() {
    const diameterInput = document.getElementById('diameter');
    const comfortInput = document.getElementById('comfort');
    const glitterInput = document.getElementById('glitter');
    let recipe = document.getElementById('recipe');
    const error = document.getElementById('diameterError');
    if (!diameterInput || !comfortInput || !glitterInput || !recipe || !error) return;

    let diameter = diameterInput.value;
    const numericDiameter = Number(diameter);
    if (!Number.isFinite(numericDiameter) || numericDiameter < 5 || numericDiameter > 30) {
      error.textContent = 'Diameter must be between 5 and 30 cm.';
      recipe.textContent = '';
      updateGlobeSize(Number.isFinite(numericDiameter) ? numericDiameter : 12);
      return;
    }

    error.textContent = '';
    const result = calculate(numericDiameter, comfortInput.value, glitterInput.value);
    if (!result) {
      recipe.textContent = 'Unable to calculate this refill.';
      return;
    }

    recipe.textContent = 'Capacity: ' + result.capacityMl + ' ml; purified water: ' + result.waterMl + ' ml; glycerin: ' + result.glycerinMl + ' ml (' + result.ratioLabel + '); glitter: ' + result.glitterGrams + ' g.';
    updateGlobeSize(numericDiameter);
  }

  function renderGlobes() {
    let list = document.getElementById('globeList');
    let search = document.getElementById('searchGlobes');
    if (!list) return;

    const query = search ? search.value.trim().toLowerCase() : '';
    let globes = loadGlobes();
    list.innerHTML = '';

    const visible = globes
      .map(function (globe, index) { return { globe: globe, index: index }; })
      .filter(function (item) {
        return String(item.globe.scene || '').toLowerCase().indexOf(query) !== -1;
      });

    if (visible.length === 0) {
      const empty = document.createElement('li');
      empty.textContent = query ? 'No saved globes match that search.' : 'No saved globes yet.';
      list.appendChild(empty);
      return;
    }

    visible.forEach(function (item) {
      const globe = item.globe;
      const li = document.createElement('li');
      const text = document.createElement('span');
      text.textContent = globe.scene + ' - ' + globe.recipe;
      let button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Remove';
      button.setAttribute('data-index', String(item.index));
      li.appendChild(text);
      li.appendChild(button);
      list.appendChild(li);
    });
  }

  function handleGlobeListClick(event) {
    const button = event.target && event.target.closest ? event.target.closest('button[data-index]') : null;
    if (!button) return;
    const index = Number(button.getAttribute('data-index'));
    let globes = loadGlobes();
    if (!Number.isInteger(index) || index < 0 || index >= globes.length) return;
    const removed = globes[index].scene;
    globes.splice(index, 1);
    saveGlobes(globes);
    renderGlobes();
    setStatus('Removed ' + removed + '.');
  }

  function init() {
    const diameter = document.getElementById('diameter');
    const comfort = document.getElementById('comfort');
    const glitter = document.getElementById('glitter');
    const search = document.getElementById('searchGlobes');
    const form = document.getElementById('keepGlobeForm');
    const list = document.getElementById('globeList');

    if (diameter) diameter.addEventListener('input', updateRecipe);
    if (comfort) comfort.addEventListener('input', updateRecipe);
    if (glitter) glitter.addEventListener('change', updateRecipe);
    if (search) search.addEventListener('input', renderGlobes);
    if (list) list.addEventListener('click', handleGlobeListClick);

    if (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        const sceneInput = document.getElementById('sceneName');
        const scene = sceneInput ? sceneInput.value.trim() : '';
        if (scene.length < 2 || scene.length > 36) {
          setStatus('Scene name must be 2 to 36 characters.');
          return;
        }
        const recipe = document.getElementById('recipe');
        const recipeText = recipe ? recipe.textContent.trim() : '';
        if (!recipeText) {
          setStatus('Calculate a valid refill before saving.');
          return;
        }
        const globes = loadGlobes();
        globes.push({ scene: scene, recipe: recipeText });
        saveGlobes(globes);
        renderGlobes();
        if (sceneInput) sceneInput.value = '';
        setStatus('Saved ' + scene + '.');
      });
    }

    updateRecipe();
    renderGlobes();
  }

  const api = {
    init: init,
    calculate: calculate,
    renderGlobes: renderGlobes,
    handleGlobeListClick: handleGlobeListClick
  };

  if (typeof window !== 'undefined') {
    window.Snowlet = api;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
