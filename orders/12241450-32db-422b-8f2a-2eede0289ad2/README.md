# Meridian Cartograph Chart & Survey Desk

Offline map-room website for cataloguing charts, recording survey sheets, and tracking borrowed atlases.

## Files

- index.html
- charts.html
- surveys.html
- loans.html
- css/meridian.css
- js/map-data.js
- app.js
- README.md

## Run locally

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000` in a browser. No external requests, wallets, or live market data are used.

## Storage keys

Staff entries are stored as JSON in browser storage under these keys:

- `meridian.conditions` — object mapping chart ID to condition
- `meridian.surveys` — array of survey sheets
- `meridian.loans` — array of loan records
