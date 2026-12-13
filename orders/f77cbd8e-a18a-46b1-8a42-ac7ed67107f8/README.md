# TipBucket

TipBucket is a Solidity 0.8.24 rainfall oracle for a tipping-bucket rain gauge. It converts a wrapping 16-bit hardware counter into cumulative and daily rainfall totals.

## Configuration

Construct `TipBucket(address logger, uint32 staleAfter)` with the trusted logger address and the maximum acceptable observation age in seconds. Both settings are immutable.

Only the configured logger can call `push(uint16 counter)`. Any other caller receives `NotLogger()`. There is no administrator, writer replacement mechanism, or privileged adjustment of recorded rainfall.

Use a nonzero logger address for an operational gauge. A zero address leaves the feed permanently silent. A freshness window of zero accepts observations only at their reporting timestamp.

## Counter accounting

The first accepted push establishes a baseline and records its timestamp. It contributes no rainfall, since the contract cannot determine how many earlier tips belong to the measurement period.

For every subsequent push, the contract calculates the unsigned counter difference modulo 65,536.

### Wraparound example

Suppose the baseline is **65530** and the next reading is **4**.

- Six tips advance the counter from 65530 through 65535 to 0.
- Four more tips advance it from 0 to 4.
- The modular difference is `(65536 - 65530) + 4 = 10` tips.
- Each tip represents 0.2 mm, exactly 2 tenths of a millimetre.
- Ten tips therefore add **20 tenths of a millimetre**, equivalent to **2.0 mm**, to both the running total and the current day's bucket.

Only the 16-bit counter subtraction uses unchecked arithmetic. The rainfall calculation widens the tip count to `uint256` before multiplication, and accumulation uses checked arithmetic.

A difference of exactly 2,000 tips is accepted. A larger difference reverts with `Implausible(previous, counter)` and preserves the prior counter, timestamp, cumulative total, and daily buckets.

An unchanged counter contributes zero rainfall and refreshes the observation timestamp. This allows the logger to report dry conditions.

## Units and UTC days

All rainfall getters return integer tenths of a millimetre. Conversion from tips is exact and requires no rounding. To display millimetres, use the quotient and remainder of division by 10 as the whole and fractional digits. Consumers should retain tenths throughout calculations to avoid discarding fractional rainfall.

The UTC day identifier is `uint32(block.timestamp / 86400)`. Integer division rounds down to the beginning of the UTC day. The entire accepted difference belongs to the day on which the push is received. The contract does not estimate when individual tips occurred between reports.

## Reader interface

| Function | Result |
| --- | --- |
| `totalTenthsMm()` | Cumulative rainfall since the baseline, as `uint256` |
| `dayTenthsMm(uint32 day)` | Rainfall credited to the specified UTC day, as `uint256` |
| `lastPush()` | Last accepted `uint16` counter and `uint64` timestamp |
| `status()` | `bool live` and `uint64 age` in seconds |
| `requireLive()` | Succeeds only while the gauge is live |

Before the first push, totals are zero, `lastPush()` returns `(0, 0)`, and `status()` returns `(false, 0)`. `requireLive()` reverts with `GaugeSilent(0)`. The initialization flag distinguishes an unset gauge from a legitimate zero counter, including a baseline recorded at timestamp zero.

After initialization, the gauge is live when `block.timestamp - lastPushTimestamp <= staleAfter`. At exactly the configured age it remains live. One second later, `requireLive()` reverts with `GaugeSilent(age)` carrying the actual elapsed seconds.

Historical totals remain available during silence. A consumer making a decision that requires current observations must call `requireLive()` in the same transaction before reading rainfall. A zero total alone cannot establish that conditions are dry.

## Trust boundary and outages

The logger is trusted to report authentic readings frequently enough to resolve counter movement. The contract checks authorization and the maximum modular difference. It cannot independently verify physical rainfall, identify multiple complete counter wraps, or distinguish every hardware reset from a valid wrap.

If reporting stops, the stored totals remain unchanged and the gauge becomes stale. Rejected pushes do not refresh liveness. A subsequent valid push restores liveness and credits its difference against the last accepted counter. If the difference exceeds the limit, the report remains rejected. There is no automatic rebaseline or administrative bypass.

The logger should report often enough that no interval exceeds 2,000 tips, including during heavy rainfall. Accurate daily attribution also depends on reporting near UTC midnight.

## Events

- `BaselineSet(uint16 counter, uint64 at)` records the first accepted observation.
- `ObservationRecorded(uint32 indexed day, uint16 counter, uint16 tips, uint64 at)` records each subsequent accepted observation, including dry-weather heartbeats.

## Foundry

The production contract has no external dependencies. The Foundry test suite uses the vendored `forge-std` library and a mock logger.

Run `forge build` and `forge test` from the assembled project root. Compilation and test execution are handled by the worker after the separate test-writing stage.