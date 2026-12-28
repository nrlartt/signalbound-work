(function () {
  "use strict";

  window.TapestryData = {
    yarns: [
      { id: "y1", name: "Madder Red", fibre: "Wool", metres: 120, status: "Ready" },
      { id: "y2", name: "Weld Gold", fibre: "Wool", metres: 45, status: "Low" },
      { id: "y3", name: "Indigo Blue", fibre: "Linen", metres: 80, status: "Ready" },
      { id: "y4", name: "Madder Reserve", fibre: "Silk", metres: 30, status: "Reserved" },
      { id: "y5", name: "Oak Brown", fibre: "Wool", metres: 60, status: "Ready" },
      { id: "y6", name: "Cream White", fibre: "Linen", metres: 95, status: "Ready" },
      { id: "y7", name: "Rust Orange", fibre: "Silk", metres: 25, status: "Low" },
      { id: "y8", name: "Forest Green", fibre: "Wool", metres: 70, status: "Ready" },
      { id: "y9", name: "Sky Blue", fibre: "Linen", metres: 50, status: "Reserved" },
      { id: "y10", name: "Charcoal", fibre: "Silk", metres: 40, status: "Low" }
    ],
    looms: [
      { id: "l1", name: "Oak Frame", widthCm: 120, status: "Free" },
      { id: "l2", name: "Ash Table", widthCm: 90, status: "In use" },
      { id: "l3", name: "Birch Stand", widthCm: 150, status: "Free" },
      { id: "l4", name: "Pine Wall", widthCm: 60, status: "In use" }
    ],
    pieces: [
      { id: "p1", title: "River Bend", loomId: "l2", status: "On loom" },
      { id: "p2", title: "Sunset Field", loomId: "l4", status: "On loom" },
      { id: "p3", title: "Winter Path", loomId: "l1", status: "Finished" },
      { id: "p4", title: "Harvest Moon", loomId: "l3", status: "Finished" },
      { id: "p5", title: "Quiet Meadow", loomId: "l1", status: "Finished" },
      { id: "p6", title: "Coastal Light", loomId: "l3", status: "Finished" }
    ]
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = window.TapestryData;
  }
})();
