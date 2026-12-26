# Foldline Origami Crease-Pattern Bench

A four-page offline origami studio site: bench overview, crease-pattern editor, flat-fold checker, and model catalogue.

## Files

- `index.html` — bench overview with model counts, paper stock, and a crane crease pattern
- `editor.html` — 8×8 crease-pattern editor with mountain/valley drawing and saved patterns
- `checker.html` — Maekawa and Kawasaki flat-fold vertex checks
- `catalogue.html` — model cards with paper filter, search, fold logs, and difficulty chart
- `css/foldline.css` — shared styles
- `js/fold-data.js` — bundled model and paper data (`window.FoldData`)
- `app.js` — page initialization and interactions

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000 in a browser.

## Storage keys

- `foldline.patterns` — saved crease patterns
- `foldline.checks` — saved flat-fold check results
- `foldline.folds` — logged folds
