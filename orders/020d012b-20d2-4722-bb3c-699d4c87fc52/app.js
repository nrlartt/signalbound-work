document.addEventListener('DOMContentLoaded', function () {
  var sectors = [
    { name: 'Inner Ring A', group: 'Inner Ring', mirrors: 920, status: 'tracking' },
    { name: 'Inner Ring B', group: 'Inner Ring', mirrors: 910, status: 'stowed' },
    { name: 'Mid Arc North', group: 'Mid Arc', mirrors: 1040, status: 'tracking' },
    { name: 'Mid Arc South', group: 'Mid Arc', mirrors: 1010, status: 'maintenance' },
    { name: 'East Wing Upper', group: 'East Wing', mirrors: 880, status: 'tracking' },
    { name: 'East Wing Lower', group: 'East Wing', mirrors: 860, status: 'stowed' },
    { name: 'Outer Perimeter West', group: 'Outer Perimeter', mirrors: 930, status: 'tracking' },
    { name: 'Outer Perimeter East', group: 'Outer Perimeter', mirrors: 950, status: 'stowed' }
  ];

  var sectorGrid = document.getElementById('sector-grid');
  var sectorStatus = document.getElementById('sector-status');
  var sectorFilter = document.getElementById('sector-filter');
  var statusFilter = document.getElementById('status-filter');

  function renderSectors() {
    var groupValue = sectorFilter.value;
    var statusValue = statusFilter.value;
    var visible = sectors.filter(function (sector) {
      return (groupValue === 'all' || sector.group === groupValue) &&
        (statusValue === 'all' || sector.status === statusValue);
    });

    sectorGrid.innerHTML = '';
    visible.forEach(function (sector) {
      var card = document.createElement('article');
      card.className = 'sector-card';
      card.innerHTML = '<h3>' + sector.name + '</h3>' +
        '<p>Sector: ' + sector.group + '</p>' +
        '<p>Mirrors: ' + sector.mirrors.toLocaleString() + '</p>' +
        '<span class="badge ' + sector.status + '">' + sector.status + '</span>';
      sectorGrid.appendChild(card);
    });

    sectorStatus.textContent = visible.length + ' of ' + sectors.length + ' sectors shown.';
  }

  sectorFilter.addEventListener('change', renderSectors);
  statusFilter.addEventListener('change', renderSectors);
  renderSectors();

  var hotMass = document.getElementById('hot-mass');
  var hotTemp = document.getElementById('hot-temp');
  var turbineOutput = document.getElementById('turbine-output');
  var hotMassValue = document.getElementById('hot-mass-value');
  var hotTempValue = document.getElementById('hot-temp-value');
  var turbineValue = document.getElementById('turbine-output-value');
  var thermalOutput = document.getElementById('thermal-mwh');
  var dispatchOutput = document.getElementById('dispatch-hours');
  var simulatorStatus = document.getElementById('simulator-status');
  var calculateButton = document.getElementById('calculate-dispatch');

  function updateSliderLabels() {
    hotMassValue.textContent = hotMass.value;
    hotTempValue.textContent = hotTemp.value;
    turbineValue.textContent = turbineOutput.value;
  }

  function calculateDispatch() {
    var mass = Number(hotMass.value);
    var temperature = Number(hotTemp.value);
    var output = Number(turbineOutput.value);
    var thermalMwh = mass * 1000 * 1.52 * (temperature - 290) / 3600000;
    var electricalMwh = thermalMwh * 0.41;
    var hours = electricalMwh / output;
    thermalOutput.textContent = thermalMwh.toFixed(1);
    dispatchOutput.textContent = hours.toFixed(2);
    simulatorStatus.textContent = 'Calculated ' + thermalMwh.toFixed(1) + ' MWh thermal and ' + hours.toFixed(2) + ' dispatch hours.';
  }

  hotMass.addEventListener('input', updateSliderLabels);
  hotTemp.addEventListener('input', updateSliderLabels);
  turbineOutput.addEventListener('input', updateSliderLabels);
  calculateButton.addEventListener('click', calculateDispatch);
  updateSliderLabels();
  calculateDispatch();
});
