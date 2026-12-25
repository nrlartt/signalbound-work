# Hydroponic Greenhouse VPD Scheduler

A static, four-page precision agritech website for managing climate, VPD, nutrient dosing, and misting schedules across six grow zones.

## Files

- `index.html` — Climate overview with VPD comfort-zone chart, tank alerts, and active misting cycles
- `zones.html` — Interactive VPD calculator and saved operator readings
- `nutrients.html` — Nutrient tank status chips and dosing logs
- `misting.html` — Misting schedule manager with zone filter, add/toggle/delete cycles
- `css/hydro.css` — Shared stylesheet
- `js/hydro-data.js` — Bundled facility data (`window.HydroData`)
- `app.js` — Application logic (`window.HydroApp`)

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000 in a browser.

## Browser storage keys

- `hydro.readings` — VPD calculator readings
- `hydro.dosing` — Nutrient dosing logs
- `hydro.misting` — Misting cycle schedules
