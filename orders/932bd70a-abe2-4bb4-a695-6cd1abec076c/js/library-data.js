(function (global) {
  "use strict";

  var LibraryData = {
    sets: [
      { id: "bone-1920", name: "Bone and Bamboo Heirloom", material: "bone", year: 1920, status: "complete" },
      { id: "bamboo-1950", name: "Bamboo Garden", material: "bamboo", year: 1950, status: "missing tiles" },
      { id: "plastic-1975", name: "Club Plastic", material: "plastic", year: 1975, status: "on loan" },
      { id: "bakelite-1935", name: "Bakelite Parlour", material: "bakelite", year: 1935, status: "complete" },
      { id: "bone-1960", name: "Bone Travel Set", material: "bone", year: 1960, status: "on loan" },
      { id: "plastic-1990", name: "Modern Plastic", material: "plastic", year: 1990, status: "missing tiles" }
    ],
    tileCounts: {
      fullSet: {
        characters: 36,
        dots: 36,
        bamboo: 36,
        winds: 16,
        dragons: 12,
        flowers: 4,
        seasons: 4,
        total: 144
      },
      bySet: {
        "bone-1920": { characters: 36, dots: 36, bamboo: 36, winds: 16, dragons: 12, flowers: 4, seasons: 4 },
        "bamboo-1950": { characters: 34, dots: 36, bamboo: 35, winds: 16, dragons: 12, flowers: 4, seasons: 4 },
        "plastic-1975": { characters: 36, dots: 36, bamboo: 36, winds: 16, dragons: 12, flowers: 4, seasons: 4 },
        "bakelite-1935": { characters: 36, dots: 36, bamboo: 36, winds: 16, dragons: 12, flowers: 4, seasons: 4 },
        "bone-1960": { characters: 36, dots: 35, bamboo: 36, winds: 16, dragons: 11, flowers: 4, seasons: 4 },
        "plastic-1990": { characters: 36, dots: 36, bamboo: 36, winds: 16, dragons: 12, flowers: 3, seasons: 4 }
      }
    },
    games: [
      { id: "game-1", date: "2024-01-12", setId: "bone-1920", players: ["Ada", "Ben", "Cara", "Dan"], winner: "Ada" },
      { id: "game-2", date: "2024-02-03", setId: "bakelite-1935", players: ["Ada", "Ben", "Cara", "Dan"], winner: "Ben" }
    ],
    loans: [
      { id: "loan-1", setId: "plastic-1975", borrower: "Mina", dueDate: "2024-03-01", returned: false }
    ]
  };

  global.LibraryData = LibraryData;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = LibraryData;
  }
})(typeof window !== "undefined" ? window : globalThis);