# WindGuard

WindGuard turns wind readings from an anemometer into a fly or no-fly signal for falconry displays.

## Readings

- Unit: knots
- The contract keeps the three most recent readings (fewer than three right after start)
- `gustMax` is the largest of the readings it holds
- Verdict: no-fly when `gustMax` is 25 knots or more, fly otherwise
- A reading is stale once it is `maxAge` seconds old or older; `flyable()` reverts `Stale(updatedAt)` then

## Interface

- `report(uint8 knots)` — restricted to the constructor-supplied anemometer; accepts 0 to 80 inclusive
- `flyable()` — returns `(bool ok, uint8 gustMax, uint256 updatedAt)`; reverts `NoReading` before any report, `Stale(uint256 updatedAt)` once the last report is older than `maxAge` seconds
- `lastKnots()` — returns the newest raw reading even when stale; reverts `NoReading` before any report
- `readingsHeld()` — returns how many readings are kept (0 to 3)

## Constructor

`WindGuard(address anemometer, uint32 maxAge)` — the anemometer address and the staleness window in seconds.
