(function () {
  'use strict';

  var papers = [
    { id: 'tanto-15', name: 'Tanto 15 cm', sizeCm: 15, weightGsm: 60, grainDirection: 'Long', fibre: 'Washi' },
    { id: 'tanto-24', name: 'Tanto 24 cm', sizeCm: 24, weightGsm: 60, grainDirection: 'Long', fibre: 'Washi' },
    { id: 'kraft-20', name: 'Kraft 20 cm', sizeCm: 20, weightGsm: 80, grainDirection: 'Short', fibre: 'Kraft' },
    { id: 'kraft-30', name: 'Kraft 30 cm', sizeCm: 30, weightGsm: 90, grainDirection: 'Long', fibre: 'Kraft' },
    { id: 'foil-18', name: 'Foil 18 cm', sizeCm: 18, weightGsm: 70, grainDirection: 'Short', fibre: 'Foil' },
    { id: 'foil-25', name: 'Foil 25 cm', sizeCm: 25, weightGsm: 75, grainDirection: 'Long', fibre: 'Foil' }
  ];

  var models = [
    { id: 'crane', name: 'Paper Crane', designer: 'Akira Yoshizawa', difficulty: 'Medium', paperId: 'tanto-15', creaseCount: 28 },
    { id: 'miura', name: 'Miura Fold', designer: 'Koryo Miura', difficulty: 'Complex', paperId: 'kraft-30', creaseCount: 42 },
    { id: 'waterbomb', name: 'Waterbomb Base', designer: 'Traditional', difficulty: 'Easy', paperId: 'tanto-24', creaseCount: 16 },
    { id: 'frog', name: 'Jumping Frog', designer: 'Traditional', difficulty: 'Medium', paperId: 'kraft-20', creaseCount: 22 },
    { id: 'kite', name: 'Kite Base', designer: 'Traditional', difficulty: 'Easy', paperId: 'tanto-15', creaseCount: 12 },
    { id: 'lotus', name: 'Lotus Flower', designer: 'Tomoko Fuse', difficulty: 'Complex', paperId: 'foil-25', creaseCount: 56 },
    { id: 'box', name: 'Open Box', designer: 'Traditional', difficulty: 'Easy', paperId: 'kraft-20', creaseCount: 8 },
    { id: 'star', name: 'Modular Star', designer: 'Tomoko Fuse', difficulty: 'Complex', paperId: 'foil-18', creaseCount: 72 },
    { id: 'boat', name: 'Sailboat', designer: 'Traditional', difficulty: 'Medium', paperId: 'tanto-24', creaseCount: 18 },
    { id: 'butterfly', name: 'Butterfly', designer: 'Michael LaFosse', difficulty: 'Medium', paperId: 'foil-25', creaseCount: 34 }
  ];

  var api = { models: models, papers: papers };
  if (typeof window !== 'undefined') {
    window.FoldData = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
