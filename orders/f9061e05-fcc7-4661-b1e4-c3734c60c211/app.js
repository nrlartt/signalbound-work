document.addEventListener('DOMContentLoaded', function () {
  var timeInput = document.getElementById('session-time');
  var sessionResult = document.getElementById('session-result');
  var footInput = document.getElementById('foot-length');
  var sizeResult = document.getElementById('size-result');
  var ageInput = document.getElementById('age');
  var hoursInput = document.getElementById('hours');
  var priceResult = document.getElementById('price-result');
  var countdown = document.getElementById('ice-countdown');
  var sessions = [600, 750, 900, 1050, 1200];

  function updateSession() {
    var value = timeInput.value;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
      sessionResult.textContent = 'Type a time as HH:MM';
      return;
    }
    var parts = value.split(':');
    var minuteOfDay = Number(parts[0]) * 60 + Number(parts[1]);
    for (var i = 0; i < sessions.length; i += 1) {
      var start = sessions[i];
      if (minuteOfDay >= start && minuteOfDay < start + 90) {
        sessionResult.textContent = 'Open now until ' + formatTime(start + 90);
        return;
      }
      if (minuteOfDay < start) {
        sessionResult.textContent = 'Next session at ' + formatTime(start);
        return;
      }
    }
    sessionResult.textContent = 'Next session tomorrow at 10:00';
  }

  function formatTime(minutes) {
    var hours = Math.floor(minutes / 60);
    var mins = minutes % 60;
    return String(hours).padStart(2, '0') + ':' + String(mins).padStart(2, '0');
  }

  function updateSize() {
    var raw = footInput.value;
    var length = Number(raw);
    if (!/^\d+$/.test(raw) || length < 200 || length > 320) {
      sizeResult.textContent = 'Foot length must be 200-320 mm';
      return;
    }
    var size = Math.ceil((length + 15) * 3 / 20);
    sizeResult.textContent = 'Your skate size: ' + size;
  }

  function updatePrice() {
    var ageRaw = ageInput.value;
    var hoursRaw = hoursInput.value;
    var age = Number(ageRaw);
    var hours = Number(hoursRaw);
    if (!/^\d+$/.test(ageRaw) || age < 0 || age > 120 || !/^\d+$/.test(hoursRaw) || hours < 1 || hours > 4) {
      priceResult.textContent = 'Check age and hours';
      return;
    }
    var hourlyPence = age < 12 ? 250 : 400;
    var totalPence = Math.min(hourlyPence * hours, 1200);
    var pounds = Math.floor(totalPence / 100);
    var pence = String(totalPence % 100).padStart(2, '0');
    priceResult.textContent = 'Hire: £' + pounds + '.' + pence;
  }

  function updateCountdown() {
    var remaining = 2020000000 - Math.floor(Date.now() / 1000);
    if (remaining <= 0) {
      countdown.textContent = 'The new ice is open';
      return;
    }
    var days = Math.floor(remaining / 86400);
    var hours = Math.floor((remaining % 86400) / 3600);
    var minutes = Math.floor((remaining % 3600) / 60);
    countdown.textContent = 'New ice surface in ' + days + ' days, ' + hours + ' hours, ' + minutes + ' minutes';
  }

  timeInput.addEventListener('input', updateSession);
  timeInput.addEventListener('change', updateSession);
  footInput.addEventListener('input', updateSize);
  ageInput.addEventListener('input', updatePrice);
  hoursInput.addEventListener('input', updatePrice);
  updateSession();
  updateSize();
  updatePrice();
  updateCountdown();
  window.setInterval(updateCountdown, 30000);
});