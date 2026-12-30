(function () {
  'use strict';

  var tops = [
    { id: 'top-1', name: 'Whistler', wood: 'maple', diameter: 42, tip: 'metal' },
    { id: 'top-2', name: 'Cherry Comet', wood: 'cherry', diameter: 38, tip: 'wood' },
    { id: 'top-3', name: 'Walnut Wobbler', wood: 'walnut', diameter: 45, tip: 'ceramic' },
    { id: 'top-4', name: 'Maple Meteor', wood: 'maple', diameter: 36, tip: 'metal' },
    { id: 'top-5', name: 'Cherry Crown', wood: 'cherry', diameter: 40, tip: 'ceramic' },
    { id: 'top-6', name: 'Walnut Whirl', wood: 'walnut', diameter: 48, tip: 'wood' },
    { id: 'top-7', name: 'Maple Marvel', wood: 'maple', diameter: 34, tip: 'ceramic' },
    { id: 'top-8', name: 'Cherry Cascade', wood: 'cherry', diameter: 44, tip: 'metal' }
  ];

  window.TopData = {
    tops: tops,
    storageKeys: {
      tops: 'whirligig.tops',
      spins: 'whirligig.spins',
      guide: 'whirligig.guide',
      members: 'whirligig.members'
    }
  };
})();
