# Fourwinds Mahjong Tile Library

A static, offline mahjong collection website. No wallet, account, or network connection is required.

## Files

- `index.html` - introduction, complete-set count, tiles-on-loan count, and an inline SVG bamboo tile.
- `sets.html` - six sets with material, year, and status; filter by material and status; change and save a status.
- `tiles.html` - record tile counts by suit for a chosen set, compare them with a full 144-tile set, list shortages, and show an inline SVG bar chart.
- `games.html` - record game nights, show wins per player, manage loans with due dates and overdue badges, and export games as CSV.
- `css/fourwinds.css` - shared styles, responsive layout, and focus outlines.
- `js/library-data.js` - sample sets, tile counts, games, and loans.
- `app.js` - page behaviour, filtering, saving, rendering, and CSV export.

## How to open

Open `index.html` in a modern web browser. Use the navigation links to move between Home, Sets, Tiles, and Games.

Data is saved in this browser using `localStorage` under the key `fourwinds-library`. If `localStorage` is unavailable, the site uses an in-memory fallback for the current session.
