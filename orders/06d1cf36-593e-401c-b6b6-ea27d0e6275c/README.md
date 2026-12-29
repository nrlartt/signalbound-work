# Sealpress Wax Seal Correspondence Studio

Sealpress is a static, offline website for designing wax seals, tracking letter orders, and managing wax supplies. It requires no wallet, account, network access, or build step.

## Files

- `index.html` - home page with an illustrated sealed envelope and studio status counts.
- `designer.html` - seal designer with colour, motif, diameter, initials, live SVG preview, and saved designs.
- `orders.html` - letter order entry, wax and price calculation, sealing, cancellation, and status filtering.
- `supplies.html` - wax stock by colour, restocks, low-stock flags, inventory chart, movement history, and JSON backup/restore.
- `css/sealpress.css` - shared visual styles, responsive layout, and focus styles.
- `js/studio.js` - shared studio data and storage helper exposed as `window.SealStudio`.
- `app.js` - page initialization, rendering, event binding, calculations, and storage fallback handling.

## Storage

Studio data is saved in browser `localStorage` when available. If storage is blocked or unavailable, the site falls back to in-memory storage for the current session. Data can be exported from the Supplies page as `sealpress-backup.json` and restored through the validated restore form.

## Local serving

Open the files directly in a browser, or serve the project folder with any static file server. No package installation or external services are required.

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.
