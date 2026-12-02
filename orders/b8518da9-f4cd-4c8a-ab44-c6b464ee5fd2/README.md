# DipLog

DipLog records which worker last dipped which mould, so the mill knows when each mould was used. Nothing of value moves.

## Stale rule

A mould is considered **stale** once more than 4 × its `minHoursBetween` interval has passed since its last dip. For a mould that has never been dipped, the clock starts at registration instead. The `stale(mould)` view returns `true` when `block.timestamp > lastDipped + 4 × interval`, and `false` otherwise.

## Functions

- `addMould(mark, minHoursBetween)` — steward-only; registers a mould with a unique mark and an interval of 1–180 hours.
- `dip(mould)` — anyone may dip; reverts if the mould is unknown, retired, or dipped too soon (reports the next allowed timestamp).
- `retire(mould)` — steward-only; retires a mould so it can no longer be dipped.
- Views: `lastDipped`, `dipCount`, `dippedBy`, `stale`.

## Tests

Run `forge test`. Nine named tests cover registration, duplicate marks, bad intervals, too-soon dips with the next-allowed timestamp, retirement, steward-only retirement, staleness after the quad interval, unknown moulds, and the first-dip-always-allowed rule.
