# Snowlet Snow Globe Refill Bench

A small local browser app for calculating glass snow globe refills.

## Files

- `index.html` — page structure, controls, SVG globe preview, and saved-globe list.
- `css/snowlet.css` — icy blue, midnight, pine, and berry visual theme with responsive layout.
- `app.js` — calculator, glitter selection, globe preview sizing, saved-globe storage, search, and removal logic.
- `README.md` — this documentation.

## Saved data

Finished refills are stored in browser `localStorage` under the key `snowlet.globes` as a JSON array of objects:

```json
[{"scene":"Winter village","recipe":"Capacity: ..."}]
```

Each object has:

- `scene` — scene name, 2 to 36 characters.
- `recipe` — calculated refill recipe text.

The app continues to work if `localStorage` is unavailable; saved globes simply cannot persist.