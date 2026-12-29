(function () {
  'use strict';
  var BrassData = {
    storageKeys: {
      scopes: 'brasswell.scopes',
      alignments: 'brasswell.alignments',
      workshopChecklist: 'brasswell.workshopChecklist'
    },
    sampleScopes: [
      { id: 'scope-1', name: 'Harbor Periscope', height: 24, material: 'oak', mirrorAngle: 45 },
      { id: 'scope-2', name: 'Garden Periscope', height: 18, material: 'bamboo', mirrorAngle: 45 },
      { id: 'scope-3', name: 'Brass Desk Periscope', height: 12, material: 'brass', mirrorAngle: 45 },
      { id: 'scope-4', name: 'Trench Periscope', height: 36, material: 'oak', mirrorAngle: 45 },
      { id: 'scope-5', name: 'Pocket Periscope', height: 8, material: 'bamboo', mirrorAngle: 45 },
      { id: 'scope-6', name: 'Workshop Periscope', height: 20, material: 'brass', mirrorAngle: 45 },
      { id: 'scope-7', name: 'Classroom Periscope', height: 30, material: 'oak', mirrorAngle: 45 }
    ],
    materials: ['oak', 'bamboo', 'brass'],
    wethAddress: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14',
    sepoliaChainId: '0xaa36a7',
    sepoliaRpc: 'https://ethereum-sepolia-rpc.publicnode.com'
  };
  window.BrassData = BrassData;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BrassData;
  }
})();
