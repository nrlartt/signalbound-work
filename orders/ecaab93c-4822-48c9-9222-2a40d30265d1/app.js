document.addEventListener('DOMContentLoaded', function () {
  var status = document.getElementById('status');
  if (status) status.textContent = 'Ready.';
  var polder = document.getElementById('polderLevel');
  var low = document.getElementById('lowBasin');
  var high = document.getElementById('highBasin');
  var waterStatus = document.getElementById('waterStatus');
  function updateWater() {
    if (!polder || !low || !high || !waterStatus) return;
    var state = waterPumpingState(Number(polder.value), Number(low.value), Number(high.value));
    waterStatus.textContent = (state.lowMills ? 'Low mills pumping. ' : 'Low mills idle. ') + (state.highMills ? 'High mills pumping.' : 'High mills idle.');
  }
  if (polder) polder.addEventListener('input', updateWater);
  if (low) low.addEventListener('input', updateWater);
  if (high) high.addEventListener('input', updateWater);
  updateWater();
  var retry = document.getElementById('waterRetry');
  if (retry) retry.addEventListener('click', function () { updateWater(); if (waterStatus) waterStatus.textContent += ' Retried.'; });
  var form = document.getElementById('calcForm');
  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var volume = Number(document.getElementById('volume').value);
      var mills = Number(document.getElementById('mills').value);
      var result = document.getElementById('calcResult');
      var error = document.getElementById('calcError');
      var hours = calculatePumpingHours(volume, mills);
      if (hours === null) {
        if (error) error.textContent = 'Enter a volume from 1000 to 500000 and 1 to 19 whole mills.';
        if (result) result.textContent = '';
        return;
      }
      if (error) error.textContent = '';
      if (result) result.textContent = 'Estimated time: ' + hours.toFixed(2) + ' hours.';
    });
  }
  var reset = document.getElementById('resetCalc');
  if (reset) reset.addEventListener('click', function () {
    document.getElementById('volume').value = '';
    document.getElementById('mills').value = '';
    document.getElementById('calcResult').textContent = '';
    document.getElementById('calcError').textContent = '';
  });
});