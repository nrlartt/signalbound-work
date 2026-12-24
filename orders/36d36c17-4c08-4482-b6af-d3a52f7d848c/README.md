# Coral Reef Dive-Table Planner

An offline, single-page dive planner for weekend scuba trips along a rocky coast. It checks recreational no-decompression limits, nitrox maximum operating depths and surface intervals before a dive, and keeps a local dive log of the dives you actually made.

## Opening the page

Open `index.html` in any modern browser. No build step, server, account or network connection is required. The page loads its own stylesheet and script from the same folder, so keep `index.html`, `css/divetable.css` and `app.js` together.

## What it does

- **Dive calculator** — enter planned depth (6–40 m), bottom time (5–120 min), gas mix (Air 21%, EAN32, EAN36) and surface interval (0–240 min). It reports the interpolated NDL, the margin remaining (Safe / Near NDL / Exceeds NDL — shorten dive), the MOD at 1.4 bar PO2, the 3 min at 5 m safety-stop reminder, and draws an inline SVG depth-time profile.
- **Dive log** — record site name (2–40 characters), depth, duration, gas mix, visibility and optional notes. Entries can be deleted, filtered by gas mix, and the total bottom time is summarised.
- **NDL reference** — the embedded table the calculator interpolates from.

## Storage key

Dive log entries are saved in the browser's `localStorage` under the key:

```
divetable.logs
```

Each entry stores `id`, `site`, `depth`, `duration`, `gasId`, `visibility`, `notes` and `createdAt`. If `localStorage` is unavailable or the stored value is corrupt, the page still renders and the log simply starts empty; saving reports that storage is unavailable instead of failing silently.

## Limits

This is a planning aid, not a dive computer. Always dive within your training and follow your own tables or computer. The page makes no network requests and stores nothing outside your browser.
