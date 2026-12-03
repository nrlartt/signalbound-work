# FrostGate

FrostGate is a Foundry oracle feed that publishes a frost flag with hysteresis from air-temperature readings.

## Unit

Temperatures are reported in tenths of a degree Celsius (`int16 tenthsC`). For example, `-10` means -1.0 °C and `20` means 2.0 °C.

## Rules

- Only the probe address set in the constructor may call `report`; any other caller reverts with `NotProbe`.
- Readings must be between -300 and 400 inclusive; anything outside reverts with `OutOfRange`.
- The flag starts `false`.
- A reading of -10 or lower sets the flag `true`.
- While the flag is `true`:
  - A reading of 20 or higher adds one to the warm streak.
  - A second consecutive warm reading (streak reaches 2) clears the flag and resets the streak to 0.
  - Any reading from -9 to 19 leaves the flag `true` and resets the streak to 0.
  - A reading of -10 or lower also resets the streak to 0.
- While the flag is `false`, the streak stays 0 whatever the reading.
- `frostNow()` returns `(bool frost, uint256 updatedAt)` and reverts `NeverReported` before the first report or `Stale(uint256 updatedAt)` when older than `maxAge` seconds.
- `lastReading()` returns the last raw `int16` regardless of staleness and reverts `NeverReported` before the first report.
- `warmStreak()` returns the current streak as `uint8` regardless of staleness.
