(function () {
  "use strict";

  var STORAGE_KEY = "mewsline.flights";
  var flights = [];
  var sortAscending = true;

  function $(id) { return document.getElementById(id); }

  function readStorage() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writeStorage(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      return true;
    } catch (e) {
      return false;
    }
  }

  function parseWeight(value) {
    var n = Number(value);
    if (!Number.isFinite(n) || n < 80 || n > 2000) return null;
    return n;
  }

  function updateWeight() {
    var currentInput = $("currentWeight");
    var targetInput = $("targetWeight");
    var status = $("weightStatus");
    var food = $("foodPortion");
    var current = parseWeight(currentInput.value);
    var target = parseWeight(targetInput.value);

    if (current === null) {
      status.textContent = "Enter 80 to 2000 grams.";
      food.textContent = "0.0 g";
      return;
    }
    if (target === null) {
      status.textContent = "Enter 80 to 2000 grams.";
      food.textContent = "0.0 g";
      return;
    }

    var difference = current - target;
    var tolerance = target * 0.02;
    var state = Math.abs(difference) <= tolerance
      ? "At flying weight"
      : difference > 0
        ? "Above flying weight"
        : "Below flying weight";

    status.textContent = state + " (" + difference + " g).";
    food.textContent = (current * 0.1).toFixed(1) + " g";
  }

  function renderFlights() {
    var container = $("flightLog");
    var count = $("flightCount");
    var sorted = flights.slice().sort(function (a, b) {
      var left = new Date(a.date).getTime();
      var right = new Date(b.date).getTime();
      return sortAscending ? left - right : right - left;
    });

    count.textContent = String(flights.length);
    if (!sorted.length) {
      container.textContent = "No flights logged yet.";
      return;
    }

    container.innerHTML = "";
    sorted.forEach(function (flight) {
      var row = document.createElement("div");
      row.className = "flight-row";
      row.innerHTML =
        "<span>" + escapeHtml(flight.name) + "</span>" +
        "<span>" + flight.current + " g / " + flight.target + " g</span>" +
        "<span>" + flight.date + "</span>" +
        "<button type=\"button\" data-delete=\"" + flight.id + "\">Delete</button>";
      container.appendChild(row);
    });
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function saveFlight() {
    var nameInput = $("birdName");
    var name = nameInput.value.trim();
    var status = $("flightLog");
    if (name.length < 2 || name.length > 40) {
      status.textContent = "Enter a bird name.";
      return;
    }

    var current = parseWeight($("currentWeight").value);
    var target = parseWeight($("targetWeight").value);
    if (current === null || target === null) {
      status.textContent = "Enter 80 to 2000 grams.";
      return;
    }

    flights.push({
      id: String(Date.now()) + "-" + Math.random().toString(36).slice(2),
      name: name,
      current: current,
      target: target,
      date: new Date().toISOString().slice(0, 10)
    });
    writeStorage(flights);
    nameInput.value = "";
    renderFlights();
  }

  function deleteFlight(id) {
    flights = flights.filter(function (flight) { return flight.id !== id; });
    writeStorage(flights);
    renderFlights();
  }

  function init() {
    flights = readStorage();
    $("currentWeight").addEventListener("input", updateWeight);
    $("targetWeight").addEventListener("input", updateWeight);
    $("saveFlight").addEventListener("click", saveFlight);
    $("sortDate").addEventListener("click", function () {
      sortAscending = !sortAscending;
      renderFlights();
    });
    $("flightLog").addEventListener("click", function (event) {
      var button = event.target.closest("[data-delete]");
      if (button) deleteFlight(button.getAttribute("data-delete"));
    });
    updateWeight();
    renderFlights();
  }

  window.MewslineApp = { init: init };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();