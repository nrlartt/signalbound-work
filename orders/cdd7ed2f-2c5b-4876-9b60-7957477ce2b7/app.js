document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('crossing-form');
  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var lengthInput = document.getElementById('boat-length');
      var speedInput = document.getElementById('boat-speed');
      var result = document.getElementById('crossing-result');
      var warning = document.getElementById('crossing-warning');
      var length = Number(lengthInput.value);
      var speed = Number(speedInput.value);
      if (!Number.isFinite(length) || length < 5 || length > 22) {
        result.textContent = 'Enter a boat length from 5 to 22 m.';
        warning.textContent = '';
        return;
      }
      if (!Number.isFinite(speed) || speed < 1) {
        result.textContent = 'Enter a speed of at least 1 km/h.';
        warning.textContent = '';
        return;
      }
      var distance = 307 + length;
      var minutes = distance / (speed * 1000 / 60);
      result.textContent = 'Estimated crossing time: ' + minutes.toFixed(1) + ' minutes.';
      warning.textContent = speed > 4 ? 'Warning: the chosen speed exceeds 4 km/h.' : '';
    });
  }
  var printButton = document.getElementById('print-checklist');
  if (printButton) {
    printButton.addEventListener('click', function () {
      window.print();
    });
  }
});