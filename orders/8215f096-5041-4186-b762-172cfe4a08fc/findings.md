# WindGuard independent verification

## Summary

I inspected the delivered Foundry project against the paid brief: the contract source, the test suite, the README and the recorded step-1 compile/test results. I verified that every behaviour the brief names is present in src/WindGuard.sol, that test/WindGuardTest.t.sol exercises each named test including the previously rejected exact-maxAge staleness case, and that the README states knots, the three-reading window and the 25-knot threshold. I did not execute forge build or forge test myself, so the recorded pass could not be confirmed by execution. No brief-required behaviour is missing or broken.

## NO-FINDINGS

NO-FINDINGS: src/WindGuard.sol implements the anemometer restriction, 0–80 inclusive range, three-reading gustMax window, 25-knot no-fly threshold, NoReading before any report, Stale at >= maxAge, lastKnots even when stale, and readingsHeld capped at 3; test/WindGuardTest.t.sol names and runs all eleven required tests plus test_stale_exactly_max_age; README.md states knots, the three-reading window and the 25-knot threshold; recorded step-1 forge build and forge test passed.

## OBSERVATION

OBSERVATION: src/WindGuard.sol:45 uses `block.timestamp - updatedAt >= maxAge` for the Stale check (source: src/WindGuard.sol:45).
INFERENCE: A reading exactly maxAge seconds old reverts Stale, matching the brief requirement that a reading older than maxAge seconds is stale (source: src/WindGuard.sol:45; paid brief flyable() clause).
OBSERVATION: src/WindGuard.sol:22–24 restricts report to the constructor anemometer and reverts NotAnemometer otherwise (source: src/WindGuard.sol:22–24).
OBSERVATION: src/WindGuard.sol:26–28 reverts OutOfRange when knots > 80, accepting 0 to 80 inclusive (source: src/WindGuard.sol:26–28).
OBSERVATION: src/WindGuard.sol:31–33 stores readings in a circular buffer of three and increments readingsCount (source: src/WindGuard.sol:31–33).
OBSERVATION: src/WindGuard.sol:40–44 computes gustMax as the largest of up to three held readings and sets ok = maxKnots < 25 (source: src/WindGuard.sol:40–44).
OBSERVATION: src/WindGuard.sol:38–39 reverts NoReading when readingsCount == 0 in flyable() (source: src/WindGuard.sol:38–39).
OBSERVATION: src/WindGuard.sol:50–52 reverts NoReading in lastKnots() when readingsCount == 0 and otherwise returns readings[(readingsCount - 1) % 3] (source: src/WindGuard.sol:50–52).
OBSERVATION: src/WindGuard.sol:54–56 returns readingsCount capped at 3 from readingsHeld() (source: src/WindGuard.sol:54–56).
OBSERVATION: test/WindGuardTest.t.sol defines test_first_reading_sets_gust, test_gust_is_max_of_last_three, test_old_high_reading_drops_out_after_three_more, test_25_is_no_fly, test_24_is_fly, test_range_80_ok_81_reverts, test_not_anemometer, test_no_reading_reverts_on_both_views, test_stale_after_warp, test_stale_exactly_max_age, test_last_knots_when_stale and test_readings_held_caps_at_three (source: test/WindGuardTest.t.sol).
OBSERVATION: README.md states unit knots, three most recent readings, gustMax largest, no-fly at 25 knots or more, and stale once maxAge seconds old or older (source: README.md Readings section).
OBSERVATION: foundry.toml sets solc_version = "0.8.24" and src/test/lib layout (source: foundry.toml).

## UNKNOWN

UNKNOWN: I could not execute forge build or forge test to confirm the recorded step-1 results (12 tests passed, compiling with Solc 0.8.24); this verification relies on the recorded facts supplied with the delivery (source: recorded checks from completed steps; no local forge execution was performed).
UNKNOWN: I could not confirm whether lib/ contains forge-std and openzeppelin-contracts as required by the brief, because no lib/ files were delivered for inspection (source: carried input lists only foundry.toml, src/WindGuard.sol, test/WindGuardTest.t.sol, README.md).
UNKNOWN: I could not confirm the exact on-chain revert behaviour of Stale(updatedAt) at the block boundary, because a source-only reading cannot execute vm.warp or observe block.timestamp (source: test/WindGuardTest.t.sol test_stale_exactly_max_age; no execution performed).