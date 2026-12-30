# Everclip Topiary Garden Estate

An offline, eight-page portal for gardeners maintaining a topiary estate. No wallet, account, or internet connection is required.

## Pages

- `index.html` — Estate map SVG showing terrace sculpture counts, overdue pruning, and today's tours.
- `sculptures.html` — Searchable gallery with add, edit, and archive actions; filter by terrace and species.
- `terraces.html` — Terrace area and sculpture lists; move sculptures between terraces with capacity limits.
- `pruning.html` — Pruning schedule by species interval (box 6 weeks, privet 4 weeks, yew 12 weeks); record completed pruning with gardener and clippings; update next due date; future completion dates are rejected.
- `irrigation.html` — Record rainfall and watering litres per terrace by date; weekly totals SVG chart; flags terraces with no rain or watering for five days.
- `nursery.html` — Track cuttings by parent sculpture, propagation date, and rooting status; advance Cutting → Rooted → Planted; planting creates a new sculpture after asking for terrace and name.
- `tours.html` — Create guided tours with date, time, duration, guide, and selected sculptures; rejects overlapping tours for the same guide; visitors add named participants up to a limit with waitlist.
- `reports.html` — Summarize pruning, watering, and tour attendance by terrace and date range; export CSV; validated full JSON backup and restore with confirmation.

## Shared assets

- `css/everclip.css` — Shared stylesheet with the project palette and responsive breakpoints.
- `js/estate.js` — Defines `window.EverclipEstate` (init, load, save, getState, setState, uid, storageNotice, seedData). Loads before `app.js` on every page.
- `app.js` — Shared navigation toggle, storage notice rendering, and page initialization. Wrapped in an IIFE.

## Local serving

Serve the folder with any static file server, for example:

```
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html`. No build step is required.

## Storage

Estate data is stored in `localStorage` under the key `everclipEstate`. If storage is blocked or unavailable, the app falls back to in-memory state and displays a notice. Use Reports → Download JSON backup to export data and Restore backup to import a validated backup.

## Notes

- All scripts are classic scripts wrapped in IIFEs.
- No external resources, libraries, or network requests are used.
- Contrast is maintained at 4.5:1 or higher for text.
