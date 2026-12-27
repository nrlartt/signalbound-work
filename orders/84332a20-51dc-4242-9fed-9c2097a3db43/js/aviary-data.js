(function () {
  "use strict";

  var birds = [
    { id: "pip", name: "Pip the Finch", species: "Finch", ageYears: 2, status: "Healthy" },
    { id: "milo", name: "Milo the Canary", species: "Canary", ageYears: 3, status: "Watch" },
    { id: "dovey", name: "Dovey", species: "Dove", ageYears: 4, status: "Healthy" },
    { id: "bud", name: "Bud the Budgie", species: "Budgie", ageYears: 1, status: "Resting" },
    { id: "tweety", name: "Tweety", species: "Canary", ageYears: 2, status: "Healthy" },
    { id: "finn", name: "Finn the Finch", species: "Finch", ageYears: 5, status: "Watch" },
    { id: "pepper", name: "Pepper", species: "Budgie", ageYears: 2, status: "Healthy" },
    { id: "olive", name: "Olive", species: "Dove", ageYears: 3, status: "Resting" },
    { id: "sunny", name: "Sunny", species: "Canary", ageYears: 1, status: "Healthy" },
    { id: "rusty", name: "Rusty", species: "Finch", ageYears: 4, status: "Watch" }
  ];

  var stations = [
    { id: "north-perch", name: "North Perch", seedMix: "Finch blend", capacityBirds: 3 },
    { id: "sun-window", name: "Sun Window", seedMix: "Canary mix", capacityBirds: 2 },
    { id: "garden-tray", name: "Garden Tray", seedMix: "Mixed seed", capacityBirds: 4 },
    { id: "quiet-corner", name: "Quiet Corner", seedMix: "Softbill mix", capacityBirds: 2 },
    { id: "nest-shelf", name: "Nest Shelf", seedMix: "Breeding mix", capacityBirds: 3 },
    { id: "low-bowl", name: "Low Bowl", seedMix: "Small seed", capacityBirds: 2 }
  ];

  var checks = [
    { id: "check-1", birdId: "pip", weightG: 18, date: "2025-01-06" },
    { id: "check-2", birdId: "milo", weightG: 22, date: "2025-01-07" },
    { id: "check-3", birdId: "dovey", weightG: 145, date: "2025-01-08" },
    { id: "check-4", birdId: "bud", weightG: 32, date: "2025-01-09" },
    { id: "check-5", birdId: "pepper", weightG: 30, date: "2025-01-10" },
    { id: "check-6", birdId: "sunny", weightG: 21, date: "2025-01-11" }
  ];

  var api = { birds: birds, stations: stations, checks: checks };
  window.AviaryData = api;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
