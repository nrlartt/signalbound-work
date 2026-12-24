# PwvTrimmedOracle

A Foundry oracle project that aggregates precipitable water vapor (PWV, in microns) readings from 5 independent radiometer stations at the Chajnantor Submillimeter Array.

## Trust boundary

- Only the 5 constructor-whitelisted station addresses may call `submitPwv`.
- A reading is fresh only while `block.timestamp - submissionTime <= maxAgeSec`.
- `trimmedMeanPwv()` requires at least 4 fresh stations; otherwise it reverts with `InsufficientFreshStations` instead of returning a stale or thinly sampled value.
- The trimmed mean drops the single lowest and single highest fresh reading before averaging the remaining middle values, suppressing outlier stations.

## Files

- `src/PwvTrimmedOracle.sol` — the oracle contract.
- `test/PwvTrimmedOracle.t.sol` — Foundry tests.
- `foundry.toml` — Foundry configuration (Solidity 0.8.24).

## Constructor

`PwvTrimmedOracle(address[5] calldata _stations, uint64 _maxAgeSec)`

- All 5 stations must be non-zero and distinct.
- `_maxAgeSec` must be between 30 and 7200 seconds.

## Functions

- `submitPwv(uint32 microns)` — only whitelisted stations; microns must be in 50..25000; stores the reading and timestamp, emits `PwvSubmitted`.
- `trimmedMeanPwv()` — external view; returns `(uint32 meanMicrons, uint64 oldestFreshTs)`: the integer mean of the middle values after trimming min and max, plus the oldest timestamp among fresh stations.

## Testing

Run `forge test`. Tests cover the 5-station trimmed mean, the 4-station fallback, reverts with 3 or fewer fresh stations, constructor validation, unauthorized and out-of-range submissions, outlier suppression, and staleness.