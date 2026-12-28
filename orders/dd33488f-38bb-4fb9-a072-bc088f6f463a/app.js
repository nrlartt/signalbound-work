document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('planner-form');
  if (form) {
    var status = document.getElementById('planner-status');
    var result = document.getElementById('planner-result');
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var draught = Number(document.getElementById('draught').value);
      var tide = Number(document.getElementById('tide').value);
      if (!validatePlannerInput(draught, tide)) {
        status.textContent = 'Enter a draught from 3 to 42 m and a tide from 0 to 7 m.';
        result.textContent = '';
        return;
      }
      var clearance = calculateClearance(draught, tide);
      status.textContent = 'Calculation complete.';
      result.textContent = 'Clearance: ' + clearance.toFixed(1) + ' m. ' + (needsLift(clearance) ? 'A lift is needed.' : 'No lift is needed.');
    });
    var reset = document.getElementById('reset-planner');
    if (reset) {
      reset.addEventListener('click', function () {
        document.getElementById('draught').value = '';
        document.getElementById('tide').value = '';
        status.textContent = '';
        result.textContent = '';
      });
    }
  }
  var printButton = document.getElementById('print-checklist');
  if (printButton) {
    printButton.addEventListener('click', function () {
      window.print();
    });
  }
});
