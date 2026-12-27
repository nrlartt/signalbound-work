# Millrace Watermill Wheel & Stone Log

A four-page offline mill website for recording waterwheel readings, millstone gap settings, and flour batch yields.

## Files

- `index.html` - mill overview with recorded wheels, batches milled, flour yield, and an inline SVG waterwheel
- `wheel.html` - wheel cards, type filter chips, reading form, and tip speed display
- `stones.html` - stone cards, gap form, gap list with delete, and Fine/Coarse/Standard labels
- `batches.html` - batch form, batch table, grain yield chart, and CSV export
- `css/millrace.css` - mill-themed responsive styles and focus rings
- `js/mill-data.js` - reference data exposed as `window.MillData`
- `app.js` - application logic, storage, calculations, and UI rendering

## Run locally

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000` in a browser.

## Browser storage keys

- `millrace.wheel` - array of wheel readings
- `millrace.gaps` - array of stone gap settings
- `millrace.batches` - array of user-entered flour batches

## Notes

- No network requests, crypto, wallets, or external APIs are used.
- Volunteer entries persist in `localStorage` when available; the site remains usable when storage is blocked.
- Reference data is loaded from `js/mill-data.js` before `app.js`.
