(function () {
  'use strict';
  window.SpringData = {
    pools: [
      { id: 'forest-mist', name: 'Forest Mist Pool', minTemp: 36, maxTemp: 39, capacity: 8, setting: 'forest', open: true },
      { id: 'basalt-basin', name: 'Basalt Basin', minTemp: 38, maxTemp: 41, capacity: 12, setting: 'rock', open: true },
      { id: 'indoor-soak', name: 'Indoor Soak Room', minTemp: 37, maxTemp: 40, capacity: 6, setting: 'indoor', open: true },
      { id: 'cedar-creek', name: 'Cedar Creek Pool', minTemp: 34, maxTemp: 37, capacity: 10, setting: 'forest', open: false },
      { id: 'sulphur-spring', name: 'Sulphur Spring', minTemp: 40, maxTemp: 43, capacity: 5, setting: 'rock', open: true },
      { id: 'steam-cave', name: 'Steam Cave Bath', minTemp: 39, maxTemp: 42, capacity: 7, setting: 'indoor', open: false }
    ]
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = window.SpringData;
  }
})();