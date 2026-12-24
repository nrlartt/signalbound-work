# AbyssalPressureQuorum

A five-buoy bottom-pressure consensus oracle for the Kuroshio Trench Buoy Network.

## Quorum rule

Five moored ocean-bottom sensors report hydrostatic pressure in decibars (1000–115000). The contract computes the median pressure once at least three sensors have fresh readings. A reading is fresh when its timestamp is nonzero and no older than `maxAgeSec`.

- Fewer than three fresh readings: consensus is invalid, returns `(false, 0, freshCount)`.
- Three or five fresh readings: returns the middle element of the sorted fresh readings.
- Four fresh readings: returns the floor average of the two middle elements.

## Functions

- `pushPressure(uint32 decibars)` — restricted to registered buoys; validates range and stores the reading with `block.timestamp`.
- `consensusPressure()` — view; returns `(bool valid, uint32 medianDbar, uint8 freshCount)`.
- `buoyReading(address)` — view; returns `(uint32 decibars, uint64 updatedAt)`.

## Constructor

Takes `address[5] buoys` (all nonzero and pairwise distinct) and `uint32 maxAgeSec` (60–7200 seconds).

## Tests

Eight tests in `test/AbyssalPressureQuorum.t.sol` cover two-fresh invalid, three-fresh median, four-fresh middle average, five-fresh median, stale buoy exclusion, stranger revert, out-of-range revert, and duplicate buoy revert.