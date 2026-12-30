(function () {
  "use strict";

  var STORAGE_KEY = "fourwinds-library";
  var memoryStore = {};
  var storage = {
    get: function (key) {
      try {
        if (window.localStorage) return window.localStorage.getItem(key);
      } catch (e) {}
      return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null;
    },
    set: function (key, value) {
      try {
        if (window.localStorage) {
          window.localStorage.setItem(key, value);
          return;
        }
      } catch (e) {}
      memoryStore[key] = value;
    }
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function data() {
    var raw = storage.get(STORAGE_KEY);
    if (raw) {
      try { return JSON.parse(raw); } catch (e) {}
    }
    var initial = {
      sets: clone(window.LibraryData.sets),
      tileCounts: clone(window.LibraryData.tileCounts.bySet),
      games: clone(window.LibraryData.games),
      loans: clone(window.LibraryData.loans)
    };
    storage.set(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }

  function save(state) {
    storage.set(STORAGE_KEY, JSON.stringify(state));
  }

  function status(id, message, type) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = message;
    el.className = "status" + (type ? " " + type : "");
  }

  function setOptions(select, values, labelFn) {
    select.innerHTML = "";
    values.forEach(function (value) {
      var option = document.createElement("option");
      option.value = value;
      option.textContent = labelFn ? labelFn(value) : value;
      select.appendChild(option);
    });
  }

  function setNames(state) {
    return state.sets.map(function (set) { return set.id; });
  }

  function renderHome(state) {
    var complete = state.sets.filter(function (set) { return set.status === "complete"; }).length;
    var onLoanTiles = state.loans.filter(function (loan) { return !loan.returned; }).length * 144;
    document.getElementById("complete-sets-count").textContent = String(complete);
    document.getElementById("tiles-on-loan-count").textContent = String(onLoanTiles);
    status("status", "Library loaded from this browser.", "success");
  }

  function renderSets(state) {
    var material = document.getElementById("material-filter").value;
    var statusFilter = document.getElementById("status-filter").value;
    var list = document.getElementById("sets-list");
    list.innerHTML = "";
    var filtered = state.sets.filter(function (set) {
      return (material === "all" || set.material === material) &&
        (statusFilter === "all" || set.status === statusFilter);
    });
    if (!filtered.length) {
      status("sets-status", "No sets match the selected filters.", "");
      return;
    }
    status("sets-status", filtered.length + " set(s) shown.", "success");
    filtered.forEach(function (set) {
      var card = document.createElement("article");
      card.className = "card";
      var title = document.createElement("h3");
      title.textContent = set.name;
      var meta = document.createElement("p");
      meta.textContent = set.material + " - " + set.year;
      var badge = document.createElement("span");
      badge.className = "badge " + (set.status === "complete" ? "complete" : set.status === "missing tiles" ? "missing" : "loan");
      badge.textContent = set.status;
      var label = document.createElement("label");
      label.textContent = "Status";
      var select = document.createElement("select");
      select.dataset.setId = set.id;
      ["complete", "missing tiles", "on loan"].forEach(function (value) {
        var option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        if (value === set.status) option.selected = true;
        select.appendChild(option);
      });
      label.appendChild(select);
      card.appendChild(title);
      card.appendChild(meta);
      card.appendChild(badge);
      card.appendChild(label);
      list.appendChild(card);
    });
    list.querySelectorAll("select").forEach(function (select) {
      select.addEventListener("change", function () {
        var state = data();
        var set = state.sets.filter(function (item) { return item.id === select.dataset.setId; })[0];
        if (!set) return;
        if (select.value === "on loan" && set.status !== "on loan" && set.status !== "complete") {
          status("sets-status", "A set with missing tiles cannot be lent.", "error");
          select.value = set.status;
          return;
        }
        set.status = select.value;
        save(state);
        renderSets(state);
        status("sets-status", set.name + " status saved.", "success");
      });
    });
  }

  function renderTiles(state) {
    var select = document.getElementById("tile-set-select");
    var current = select.value;
    select.innerHTML = "";
    state.sets.forEach(function (set) {
      var option = document.createElement("option");
      option.value = set.id;
      option.textContent = set.name;
      select.appendChild(option);
    });
    if (current && state.sets.some(function (set) { return set.id === current; })) select.value = current;
    var counts = state.tileCounts[select.value] || {};
    Object.keys(counts).forEach(function (suit) {
      var input = document.getElementById(suit + "-count");
      if (input) input.value = counts[suit];
    });
    document.getElementById("tile-count-form").onsubmit = function (event) {
      event.preventDefault();
      var setId = select.value;
      var next = {};
      ["characters", "dots", "bamboo", "winds", "dragons", "flowers", "seasons"].forEach(function (suit) {
        next[suit] = Number(document.getElementById(suit + "-count").value) || 0;
      });
      state.tileCounts[setId] = next;
      save(state);
      compareTiles(state, setId);
      status("tiles-status", "Tile counts saved and compared.", "success");
    };
    compareTiles(state, select.value);
    select.onchange = function () {
      renderTiles(data());
    };
  }

  function compareTiles(state, setId) {
    var full = window.LibraryData.tileCounts.fullSet;
    var counts = state.tileCounts[setId] || {};
    var shortageList = document.getElementById("shortage-list");
    shortageList.innerHTML = "";
    var suits = ["characters", "dots", "bamboo", "winds", "dragons", "flowers", "seasons"];
    var shortages = [];
    suits.forEach(function (suit) {
      var actual = Number(counts[suit]) || 0;
      var expected = full[suit];
      if (actual < expected) shortages.push(suit + ": " + (expected - actual) + " missing");
    });
    if (!shortages.length) {
      var item = document.createElement("li");
      item.textContent = "No shortages; this set is complete.";
      shortageList.appendChild(item);
    } else {
      shortages.forEach(function (text) {
        var item = document.createElement("li");
        item.textContent = text;
        shortageList.appendChild(item);
      });
    }
    var chart = document.getElementById("tile-bar-chart");
    chart.innerHTML = "";
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 420 220");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "220");
    suits.forEach(function (suit, index) {
      var actual = Number(counts[suit]) || 0;
      var expected = full[suit];
      var barHeight = Math.round((actual / expected) * 120);
      var rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("x", String(20 + index * 55));
      rect.setAttribute("y", String(150 - barHeight));
      rect.setAttribute("width", "32");
      rect.setAttribute("height", String(barHeight));
      rect.setAttribute("fill", "#166534");
      svg.appendChild(rect);
      var label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("x", String(36 + index * 55));
      label.setAttribute("y", "175");
      label.setAttribute("text-anchor", "middle");
      label.textContent = suit.slice(0, 3);
      svg.appendChild(label);
    });
    chart.appendChild(svg);
  }

  function renderGames(state) {
    var setSelect = document.getElementById("game-set");
    var winnerSelect = document.getElementById("game-winner");
    var loanSelect = document.getElementById("loan-set");
    setSelect.innerHTML = "";
    loanSelect.innerHTML = "";
    state.sets.forEach(function (set) {
      var option = document.createElement("option");
      option.value = set.id;
      option.textContent = set.name;
      setSelect.appendChild(option.cloneNode(true));
      loanSelect.appendChild(option);
    });
    var players = ["player-1", "player-2", "player-3", "player-4"].map(function (id) {
      return document.getElementById(id).value.trim();
    });
    winnerSelect.innerHTML = "";
    players.forEach(function (name) {
      if (!name) return;
      var option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      winnerSelect.appendChild(option);
    });
    ["player-1", "player-2", "player-3", "player-4"].forEach(function (id) {
      document.getElementById(id).oninput = function () { renderGames(data()); };
    });

    document.getElementById("game-form").onsubmit = function (event) {
      event.preventDefault();
      var players = ["player-1", "player-2", "player-3", "player-4"].map(function (id) {
        return document.getElementById(id).value.trim();
      });
      if (players.some(function (name) { return !name; })) {
        status("games-status", "Enter all four player names.", "error");
        return;
      }
      var game = {
        id: "game-" + Date.now(),
        date: document.getElementById("game-date").value,
        setId: document.getElementById("game-set").value,
        players: players,
        winner: document.getElementById("game-winner").value
      };
      state.games.push(game);
      save(state);
      renderGames(state);
      status("games-status", "Game saved.", "success");
    };

    var gamesList = document.getElementById("games-list");
    gamesList.innerHTML = "";
    if (!state.games.length) {
      gamesList.textContent = "No games saved yet.";
    } else {
      state.games.forEach(function (game) {
        var p = document.createElement("p");
        p.textContent = game.date + " - " + game.players.join(", ") + " - winner: " + game.winner;
        gamesList.appendChild(p);
      });
    }

    var wins = {};
    state.games.forEach(function (game) {
      wins[game.winner] = (wins[game.winner] || 0) + 1;
    });
    var winsList = document.getElementById("wins-list");
    winsList.innerHTML = "";
    Object.keys(wins).forEach(function (name) {
      var p = document.createElement("p");
      p.textContent = name + ": " + wins[name] + " win(s)";
      winsList.appendChild(p);
    });
    if (!Object.keys(wins).length) winsList.textContent = "No wins recorded yet.";

    document.getElementById("export-games-csv").onclick = function () {
      var lines = ["date,set,players,winner"];
      state.games.forEach(function (game) {
        lines.push([game.date, game.setId, '"' + game.players.join("; ") + '"', game.winner].join(","));
      });
      var blob = new Blob([lines.join("\n")], { type: "text/csv" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = "fourwinds-games.csv";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      status("games-status", "Games exported as CSV.", "success");
    };

    renderLoans(state);
  }

  function renderLoans(state) {
    var today = new Date().toISOString().slice(0, 10);
    var list = document.getElementById("loans-list");
    list.innerHTML = "";
    if (!state.loans.length) {
      list.textContent = "No loans recorded.";
      status("loans-status", "No loans recorded.", "");
      return;
    }
    status("loans-status", state.loans.length + " loan(s) recorded.", "success");
    state.loans.forEach(function (loan) {
      var card = document.createElement("article");
      card.className = "card";
      var set = state.sets.filter(function (item) { return item.id === loan.setId; })[0];
      var title = document.createElement("h3");
      title.textContent = set ? set.name : loan.setId;
      var meta = document.createElement("p");
      meta.textContent = "Borrower: " + loan.borrower + " - due " + loan.dueDate;
      card.appendChild(title);
      card.appendChild(meta);
      if (!loan.returned && loan.dueDate < today) {
        var badge = document.createElement("span");
        badge.className = "badge overdue";
        badge.textContent = "Overdue";
        card.appendChild(badge);
      }
      if (!loan.returned) {
        var button = document.createElement("button");
        button.type = "button";
        button.textContent = "Mark returned";
        button.onclick = function () {
          var latest = data();
          var target = latest.loans.filter(function (item) { return item.id === loan.id; })[0];
          if (target) target.returned = true;
          save(latest);
          renderGames(latest);
          status("loans-status", "Loan marked returned.", "success");
        };
        card.appendChild(button);
      } else {
        var returned = document.createElement("p");
        returned.textContent = "Returned";
        card.appendChild(returned);
      }
      list.appendChild(card);
    });

    document.getElementById("loan-form").onsubmit = function (event) {
      event.preventDefault();
      var setId = document.getElementById("loan-set").value;
      var set = state.sets.filter(function (item) { return item.id === setId; })[0];
      if (!set || set.status !== "complete") {
        status("loans-status", "Only complete sets can be lent.", "error");
        return;
      }
      var loan = {
        id: "loan-" + Date.now(),
        setId: setId,
        borrower: document.getElementById("loan-borrower").value.trim(),
        dueDate: document.getElementById("loan-due-date").value,
        returned: false
      };
      state.loans.push(loan);
      set.status = "on loan";
      save(state);
      renderGames(state);
      status("loans-status", "Set lent.", "success");
    };
  }

  document.addEventListener("DOMContentLoaded", function () {
    var page = document.body.dataset.page;
    var state = data();
    if (page === "home") renderHome(state);
    if (page === "sets") {
      document.getElementById("material-filter").onchange = function () { renderSets(data()); };
      document.getElementById("status-filter").onchange = function () { renderSets(data()); };
      renderSets(state);
    }
    if (page === "tiles") renderTiles(state);
    if (page === "games") renderGames(state);
  });
})();
