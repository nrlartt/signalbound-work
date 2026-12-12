# WaterLog

WaterLog stores the latest water check for each of 40 tanks, numbered 1 through 40. The deployer is the curator. The curator grants and revokes recording access with `addAquarist` and `removeAquarist`, and can grant recording access to their own address. Each check saves the measured values, block timestamp, and health result.

## Health ranges

A reading is healthy when all three conditions hold.

| Field | Healthy values |
| --- | --- |
| `centiPh` | 780 through 850 inclusive |
| `centiAmmonia` | 0 through 25 inclusive |
| `deciTemp` | 220 through 280 inclusive |

## Three-strike quarantine

The third consecutive unhealthy reading puts a tank in quarantine. Each tank tracks its full unhealthy streak since the most recent healthy reading, stored as a `uint16` so counts above 255 are never lost. A healthy reading resets the streak to zero. Quarantine stays in place until the curator calls `release(tank)` while the latest reading is healthy. A release attempt before a healthy reading reverts with `StillUnhealthy`.

The `Recorded` event carries a `uint8` streak field. Counts up to 255 are emitted exactly; counts above 255 are encoded as `255` (saturation). Use `streakOf(tank)` for the exact count.

For example, an aquarist records the following checks for tank 7.

| pH | Ammonia | Temperature | Result |
| --- | --- | --- | --- |
| 779 | 25 | 220 | Unhealthy, streak 1 |
| 800 | 26 | 220 | Unhealthy, streak 2 |
| 800 | 25 | 281 | Unhealthy, streak 3, quarantine begins |
| 780 | 25 | 280 | Healthy, streak 0, quarantine continues |

The curator can now call `release(7)`. `quarantinedTanks()` returns the remaining quarantined tank numbers in ascending order.

## Build and test

In the assembled Foundry project, run `forge build` and `forge test` from the project root. WaterLog uses Solidity 0.8.24 and has no imports. The test suite uses the vendored `forge-std`.