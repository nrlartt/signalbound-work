# Kelpline Buoy & Spore-Line Farm Registry

A small offline page for a coastal kelp farm. It lists mooring buoys, records spore-line inspections, and estimates harvest weight from line length and growth. No network access, crypto, or wallets are used.

## Files

- `index.html` - the self-contained page (CSS and JavaScript are inlined).
- `css/kelpline.css` - stylesheet source.
- `app.js` - application logic (IIFE exposing `globalThis.Kelpline`).

## How to open

Open `index.html` directly in any modern browser. No server, build step, or dependencies are required. All data stays in the browser.

## Storage

Inspections are stored in browser `localStorage` under the key:

```
kelpline.inspections
```

Clearing site data or localStorage removes the saved inspections.
