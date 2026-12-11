# SpinSpeed

SpinSpeed is a carousel rotation-speed oracle feed with a primary tachometer and a backup.

## Units

Speed is reported in centiRpm: hundredths of a turn per minute. A value of `100` means 1.00 turns per minute; `1200` means 12.00 turns per minute. Reports accept `0` to `1200` inclusive.

## Fallback order

`speed()` uses the primary reading when it is no older than `maxAge` seconds. If the primary is stale, it falls back to the backup when that reading is fresh. If neither is fresh, `speed()` reverts with `BothStale`, reporting the last timestamp of each source. A source that has never reported counts as time `0` and is always stale.

## Dispute flag

When both readings are fresh, `disputed` is `true` if the two readings differ by more than `tolerance` centiRpm. When only one source is fresh, `disputed` is always `false`.

## Safety

`safeToBoard()` returns `true` when the chosen speed is at most `50` centiRpm (0.50 turns per minute).

## Example

```solidity
SpinSpeed feed = new SpinSpeed(primaryTacho, backupTacho, 60 seconds, 5);
feed.report(100); // primary: 1.00 turns per minute
(uint16 centiRpm, bool fromBackup, bool disputed) = feed.speed();
// centiRpm == 100, fromBackup == false, disputed == false
bool ok = feed.safeToBoard(); // true, since 100 > 50 is false
```

`sourceOf(address)` returns a source's raw reading and timestamp with no freshness check. Only the constructor-assigned `primary` or `backup` may call `report`; anyone else reverts with `NotTacho`.
