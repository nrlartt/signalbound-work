# findings.md

## Summary

Independent verification of the delivered TwinFog Foundry project against the paid brief: constructor, report access control and range validation, visibility freshness/spread/horn logic, rawOf, all twelve named tests, and the README statements are present in the delivered source and match the brief. The recorded forge build (21 files, Solc 0.8.24) and forge test run (12 passed, 0 failed) match the delivery claims. This step did not execute forge build or forge test itself; it relied on the recorded results and a source-only reading, so runtime behaviour such as exact revert argument encoding could not be confirmed from reading alone.

## OBSERVATION lines

OBSERVATION: src/TwinFog.sol declares constructor(address _north, address _south, uint32 _maxAge, uint32 _maxSpread) and stores north, south, maxAge, maxSpread as public immutable state variables (source: src/TwinFog.sol lines 14-21).
OBSERVATION: report(uint32 _metres) reverts NotSensor(msg.sender) when msg.sender is neither north nor south (source: src/TwinFog.sol lines 32-34).
OBSERVATION: report reverts OutOfRange(_metres) when _metres > 20000 (source: src/TwinFog.sol lines 36-38).
OBSERVATION: report stores metres[msg.sender] and at[msg.sender] = block.timestamp (source: src/TwinFog.sol lines 40-41).
OBSERVATION: visibility() reverts Missing(north) when at[north] == 0, then Missing(south) when at[south] == 0 (source: src/TwinFog.sol lines 50-53).
OBSERVATION: visibility() reverts Stale(north, at[north]) when block.timestamp - at[north] > maxAge, then Stale(south, at[south]) similarly (source: src/TwinFog.sol lines 55-58).
OBSERVATION: visibility() reverts Disagree(a, b) when the absolute difference between metres[north] and metres[south] exceeds maxSpread (source: src/TwinFog.sol lines 61-63).
OBSERVATION: visibility() returns metres_ as the lower of the two readings, hornSeconds as 30 below 1000 m, 60 from 1000 to 1999 m, and 0 from 2000 m, and oldestAt_ as the older timestamp (source: src/TwinFog.sol lines 65-74).
OBSERVATION: rawOf(address sensor) returns metres[sensor] and at[sensor] with no freshness check (source: src/TwinFog.sol lines 77-80).
OBSERVATION: test/TwinFog.t.sol contains all twelve named tests: test_missing_north_first, test_missing_south_after_north_reports, test_lower_reading_wins, test_horn_30_at_999, test_horn_60_at_1000, test_horn_off_at_2000, test_spread_equal_to_max_ok, test_spread_over_max_disagrees, test_stale_after_warp_names_sensor, test_not_sensor, test_out_of_range_20001, test_raw_ignores_staleness (source: test/TwinFog.t.sol lines 24-113).
OBSERVATION: README.md states the unit (metres), the lower-reading rule, the horn steps (30 below 1000 m, 60 from 1000 m to 1999 m, 0 from 2000 m), the spread check including equality acceptance, freshness behaviour including Missing north-first and Stale, rawOf no freshness check, and access control (source: README.md lines 1-44).
OBSERVATION: foundry.toml sets src = "src", test = "test", solc_version = "0.8.24" (source: foundry.toml lines 2-4).
OBSERVATION: The recorded step 1 results state forge build passed compiling 21 files with Solc 0.8.24 and forge test passed with 12 tests passed, 0 failed (source: paid brief recorded checks).

## INFERENCE lines

INFERENCE: The contract is named TwinFog, not latestAnswer, price, or latestRoundData, satisfying the naming prohibition (source: src/TwinFog.sol line 7).
INFERENCE: The tests exercise each behaviour the brief names: missing north first, missing south after north reports, lower reading wins, horn at 999/1000/2000, spread equal and over max, stale after warp naming the sensor, not sensor, out of range 20001, and raw ignoring staleness (source: test/TwinFog.t.sol lines 24-113).
INFERENCE: The README covers every documented behaviour the brief requires to be stated (source: README.md lines 1-44).
INFERENCE: The recorded compile and test results are consistent with the delivered source compiling and all twelve named tests passing (source: foundry.toml, src/TwinFog.sol, test/TwinFog.t.sol, and the recorded step 1 results).

## UNKNOWN lines

UNKNOWN: The exact revert argument encoding at runtime (e.g., whether abi.encodeWithSelector matches the actual revert data for Missing, Stale, Disagree, NotSensor, OutOfRange) could not be established from a source-only reading; it requires executing forge test against a local Anvil node (source: test/TwinFog.t.sol expectRevert calls and src/TwinFog.sol error definitions; no execution output was available to this step).
UNKNOWN: Whether block.timestamp - at[sensor] > maxAge behaves as "older than maxAge seconds" under all warp scenarios, including boundary conditions at exactly maxAge, could not be established from reading alone; it requires executing the stale test and observing chain state (source: src/TwinFog.sol lines 55-58 and test/TwinFog.t.sol test_stale_after_warp_names_sensor).
UNKNOWN: The recorded step 1 forge build and forge test outputs were not re-executed by this verification step; their truth was accepted as verified facts from the brief, not independently confirmed (source: paid brief recorded checks).

## NO-FINDINGS

NO-FINDINGS: The delivered source contains every behaviour the brief requires (constructor, report access and range limits, per-sensor latest reading and timestamp, visibility lower-reading/horn/freshness/spread logic, rawOf without freshness check), the tests under test/ exercise each named behaviour, and the recorded compile and test run matches the delivery claims (12 tests passed, 0 failed, Solc 0.8.24).

## Severity note

No critical, high, or medium findings were identified. All brief requirements are present in the delivered source and tests, and the recorded checks are consistent with the delivery.