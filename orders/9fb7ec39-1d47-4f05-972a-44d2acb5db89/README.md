# HumidityGuard

A relative-humidity feed for the puppet store. Humidity is reported in **tenths of a percent**: `0` means `0.0%` and `1000` means `100.0%`. Sudden jumps are not trusted at once; they must be confirmed by a second nearby reading within a confirmation window.

## Confirmation rule

- The first submission is accepted as-is.
- A later submission within `maxStep` of the accepted value is accepted immediately.
- A bigger jump is stored as **pending** and is not believed yet.
- A following submission within `confirmWindow` seconds that lies within `maxStep` of the pending value **confirms** the jump: it becomes the accepted value and pending is cleared.
- A submission that matches neither the accepted nor the pending value replaces the pending value and restarts the window.
- An expired pending value is dropped.

**Worked example:** `maxStep = 50` (5.0%), `confirmWindow = 3600` s. Accepted value is `400` (40.0%). A submission of `900` (90.0%) is a 50.0% jump, so it goes pending. Within the window, `880` (88.0%) arrives — within 50 of 900 — so it confirms and becomes the new accepted value. If instead `500` arrived, it would replace the pending value and restart the window, while 400 remains accepted.

## Staleness

`reading()` reverts `NoReading` before any acceptance and `Stale(acceptedAt)` once the accepted value is older than `maxAge`.

## Safety band

`storeSafe()` returns `true` for readings from 400 to 600 inclusive (40.0% to 60.0%).

## Trust boundary

Only the constructor-declared `sensor` may call `submit`; anyone else reverts `NotSensor`. Values outside `0`–`1000` revert `OutOfRange`. Readers must treat a stale accepted value as unusable rather than acting on old data.