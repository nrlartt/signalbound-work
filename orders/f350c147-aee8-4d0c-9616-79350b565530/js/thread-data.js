(function(){
  'use strict';
  var hoops = [
    { id: 'h1', name: 'Oak Hoop 15', diameter: 15, cloth: 'Linen', status: 'Free' },
    { id: 'h2', name: 'Oak Hoop 20', diameter: 20, cloth: 'Linen', status: 'In use' },
    { id: 'h3', name: 'Beech Hoop 12', diameter: 12, cloth: 'Cotton', status: 'Free' },
    { id: 'h4', name: 'Beech Hoop 18', diameter: 18, cloth: 'Cotton', status: 'Needs repair' },
    { id: 'h5', name: 'Walnut Hoop 10', diameter: 10, cloth: 'Silk', status: 'Free' },
    { id: 'h6', name: 'Walnut Hoop 25', diameter: 25, cloth: 'Silk', status: 'In use' },
    { id: 'h7', name: 'Maple Hoop 14', diameter: 14, cloth: 'Linen', status: 'Needs repair' },
    { id: 'h8', name: 'Maple Hoop 22', diameter: 22, cloth: 'Cotton', status: 'Free' }
  ];
  var threads = [
    { id: 't1', colour: 'Rose Madder', fibre: 'Cotton', metres: 45 },
    { id: 't2', colour: 'Indigo', fibre: 'Cotton', metres: 30 },
    { id: 't3', colour: 'Gold Thread', fibre: 'Silk', metres: 20 },
    { id: 't4', colour: 'Emerald', fibre: 'Silk', metres: 15 },
    { id: 't5', colour: 'Slate', fibre: 'Wool', metres: 60 },
    { id: 't6', colour: 'Coral', fibre: 'Cotton', metres: 25 },
    { id: 't7', colour: 'Ivory', fibre: 'Silk', metres: 18 },
    { id: 't8', colour: 'Forest', fibre: 'Wool', metres: 40 },
    { id: 't9', colour: 'Amber', fibre: 'Wool', metres: 35 },
    { id: 't10', colour: 'Midnight', fibre: 'Cotton', metres: 50 }
  ];
  window.ThreadData = { hoops: hoops, threads: threads };
  if (typeof module !== 'undefined' && module.exports) { module.exports = window.ThreadData; }
})();