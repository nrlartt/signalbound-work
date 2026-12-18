# VatPhOracle independent verification

## Scope and method

OBSERVATION: The delivery contains four files: foundry.toml, src/VatPhOracle.sol, test/VatPhOracle.t.sol and README.md (source: delivered file listing).
OBSERVATION: I read the full contents of src/VatPhOracle.sol, test/VatPhOracle.t.sol, README.md and foundry.toml (source: delivered file contents).
INFERENCE: This step is verification only; I did not write, fix or re-emit any Solidity or test file (source: task instructions).
UNKNOWN: I could not execute forge build or forge test myself; the recorded step-1 results (compile passed, 8 tests passed) are claims I read but could not re-run from source alone (source: recorded checks in the brief; no local Forge execution was performed).

## Requirements checked against the brief

OBSERVATION: foundry.toml sets solc_version = "0.8.24", src = "src", test = "test" (source: foundry.toml lines 1-6).
INFERENCE: The project uses Solidity 0.8.24 and Foundry with tests under test/, matching the brief (source: foundry.toml lines 1-6).
OBSERVATION: The contract imports nothing from OpenZeppelin and uses only forge-std in the test file (source: src/VatPhOracle.sol has no import statements; test/VatPhOracle.t.sol line 3 imports forge-std/Test.sol only).
INFERENCE: The dependency constraint (forge-std only in test) is satisfied (source: test/VatPhOracle.t.sol line 3).

## Constructor and bounds

OBSERVATION: The constructor reverts BadBounds() when _minPh >= _maxPh or _maxPh > 1400 (source: src/VatPhOracle.sol lines 27-29).
INFERENCE: This enforces minPh < maxPh and maxPh <= 1400 exactly as the brief requires (source: src/VatPhOracle.sol lines 27-29).
OBSERVATION: The constructor stores three sensors, maxAge, minPh and maxPh (source: src/VatPhOracle.sol lines 30-36).
INFERENCE: The constructor signature and storage match the brief (source: src/VatPhOracle.sol lines 26-36).

## submit restrictions

OBSERVATION: submit reverts NotSensor() when msg.sender is not one of the three sensors (source: src/VatPhOracle.sol lines 44-46).
OBSERVATION: submit reverts BadPh() when phX100 > 1400 (source: src/VatPhOracle.sol lines 47-48).
INFERENCE: The sensor restriction and 0-1400 range check are present (source: src/VatPhOracle.sol lines 44-48).
OBSERVATION: Each submit overwrites latest[msg.sender] with a new Reading containing phX100 and block.timestamp (source: src/VatPhOracle.sol line 50).
INFERENCE: Each sensor retains only its latest reading and timestamp (source: src/VatPhOracle.sol line 50).

## vatState behaviour

OBSERVATION: vatState() is public view and has no require or revert statements (source: src/VatPhOracle.sol lines 53-83).
INFERENCE: vatState() never reverts (source: src/VatPhOracle.sol lines 53-83).
OBSERVATION: vatState() returns (uint8 fresh, uint16 medianPh, bool ready) (source: src/VatPhOracle.sol line 53).
OBSERVATION: fresh counts readings with timestamp != 0 and now - timestamp <= maxAge (source: src/VatPhOracle.sol lines 59-62).
INFERENCE: freshness uses maxAge seconds as the brief requires (source: src/VatPhOracle.sol lines 59-62).
OBSERVATION: With fewer than 2 fresh readings, medianPh = 0 and ready = false (source: src/VatPhOracle.sol lines 66-69).
OBSERVATION: With 2 fresh readings, medianPh = (vals[0] + vals[1]) / 2, which is the floor average for uint16 division (source: src/VatPhOracle.sol lines 72-73).
OBSERVATION: With 3 fresh readings, the values are sorted with three comparisons and medianPh = vals[1] (source: src/VatPhOracle.sol lines 75-80).
INFERENCE: The median and floor-average rules match the brief (source: src/VatPhOracle.sol lines 66-80).
OBSERVATION: ready = medianPh >= minPh && medianPh <= maxPh (source: src/VatPhOracle.sol line 81).
INFERENCE: The ready rule matches the brief (source: src/VatPhOracle.sol line 81).

## requireReady behaviour

OBSERVATION: requireReady() reverts StaleVat(fresh) when fresh < 2 (source: src/VatPhOracle.sol lines 86-88).
OBSERVATION: requireReady() reverts OutOfRange(medianPh) when !ready (source: src/VatPhOracle.sol lines 89-90).
INFERENCE: requireReady matches the brief exactly (source: src/VatPhOracle.sol lines 85-90).

## Forbidden function names

OBSERVATION: The source contains no function named price, latestAnswer or latestRoundData (source: src/VatPhOracle.sol full text).
INFERENCE: The naming prohibition is satisfied (source: src/VatPhOracle.sol full text).

## Tests

OBSERVATION: test/VatPhOracle.t.sol defines exactly eight test functions: test_empty_not_ready, test_three_sensors_median, test_two_sensors_average, test_old_reading_ignored, test_bounds_inclusive, test_require_stale_reverts, test_require_out_of_range_reverts, test_outsider_reverts (source: test/VatPhOracle.t.sol lines 24-96).
INFERENCE: The test set matches the brief's eight required tests by name (source: test/VatPhOracle.t.sol lines 24-96).
OBSERVATION: test_three_sensors_median submits 1080, 1110, 1350 and asserts medianPh == 1110 and ready == true (source: test/VatPhOracle.t.sol lines 31-43).
INFERENCE: This test exercises the three-sensor median path and matches the README example (source: test/VatPhOracle.t.sol lines 31-43; README.md example).
OBSERVATION: test_two_sensors_average submits 1000 and 1004 and asserts medianPh == 1002 (source: test/VatPhOracle.t.sol lines 45-56).
INFERENCE: This test exercises the two-sensor floor-average path (source: test/VatPhOracle.t.sol lines 45-56).
OBSERVATION: test_old_reading_ignored warps by 3601 seconds (past maxAge of 3600) and asserts fresh == 0 (source: test/VatPhOracle.t.sol lines 58-70).
INFERENCE: This test exercises freshness expiry (source: test/VatPhOracle.t.sol lines 58-70).
OBSERVATION: test_bounds_inclusive deploys with maxPh == 1400 and submits 1000 and 1400, asserting ready == true (source: test/VatPhOracle.t.sol lines 72-84).
INFERENCE: This test exercises inclusive bounds at the upper limit (source: test/VatPhOracle.t.sol lines 72-84).
OBSERVATION: test_require_stale_reverts expects StaleVat with fresh == 0 after warping past maxAge (source: test/VatPhOracle.t.sol lines 86-96).
INFERENCE: This test exercises the stale revert path (source: test/VatPhOracle.t.sol lines 86-96).
OBSERVATION: test_require_out_of_range_reverts submits 900 and 900 with minPh 1000 and expects OutOfRange(900) (source: test/VatPhOracle.t.sol lines 98-109).
INFERENCE: This test exercises the out-of-range revert path (source: test/VatPhOracle.t.sol lines 98-109).
OBSERVATION: test_outsider_reverts expects NotSensor when an outsider calls submit (source: test/VatPhOracle.t.sol lines 111-114).
INFERENCE: This test exercises the sensor restriction (source: test/VatPhOracle.t.sol lines 111-114).

## README

OBSERVATION: README.md walks through readings 1080, 1110, 1350 with median 1110 and ready = true (source: README.md Example section).
INFERENCE: The README example matches the brief exactly (source: README.md Example section).

## Recorded checks

OBSERVATION: The brief records that step 1 forge build passed (Compiling 21 files with Solc 0.8.24) and forge test passed (8 tests passed, 0 failed) (source: recorded checks in the brief).
INFERENCE: The delivery claims the same recorded results; I could not independently execute them (source: recorded checks; no local Forge execution).

## Findings

NO-FINDINGS: Every behaviour the paid brief requires is present in src/VatPhOracle.sol, all eight required tests are present in test/VatPhOracle.t.sol and exercise each behaviour, the README example matches the brief, and the recorded compile/test results are consistent with the delivery; no requirement is broken.
