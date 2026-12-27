# Wardkey Locksmith Key-Cutting & Cylinder Bench

Offline bench log for key blanks, cylinder pinning, and customer orders. No network calls, crypto, wallets, or games.

## Files

- `index.html` — self-contained single page with all four views (overview, blanks, cylinders, orders), inline CSS, and inline classic script.
- `blanks.html`, `cylinders.html`, `orders.html` — standalone pages for each bench section.
- `css/wardkey.css` — extracted stylesheet (brass/steel/keyway/bench/tag/paper palette).
- `js/lock-data.js` — bundled sample data (`window.LockData`).
- `app.js` — IIFE application logic and `window.Wardkey` API.
- `README.md` — this file.

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000 in a browser.

## Storage keys (localStorage)

- `wardkey.stock` — adjusted blank stock quantities.
- `wardkey.pins` — cylinder pin codes.
- `wardkey.orders` — customer orders.
