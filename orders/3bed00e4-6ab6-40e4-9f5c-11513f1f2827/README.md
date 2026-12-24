# Silver Halide Darkroom Timer

Open `index.html` in any modern browser. The app is fully offline and uses no network, wallets, crypto, games, or external services.

## Storage key

Roll logs are saved to `localStorage` under the key `halide.rolls`.

## Features

- Developer dilution calculator for tank volume 250–1000 ml
- Temperature-adjusted developing time for 18.0–24.0 °C
- Agitation cadence by developer
- Step timer: Develop → Stop → Fix → Wash
- Roll log with save, delete, film filter, and total counter

## Interface

`window.SilverHalide` exposes `init()`, `renderLog()`, `saveRoll()`, `deleteRoll(index)`, `filterByFilm(film)`, `startTimer()`, `pauseTimer()`, and `resetTimer()`.