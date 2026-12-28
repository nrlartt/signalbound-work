# Warpbeam Tapestry Loom & Yarn Desk

A four-page offline studio website for a tapestry studio. It provides a studio overview, yarn lot management, loom setup assignment, and finished piece records. Reference data is bundled locally in JavaScript, and weaver entries persist in browser storage. There are no crypto features, wallets, games, timers, or outside network requests.

## Files

- `index.html` — Studio overview with counts for ready yarn lots, looms in use, pieces on the loom, and an inline SVG loom diagram.
- `yarns.html` — Yarn lot cards with fibre and status, fibre filter chips, name search, and a status update form.
- `looms.html` — Loom setup cards with width and status, plus a form to assign a piece to a loom.
- `pieces.html` — Record-piece form, pieces grouped by status, inline SVG chart of pieces per loom, piece table with delete actions, and CSV export.
- `css/warpbeam.css` — Shared Warpbeam palette, layout, responsive styles, and visible keyboard focus styles.
- `js/tapestry-data.js` — Bundled reference data; declares only `window.TapestryData = { yarns, looms, pieces }`.
- `app.js` — Single IIFE application script that branches on `document.body.dataset.page`, binds controls with `addEventListener`, delegates on rebuilt lists, and reads/writes browser storage.
- `README.md` — Project documentation.

## Run locally

From the project folder, start a static server:

```bash
python3 -m http.server
```

Then open `http://localhost:8000/index.html` in a browser.

## Storage keys

The app reads and writes these exact browser `localStorage` keys:

- `warpbeam.yarns` — saved yarn lot status updates.
- `warpbeam.looms` — saved loom assignment/status updates.
- `warpbeam.pieces` — saved recorded pieces, including additions and deletions.

Stored values are rendered after reload. If `localStorage` is unavailable or blocked, the app keeps the current page session working with in-memory state.

## Behavior notes

- **Yarn lots:** Filter by fibre (All, Wool, Linen, Silk), search by name, and update a yarn lot status. Status updates are saved to `warpbeam.yarns`. Reserved lots cannot be assigned to a new piece.
- **Loom setups:** Assign a selected piece to a selected loom. Assignment is saved to `warpbeam.looms`. If the selected loom is already in use, the app refuses the action with: `Loom is in use.`
- **Pieces:** Record a piece with title, loom, width in cm, and date. Validation rules:
  - Title must be 2 to 40 characters; otherwise show `Enter a title.`
  - Width must be 10 to 200 cm; otherwise show `Enter 10 to 200 cm.`
  - Width above the selected loom width is refused with: `Piece is wider than the loom.`
- Recorded pieces are saved to `warpbeam.pieces` and can be deleted. The page shows pieces by status, an inline SVG chart of pieces per loom, and an `Export CSV` button that downloads `warpbeam-pieces.csv` using a Blob.

## Interfaces and constraints

- `js/tapestry-data.js` exposes `window.TapestryData = { yarns, looms, pieces }`.
- `app.js` is a classic-script IIFE (no imports/exports) that branches on `document.body.dataset.page`.
- Scripts are loaded with ordinary `<script src="...">` tags (`js/tapestry-data.js` before `app.js`).
- No inline scripts, no inline event handlers, no `setInterval`, and no external requests.
- No test files are included.

## Limits

This is a static HTML/CSS/JavaScript website bundle. It does not deploy contracts, mint tokens, or perform on-chain actions. Browser storage and Blob CSV download depend on normal browser support; unavailable storage is handled with an in-memory fallback for the current session.
