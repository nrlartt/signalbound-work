(function () {
  'use strict';

  var STORAGE_KEY = 'gondola.trips';
  var HULL_LIMIT = 420;

  function safeGetTrips() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function safeSetTrips(trips) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadCheck(passengers, averageWeight) {
    var totalLoad = Number(passengers) * Number(averageWeight);
    var remaining = HULL_LIMIT - totalLoad;
    return {
      totalLoad: totalLoad,
      remaining: remaining,
      status: totalLoad <= HULL_LIMIT ? 'Within limit' : 'Over hull limit'
    };
  }

  function trimEstimate(bowWeight, sternWeight) {
    var difference = Number(bowWeight) - Number(sternWeight);
    var label = 'Level';
    if (Math.abs(difference) > 5) {
      label = difference > 0 ? 'Bow heavy' : 'Stern heavy';
    }
    var tilt = Math.max(-12, Math.min(12, difference / 10));
    return { difference: difference, label: label, tilt: tilt };
  }

  function renderTrips(root) {
    var list = root.querySelector('#trip-list');
    var count = root.querySelector('#trip-count');
    var empty = root.querySelector('#trip-empty');
    var status = root.querySelector('#trip-status');
    var trips = safeGetTrips();
    list.innerHTML = '';
    trips.forEach(function (trip, index) {
      var item = document.createElement('li');
      var text = document.createElement('span');
      text.textContent = trip.route + ' - ' + trip.passengers + ' passengers, ' + trip.load + ' kg, ' + trip.date;
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Delete';
      button.setAttribute('data-index', String(index));
      item.appendChild(text);
      item.appendChild(button);
      list.appendChild(item);
    });
    count.textContent = String(trips.length);
    if (empty) {
      empty.style.display = trips.length ? 'none' : '';
    }
    if (status) {
      status.textContent = trips.length ? trips.length + ' trip(s) logged.' : 'No trips logged yet.';
    }
  }

  function init(root) {
    root = root || document;

    var loadForm = root.querySelector('#load-form');
    if (loadForm) {
      loadForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var passengers = Number(root.querySelector('#passengers').value);
        var averageWeight = Number(root.querySelector('#average-weight').value);
        var result = root.querySelector('#load-result');
        if (!Number.isInteger(passengers) || passengers < 0 || passengers > 6) {
          result.textContent = 'Enter 0 to 6 passengers.';
          return;
        }
        if (!Number.isFinite(averageWeight) || averageWeight < 30 || averageWeight > 140) {
          result.textContent = 'Enter an average weight from 30 to 140 kg.';
          return;
        }
        var data = loadCheck(passengers, averageWeight);
        root.querySelector('#total-load').textContent = data.totalLoad + ' kg';
        root.querySelector('#remaining-capacity').textContent = data.remaining + ' kg';
        root.querySelector('#load-status').textContent = data.status;
        result.textContent = data.status + ': ' + data.totalLoad + ' kg used, ' + data.remaining + ' kg remaining.';
      });
    }

    var trimForm = root.querySelector('#trim-form');
    if (trimForm) {
      trimForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var bowWeight = Number(root.querySelector('#bow-weight').value);
        var sternWeight = Number(root.querySelector('#stern-weight').value);
        var result = root.querySelector('#trim-result');
        if (!Number.isFinite(bowWeight) || bowWeight < 0 || bowWeight > 300 ||
            !Number.isFinite(sternWeight) || sternWeight < 0 || sternWeight > 300) {
          result.textContent = 'Enter bow and stern weights from 0 to 300 kg.';
          return;
        }
        var data = trimEstimate(bowWeight, sternWeight);
        root.querySelector('#trim-difference').textContent = data.difference + ' kg';
        root.querySelector('#trim-label').textContent = data.label;
        root.querySelector('#trim-tilt').textContent = data.tilt.toFixed(1) + ' deg';
        var body = root.querySelector('#gondola-body');
        if (body) {
          body.setAttribute('transform', 'translate(160 92) rotate(' + data.tilt + ')');
        }
        result.textContent = data.label + ': ' + data.difference + ' kg difference.';
      });
    }

    var tripForm = root.querySelector('#trip-form');
    if (tripForm) {
      tripForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var route = String(root.querySelector('#route-name').value || '').trim();
        var passengers = Number(root.querySelector('#trip-passengers').value);
        var load = Number(root.querySelector('#trip-load').value);
        var date = String(root.querySelector('#trip-date').value || '').trim();
        var status = root.querySelector('#trip-status');
        if (route.length < 2 || route.length > 40) {
          status.textContent = 'Enter a route name.';
          return;
        }
        if (!Number.isInteger(passengers) || passengers < 0 || passengers > 6) {
          status.textContent = 'Enter 0 to 6 passengers.';
          return;
        }
        if (!Number.isFinite(load) || load < 0 || load > 420) {
          status.textContent = 'Enter a total load from 0 to 420 kg.';
          return;
        }
        if (!date) {
          date = new Date().toISOString().slice(0, 10);
        }
        var trips = safeGetTrips();
        trips.push({ route: route, passengers: passengers, load: load, date: date });
        if (!safeSetTrips(trips)) {
          status.textContent = 'Could not save trip.';
          return;
        }
        renderTrips(root);
      });
    }

    var tripList = root.querySelector('#trip-list');
    if (tripList) {
      tripList.addEventListener('click', function (event) {
        var target = event.target;
        if (!target || target.tagName !== 'BUTTON') return;
        var index = Number(target.getAttribute('data-index'));
        var trips = safeGetTrips();
        if (!Number.isInteger(index) || index < 0 || index >= trips.length) return;
        trips.splice(index, 1);
        safeSetTrips(trips);
        renderTrips(root);
      });
    }

    renderTrips(root);
  }

  var api = {
    init: init,
    loadCheck: loadCheck,
    trimEstimate: trimEstimate,
    storageKey: STORAGE_KEY
  };

  if (typeof window !== 'undefined') {
    window.GondolaCanalApp = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
