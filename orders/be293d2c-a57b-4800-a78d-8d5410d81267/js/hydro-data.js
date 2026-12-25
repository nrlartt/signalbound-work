(function () {
  'use strict';

  var zones = [
    { id: 'Z1', name: 'Leafy Bay A', cropStage: 'Propagation', tempC: 22, rhPct: 78, targetVpdKpa: 0.6 },
    { id: 'Z2', name: 'Leafy Bay B', cropStage: 'Vegetative', tempC: 24, rhPct: 68, targetVpdKpa: 0.9 },
    { id: 'Z3', name: 'Herb Rack C', cropStage: 'Vegetative', tempC: 23, rhPct: 62, targetVpdKpa: 1.0 },
    { id: 'Z4', name: 'Bloom Tower D', cropStage: 'Flowering', tempC: 25, rhPct: 58, targetVpdKpa: 1.2 },
    { id: 'Z5', name: 'Bloom Tower E', cropStage: 'Flowering', tempC: 26, rhPct: 54, targetVpdKpa: 1.3 },
    { id: 'Z6', name: 'Clone Wall F', cropStage: 'Propagation', tempC: 21, rhPct: 82, targetVpdKpa: 0.5 }
  ];

  var tanks = [
    { id: 'T1', formula: 'CalMag Plus', ecTargetMs: 1.8, phTarget: 6.0, levelPct: 74, status: 'Active' },
    { id: 'T2', formula: 'Grow A', ecTargetMs: 2.1, phTarget: 5.9, levelPct: 61, status: 'Active' },
    { id: 'T3', formula: 'Grow B', ecTargetMs: 2.1, phTarget: 5.9, levelPct: 58, status: 'Active' },
    { id: 'T4', formula: 'Bloom Boost', ecTargetMs: 2.4, phTarget: 6.2, levelPct: 18, status: 'Low' },
    { id: 'T5', formula: 'Micro Mix', ecTargetMs: 1.6, phTarget: 5.8, levelPct: 43, status: 'Active' },
    { id: 'T6', formula: 'pH Down', ecTargetMs: 0.4, phTarget: 5.5, levelPct: 37, status: 'Active' },
    { id: 'T7', formula: 'Flush Solution', ecTargetMs: 0.8, phTarget: 6.4, levelPct: 92, status: 'Flushing' },
    { id: 'T8', formula: 'Root Tonic', ecTargetMs: 1.2, phTarget: 6.1, levelPct: 22, status: 'Low' }
  ];

  var schedules = [
    { id: 'M1', zoneId: 'Z1', startTime: '06:00', durationSec: 45, pumpId: 'P1', enabled: true },
    { id: 'M2', zoneId: 'Z2', startTime: '06:15', durationSec: 60, pumpId: 'P2', enabled: true },
    { id: 'M3', zoneId: 'Z3', startTime: '06:30', durationSec: 30, pumpId: 'P3', enabled: true },
    { id: 'M4', zoneId: 'Z4', startTime: '07:00', durationSec: 90, pumpId: 'P4', enabled: true },
    { id: 'M5', zoneId: 'Z5', startTime: '07:15', durationSec: 75, pumpId: 'P5', enabled: false },
    { id: 'M6', zoneId: 'Z6', startTime: '07:30', durationSec: 40, pumpId: 'P6', enabled: true },
    { id: 'M7', zoneId: 'Z1', startTime: '12:00', durationSec: 30, pumpId: 'P1', enabled: true },
    { id: 'M8', zoneId: 'Z2', startTime: '12:15', durationSec: 45, pumpId: 'P2', enabled: false },
    { id: 'M9', zoneId: 'Z4', startTime: '18:00', durationSec: 60, pumpId: 'P4', enabled: true },
    { id: 'M10', zoneId: 'Z5', startTime: '18:30', durationSec: 90, pumpId: 'P5', enabled: true }
  ];

  var api = { zones: zones, tanks: tanks, schedules: schedules };
  if (typeof window !== 'undefined') window.HydroData = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
