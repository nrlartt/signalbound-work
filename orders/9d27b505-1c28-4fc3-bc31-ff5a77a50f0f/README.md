# Flake Atlas Snow-Crystal Shape Log

Flake Atlas is a small offline, single-page web tool for the winter science club. It helps you:

- Browse a fixed guide of six snow-crystal shapes (stellar dendrite, plate, column, needle, capped column, irregular) drawn as inline SVGs, with a family filter (all, branched, flat, long, irregular).
- Log crystal sightings with place, date, air temperature (C), shape, and crystal width (mm).
- Review sightings, filter the log by shape, delete rows, and see the total count and most common shape.
- Estimate real crystal width from a photo measurement using: real width = photo width / scale factor.

## How to open the page

1. Download or copy the project folder to your computer.
2. Open `index.html` in a modern web browser (double-click it, or use your browser's File > Open command).
3. No internet connection, server, account, or installation is required.

## Data storage

- Sightings are saved in your browser's local storage under the key: `flake.sightings`.
- The stored value is a JSON array of sighting records.
- Data stays in the same browser on the same device until you delete sightings or clear browser site data.
- If local storage is unavailable, the page still works for the current session using in-memory storage (entries will not persist after closing/reloading).

## Input rules

- **Place:** 2 to 40 characters (otherwise: "Enter a place.").
- **Air temperature:** -40 to 5 C (otherwise: "Enter -40 to 5 C.").
- **Crystal width:** 0.1 to 15 mm (otherwise: "Enter 0.1 to 15 mm.").
- **Scale factor:** 1 to 100 photo mm per real mm (otherwise: "Enter 1 to 100.").
- **Size estimate:** real width is shown to two decimals.

## Project files

- `index.html` — self-contained page with embedded CSS and JavaScript.
