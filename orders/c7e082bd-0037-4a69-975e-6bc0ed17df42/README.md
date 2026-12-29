# Meridian Boomerang Carving School

An offline manual and planner for beginners learning to design, carve, and throw a returning boomerang. The site has no wallet, server, or internet dependency.

## Pages

- `index.html` - safety guidance, a large boomerang illustration, and a safety checkbox quiz with per-answer feedback.
- `design.html` - boomerang parameter form with a live SVG preview, mass estimate, and saving/loading up to eight named designs.
- `carve.html` - seven carving stages, per-design progress tracking, final balancing lock, and progress percentage.
- `throws.html` - throw recording, SVG outcome plot, return rates by design, and JSON export.

## Data and storage

Teaching data is defined in `js/school-data.js` as `window.MeridianData`. It includes materials, carving stages, storage keys, and storage helpers.

Storage keys:

- `meridian.designs` - saved boomerang designs and carving progress.
- `meridian.throws` - recorded practice throws.

Storage access is wrapped so disabled or unavailable `localStorage` degrades gracefully. Pages still render and local interactions continue, but saved designs and throws are not persisted.

## Running

Open `index.html` in a browser. No build step, package installation, or network access is required.
