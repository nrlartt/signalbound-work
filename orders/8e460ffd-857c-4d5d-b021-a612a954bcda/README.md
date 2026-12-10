# IceGuard

IceGuard is an ice-surface temperature oracle. The plant room reads it to decide whether the ice needs extra cooling.

## Why two thresholds

A single threshold makes the alarm flicker: when the surface temperature hovers right at the cut-off, tiny measurement noise pushes the reading back and forth across the line, so the alarm toggles on every new report. IceGuard uses hysteresis instead: a warm threshold turns the cooling on, and a lower cool threshold turns it off. Readings between the two thresholds leave the alarm exactly as it is.

## Reading sequence

Deployed with `warmAt = -30` (-3.0 C) and `coolAt = -50` (-5.0 C):

| Reading (tenths C) | Alarm after | Reason |
|--------------------|-------------|--------|
| -60 | OFF | At or below coolAt (-50): off |
| -40 | OFF | Between thresholds: unchanged |
| -30 | ON | At or above warmAt (-30): on |
| -40 | ON | Between thresholds: unchanged |
| -50 | OFF | At or below coolAt (-50): off |

The alarm starts OFF and only changes when a reading crosses one of the two thresholds. `flips()` counts each state change.

## Staleness

`status()` reverts `NoReading` before the first report and `Stale(updatedAt)` when the last report is older than `maxAge` seconds, so the plant room never acts on an abandoned feed.
