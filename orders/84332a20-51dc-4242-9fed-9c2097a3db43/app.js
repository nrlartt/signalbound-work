(function () {
  "use strict";

  var data = window.AviaryData || { birds: [], stations: [], checks: [] };
  var birds = Array.isArray(data.birds) ? data.birds.slice() : [];
  var stations = Array.isArray(data.stations) ? data.stations.slice() : [];
  var seedChecks = Array.isArray(data.checks) ? data.checks.slice() : [];

  function readStorage(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  var statusMap = {};
  readStorage("aviary.status", []).forEach(function (entry) {
    if (entry && entry.birdId) statusMap[entry.birdId] = entry.status;
  });

  function birdStatus(bird) {
    return statusMap[bird.id] || bird.status;
  }

  function allBirds() {
    return birds.map(function (bird) {
      return { id: bird.id, name: bird.name, species: bird.species, ageYears: bird.ageYears, status: birdStatus(bird) };
    });
  }

  function setStatusMessage(id, message, isError) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = message;
    el.className = isError ? "status-region error" : "status-region";
  }

  function optionList(select, items, valueKey, labelFn) {
    if (!select) return;
    select.innerHTML = "";
    items.forEach(function (item) {
      var option = document.createElement("option");
      option.value = item[valueKey];
      option.textContent = labelFn(item);
      select.appendChild(option);
    });
  }

  function renderBirdCards(container, list) {
    if (!container) return;
    container.innerHTML = "";
    if (!list.length) {
      var empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "No birds match this filter.";
      container.appendChild(empty);
      return;
    }
    list.forEach(function (bird) {
      var card = document.createElement("article");
      card.className = "card";
      var title = document.createElement("h3");
      title.textContent = bird.name;
      var species = document.createElement("p");
      species.textContent = bird.species + " · " + bird.ageYears + " years";
      var status = document.createElement("span");
      status.className = "chip status-" + bird.status.toLowerCase();
      status.textContent = bird.status;
      card.appendChild(title);
      card.appendChild(species);
      card.appendChild(status);
      container.appendChild(card);
    });
  }

  var page = document.body ? document.body.dataset.page : "";

  if (page === "index") {
    var statBirds = document.getElementById("stat-birds");
    var statWatch = document.getElementById("stat-watch");
    var statChecks = document.getElementById("stat-checks");
    var list = allBirds();
    if (statBirds) statBirds.textContent = String(list.length);
    if (statWatch) statWatch.textContent = String(list.filter(function (b) { return b.status === "Watch"; }).length);
    var checks = readStorage("aviary.checks", seedChecks);
    var weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    var recent = checks.filter(function (c) { return new Date(c.date) >= weekAgo; }).length;
    if (statChecks) statChecks.textContent = String(recent);
    setStatusMessage("status-region", "Loaded " + list.length + " birds and " + checks.length + " checks.", false);
  }

  if (page === "birds") {
    var searchInput = document.getElementById("bird-search");
    var filterButtons = document.querySelectorAll("[data-action='filter-species']");
    var birdsList = document.getElementById("birds-list");
    var currentFilter = "all";

    function applyBirdFilters() {
      var query = searchInput ? searchInput.value.trim().toLowerCase() : "";
      var filtered = allBirds().filter(function (bird) {
        var speciesOk = currentFilter === "all" || bird.species === currentFilter;
        var nameOk = !query || bird.name.toLowerCase().indexOf(query) !== -1;
        return speciesOk && nameOk;
      });
      renderBirdCards(birdsList, filtered);
      setStatusMessage("bird-status", filtered.length + " bird(s) shown.", false);
    }

    filterButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentFilter = btn.getAttribute("data-filter") || "all";
        filterButtons.forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        applyBirdFilters();
      });
    });

    if (searchInput) searchInput.addEventListener("input", applyBirdFilters);

    var statusForm = document.getElementById("status-form");
    var statusBird = document.getElementById("status-bird");
    var statusValue = document.getElementById("status-value");
    optionList(statusBird, allBirds(), "id", function (b) { return b.name; });

    if (statusForm) {
      statusForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var birdId = statusBird ? statusBird.value : "";
        var status = statusValue ? statusValue.value : "";
        if (!birdId || !status) return;
        var entries = readStorage("aviary.status", []);
        var found = false;
        entries = entries.map(function (entry) {
          if (entry.birdId === birdId) { found = true; return { birdId: birdId, status: status }; }
          return entry;
        });
        if (!found) entries.push({ birdId: birdId, status: status });
        statusMap[birdId] = status;
        if (!writeStorage("aviary.status", entries)) {
          setStatusMessage("bird-status", "Storage blocked; status not saved.", true);
          return;
        }
        setStatusMessage("bird-status", "Status updated.", false);
        applyBirdFilters();
        optionList(statusBird, allBirds(), "id", function (b) { return b.name; });
      });
    }

    applyBirdFilters();
  }

  if (page === "feeding") {
    var feedingForm = document.getElementById("feeding-form");
    var feedingBird = document.getElementById("feeding-bird");
    var feedingStation = document.getElementById("feeding-station");
    var feedingList = document.getElementById("feeding-list");
    optionList(feedingBird, allBirds(), "id", function (b) { return b.name; });
    optionList(feedingStation, stations, "id", function (s) { return s.name; });

    function assignments() {
      return readStorage("aviary.feeding", []);
    }

    function renderFeeding() {
      if (!feedingList) return;
      feedingList.innerHTML = "";
      var grouped = {};
      stations.forEach(function (s) { grouped[s.id] = []; });
      assignments().forEach(function (a) {
        if (grouped[a.stationId]) grouped[a.stationId].push(a);
      });
      stations.forEach(function (station) {
        var card = document.createElement("article");
        card.className = "card";
        var title = document.createElement("h3");
        title.textContent = station.name;
        var meta = document.createElement("p");
        meta.textContent = station.seedMix + " · capacity " + station.capacityBirds;
        var assigned = grouped[station.id] || [];
        var count = document.createElement("p");
        count.textContent = assigned.length + " / " + station.capacityBirds + " birds";
        card.appendChild(title);
        card.appendChild(meta);
        card.appendChild(count);
        if (assigned.length >= station.capacityBirds) {
          var warn = document.createElement("p");
          warn.className = "error";
          warn.textContent = "Station is full.";
          card.appendChild(warn);
        }
        var ul = document.createElement("ul");
        assigned.forEach(function (a) {
          var bird = allBirds().filter(function (b) { return b.id === a.birdId; })[0];
          var li = document.createElement("li");
          li.textContent = bird ? bird.name : a.birdId;
          ul.appendChild(li);
        });
        card.appendChild(ul);
        feedingList.appendChild(card);
      });
      setStatusMessage("feeding-status", assignments().length + " assignment(s) saved.", false);
    }

    if (feedingForm) {
      feedingForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var birdId = feedingBird ? feedingBird.value : "";
        var stationId = feedingStation ? feedingStation.value : "";
        var bird = allBirds().filter(function (b) { return b.id === birdId; })[0];
        if (bird && bird.status === "Resting") {
          setStatusMessage("feeding-status", "Resting birds stay at their current station.", true);
          return;
        }
        var entries = assignments();
        entries = entries.filter(function (a) { return a.birdId !== birdId; });
        entries.push({ birdId: birdId, stationId: stationId });
        if (!writeStorage("aviary.feeding", entries)) {
          setStatusMessage("feeding-status", "Storage blocked; assignment not saved.", true);
          return;
        }
        setStatusMessage("feeding-status", "Station assigned.", false);
        renderFeeding();
      });
    }

    renderFeeding();
  }

  if (page === "health") {
    var healthForm = document.getElementById("health-form");
    var healthBird = document.getElementById("health-bird");
    var healthWeight = document.getElementById("health-weight");
    var healthDate = document.getElementById("health-date");
    var latestWeights = document.getElementById("latest-weights");
    var checksList = document.getElementById("checks-list");
    var chartGroup = document.getElementById("weight-chart");
    optionList(healthBird, allBirds(), "id", function (b) { return b.name; });

    function checks() {
      return readStorage("aviary.checks", seedChecks);
    }

    function latestByBird() {
      var map = {};
      checks().forEach(function (c) {
        if (!map[c.birdId] || new Date(c.date) > new Date(map[c.birdId].date)) map[c.birdId] = c;
      });
      return map;
    }

    function renderHealth() {
      if (latestWeights) {
        latestWeights.innerHTML = "";
        var latest = latestByBird();
        allBirds().forEach(function (bird) {
          var c = latest[bird.id];
          var card = document.createElement("article");
          card.className = "card";
          var title = document.createElement("h3");
          title.textContent = bird.name;
          var weight = document.createElement("p");
          weight.textContent = c ? c.weightG + " g on " + c.date : "No check recorded";
          card.appendChild(title);
          card.appendChild(weight);
          latestWeights.appendChild(card);
        });
      }

      if (checksList) {
        checksList.innerHTML = "";
        var allChecks = checks();
        if (!allChecks.length) {
          var empty = document.createElement("p");
          empty.className = "empty";
          empty.textContent = "No health checks recorded.";
          checksList.appendChild(empty);
        } else {
          var table = document.createElement("table");
          var thead = document.createElement("thead");
          var headRow = document.createElement("tr");
          ["Bird", "Weight (g)", "Date", ""].forEach(function (h) {
            var th = document.createElement("th");
            th.textContent = h;
            headRow.appendChild(th);
          });
          thead.appendChild(headRow);
          table.appendChild(thead);
          var tbody = document.createElement("tbody");
          allChecks.forEach(function (c) {
            var bird = allBirds().filter(function (b) { return b.id === c.birdId; })[0];
            var row = document.createElement("tr");
            var tdBird = document.createElement("td");
            tdBird.textContent = bird ? bird.name : c.birdId;
            var tdWeight = document.createElement("td");
            tdWeight.textContent = c.weightG;
            var tdDate = document.createElement("td");
            tdDate.textContent = c.date;
            var tdAction = document.createElement("td");
            var del = document.createElement("button");
            del.className = "danger";
            del.type = "button";
            del.textContent = "Delete";
            del.setAttribute("data-check-id", c.id);
            del.addEventListener("click", function () {
              var remaining = checks().filter(function (x) { return x.id !== c.id; });
              if (writeStorage("aviary.checks", remaining)) {
                setStatusMessage("health-status", "Check deleted.", false);
                renderHealth();
              } else {
                setStatusMessage("health-status", "Storage blocked; check not deleted.", true);
              }
            });
            tdAction.appendChild(del);
            row.appendChild(tdBird);
            row.appendChild(tdWeight);
            row.appendChild(tdDate);
            row.appendChild(tdAction);
            tbody.appendChild(row);
          });
          table.appendChild(tbody);
          checksList.appendChild(table);
        }
      }

      if (chartGroup) {
        chartGroup.innerHTML = "";
        var speciesWeights = {};
        var speciesCounts = {};
        Object.keys(latestByBird()).forEach(function (birdId) {
          var bird = allBirds().filter(function (b) { return b.id === birdId; })[0];
          if (!bird) return;
          var w = latestByBird()[birdId].weightG;
          speciesWeights[bird.species] = (speciesWeights[bird.species] || 0) + w;
          speciesCounts[bird.species] = (speciesCounts[bird.species] || 0) + 1;
        });
        var speciesList = Object.keys(speciesWeights);
        var max = 1;
        speciesList.forEach(function (s) {
          var avg = speciesWeights[s] / speciesCounts[s];
          if (avg > max) max = avg;
        });
        speciesList.forEach(function (s, i) {
          var avg = speciesWeights[s] / speciesCounts[s];
          var height = Math.round((avg / max) * 150);
          var x = 40 + i * 90;
          var rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
          rect.setAttribute("x", String(x));
          rect.setAttribute("y", String(180 - height));
          rect.setAttribute("width", "50");
          rect.setAttribute("height", String(height));
          rect.setAttribute("fill", "#1D4ED8");
          chartGroup.appendChild(rect);
          var label = document.createElementNS("http://www.w3.org/2000/svg", "text");
          label.setAttribute("x", String(x + 25));
          label.setAttribute("y", "200");
          label.setAttribute("text-anchor", "middle");
          label.setAttribute("font-size", "12");
          label.textContent = s;
          chartGroup.appendChild(label);
        });
      }

      setStatusMessage("health-status", checks().length + " check(s) recorded.", false);
    }

    if (healthForm) {
      healthForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var birdId = healthBird ? healthBird.value : "";
        var weight = Number(healthWeight ? healthWeight.value : "");
        var date = healthDate ? healthDate.value : "";
        if (!Number.isFinite(weight) || weight < 5 || weight > 800) {
          setStatusMessage("health-status", "Enter 5 to 800 grams.", true);
          return;
        }
        if (!birdId || !date) {
          setStatusMessage("health-status", "Bird and date are required.", true);
          return;
        }
        var entries = checks();
        entries.push({ id: "check-" + Date.now(), birdId: birdId, weightG: weight, date: date });
        if (!writeStorage("aviary.checks", entries)) {
          setStatusMessage("health-status", "Storage blocked; check not saved.", true);
          return;
        }
        setStatusMessage("health-status", "Check recorded.", false);
        renderHealth();
      });
    }

    var exportBtn = document.querySelector("[data-action='export-csv']");
    if (exportBtn) {
      exportBtn.addEventListener("click", function () {
        var rows = [["id", "birdId", "weightG", "date"]];
        checks().forEach(function (c) {
          rows.push([c.id, c.birdId, c.weightG, c.date]);
        });
        var csv = rows.map(function (r) { return r.join(","); }).join("\n");
        var blob = new Blob([csv], { type: "text/csv" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "aviary-checks.csv";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    }

    renderHealth();
  }
})();
