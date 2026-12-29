# Knot & Salt Pretzel Bath Calculator

A standalone offline tool for scaling lye and baking-soda pretzel bath recipes. No wallet, network, or installation is required.

## Open the page

1. Open `index.html` in any modern browser.
2. All calculations, the bake timer, SVG preview, and saved batches run locally.

## Storage

Saved batch recipes are stored under the localStorage key `knotsalt.batches` as a JSON array of named batch recipes. If localStorage is unavailable, recipes are retained for the current session only.

## Controls

- Enter pretzel count (1–36) and dough weight per pretzel (40–200 g).
- Choose baking-soda (60 g/L) or food-grade lye (30 g/L) bath.
- Select toppings to update the pretzel preview salt dots.
- Start, pause, resume, or cancel the 8–20 minute bake timer.
- Save, load, or delete named batches.

## Safety

For lye baths, wear gloves and eye protection, add lye to water, and keep children and pets away. Baking soda is the safer default.
