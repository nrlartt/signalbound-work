(function () {
  'use strict';

  var bells = [
    { id: 'bell-north', name: 'Bell North', depthRatingM: 40, status: 'Ready' },
    { id: 'bell-south', name: 'Bell South', depthRatingM: 30, status: 'Ready' },
    { id: 'bell-east', name: 'Bell East', depthRatingM: 55, status: 'Service' },
    { id: 'bell-west', name: 'Bell West', depthRatingM: 25, status: 'Ready' },
    { id: 'bell-deep', name: 'Bell Deep', depthRatingM: 60, status: 'Retired' },
    { id: 'bell-shallow', name: 'Bell Shallow', depthRatingM: 15, status: 'Ready' }
  ];

  var gear = [
    { id: 'helmet-1', name: 'Bronze Helmet 1', kind: 'Helmet', condition: 'Good' },
    { id: 'helmet-2', name: 'Bronze Helmet 2', kind: 'Helmet', condition: 'Worn' },
    { id: 'hose-1', name: 'Air Hose 1', kind: 'Hose', condition: 'Good' },
    { id: 'hose-2', name: 'Air Hose 2', kind: 'Hose', condition: 'Worn' },
    { id: 'weight-1', name: 'Lead Weight 1', kind: 'Weight', condition: 'Good' },
    { id: 'weight-2', name: 'Lead Weight 2', kind: 'Weight', condition: 'Worn' }
  ];

  var seals = [
    { id: 'seal-1', bellId: 'bell-north', result: 'Pass', date: '2026-01-05' },
    { id: 'seal-2', bellId: 'bell-south', result: 'Pass', date: '2026-01-08' },
    { id: 'seal-3', bellId: 'bell-east', result: 'Leak', date: '2026-01-10' },
    { id: 'seal-4', bellId: 'bell-west', result: 'Replace', date: '2026-01-12' },
    { id: 'seal-5', bellId: 'bell-deep', result: 'Pass', date: '2026-01-15' },
    { id: 'seal-6', bellId: 'bell-shallow', result: 'Pass', date: '2026-01-18' }
  ];

  var YardData = { bells: bells, gear: gear, seals: seals };

  if (typeof window !== 'undefined') {
    window.YardData = YardData;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = YardData;
  }
})();
