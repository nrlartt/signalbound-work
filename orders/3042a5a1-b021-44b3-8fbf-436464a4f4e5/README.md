# Pufflet Burrow Watch Counts

Offline single-page puffin burrow watch counter. No wallet or network connection is required.

## Files

- `index.html` - page structure and controls
- `css/pufflet.css` - styles and responsive layout
- `app.js` - counter, session timing, weather, SVG display, saved watches, CSV export
- `README.md` - this documentation

## Saved watches

Finished watches are stored as an array under the localStorage key `pufflet.watches`. Each saved session includes the observation point, weather, duration in seconds, and counts for landed with fish, landed without fish, took off, and entered burrow.

The app reads this key with `localStorage.getItem('pufflet.watches')` on load and writes it with `localStorage.setItem('pufflet.watches', ...)` whenever a watch is saved or deleted. If localStorage throws an error, the app falls back to an in-memory array for the current page session.

The saved watches table can be filtered by weather, shows totals for the filtered sessions, supports deleting individual rows, and can be downloaded as CSV.
