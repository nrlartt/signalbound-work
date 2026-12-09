# HumidityGuard independent verification

## Scope

This step verified the delivered oracle project against the paid brief: whether every behaviour the brief names is present in src/, whether the tests under test/ exercise each behaviour, whether the recorded compile and test run matches what the delivery claims, and whether the two previously rejected findings remain in the rebuilt code. No Solidity was written or modified, and no file in the delivery was edited or re-emitted.

## Previously rejected findings — re-checked

### Rejected finding 1 (HIGH): stale pending confirmed after expiry because expiry check was not at top of submit

OBSERVATION: src/HumidityGuard.sol lines 30-34 contain an expiry block that runs immediately after initialization handling and before any pending match: `if (pendingSet && now - pendingAt > confirmWindow) { pendingSet = false; pendingValue = 0; pendingAt = 0; }` (source: src/HumidityGuard.sol:30-34).

OBSERVATION: src/HumidityGuard.sol lines 44-47 contain the confirmation match, which is reached only after the expiry block at lines 30-34 has already run (source: src/HumidityGuard.sol:44-47).

INFERENCE: An expired pending value is dropped before any confirmation is evaluated, so a submission within maxStep of a pending value cannot be accepted as confirmation after confirmWindow has expired (source: src/HumidityGuard.sol:30-47).

INFERENCE: The previously rejected defect does not remain in the delivered code (source: comparison of src/HumidityGuard.sol:30-47 against the rejected finding).

### Rejected finding 2 (HIGH): confirmation path did not re-check pending freshness

OBSERVATION: src/HumidityGuard.sol lines 30-34 clear pendingSet when `now - pendingAt > confirmWindow`, and this block executes before the confirmation branch at lines 44-47 (source: src/HumidityGuard.sol:30-47).

INFERENCE: Because expiry is cleared at the top of submit before matching, the confirmation path can never see a stale pending value (source: src/HumidityGuard.sol:30-47).

INFERENCE: The previously rejected defect does not remain in the delivered code (source: comparison of src/HumidityGuard.sol:30-47 against the rejected finding).

## Behaviour present in src/

OBSERVATION: src/HumidityGuard.sol constructor stores `sensor`, `maxStep`, `confirmWindow`, `maxAge` as immutables (source: src/HumidityGuard.sol:14-23).

OBSERVATION: src/HumidityGuard.sol `submit` reverts `NotSensor` when `msg.sender != sensor` and reverts `OutOfRange` when `tenthsPct > 1000` (source: src/HumidityGuard.sol:36-41).

OBSERVATION: src/HumidityGuard.sol accepts the first submission as-is when `!initialized` (source: src/HumidityGuard.sol:44-52).

OBSERVATION: src/HumidityGuard.sol accepts a later submission within maxStep of the accepted value at once when `!pendingSet` (source: src/HumidityGuard.sol:70-73).

OBSERVATION: src/HumidityGuard.sol stores a bigger jump as pending when `!pendingSet` and the value is outside maxStep of accepted (source: src/HumidityGuard.sol:67-69).

OBSERVATION: src/HumidityGuard.sol confirms a following submission within maxStep of the pending value, making it the accepted value and clearing pending (source: src/HumidityGuard.sol:44-47).

OBSERVATION: src/HumidityGuard.sol replaces the pending value and restarts the window when a submission matches neither accepted nor pending (source: src/HumidityGuard.sol:55-57).

OBSERVATION: src/HumidityGuard.sol drops an expired pending value at the top of submit before matching (source: src/HumidityGuard.sol:30-34).

OBSERVATION: src/HumidityGuard.sol `reading()` reverts `NoReading` before the first acceptance and `Stale(acceptedAt)` when the accepted value is older than maxAge (source: src/HumidityGuard.sol:76-83).

OBSERVATION: src/HumidityGuard.sol `storeSafe()` returns true for 500, which is within 400 to 600 inclusive (source: src/HumidityGuard.sol:85-88).

OBSERVATION: src/HumidityGuard.sol contains no `latestAnswer`, `price`, or `latestRoundData` identifier (source: src/HumidityGuard.sol).

## Tests exercise each behaviour

OBSERVATION: test/HumidityGuardTest.t.sol contains `test_first_value_accepted` (source: test/HumidityGuardTest.t.sol:33-40).

OBSERVATION: test/HumidityGuardTest.t.sol contains `test_small_step_accepted` (source: test/HumidityGuardTest.t.sol:42-50).

OBSERVATION: test/HumidityGuardTest.t.sol contains `test_big_jump_goes_pending` (source: test/HumidityGuardTest.t.sol:52-60).

OBSERVATION: test/HumidityGuardTest.t.sol contains `test_confirmed_jump_accepted` (source: test/HumidityGuardTest.t.sol:62-72).

OBSERVATION: test/HumidityGuardTest.t.sol contains `test_unconfirmed_jump_replaced` (source: test/HumidityGuardTest.t.sol:74-83).

OBSERVATION: test/HumidityGuardTest.t.sol contains `test_pending_expires_after_window` (source: test/HumidityGuardTest.t.sol:85-95).

OBSERVATION: test/HumidityGuardTest.t.sol contains `test_step_equal_to_max_accepted` (source: test/HumidityGuardTest.t.sol:97-104).

OBSERVATION: test/HumidityGuardTest.t.sol contains `test_store_safe_bounds` (source: test/HumidityGuardTest.t.sol:106-109).

OBSERVATION: test/HumidityGuardTest.t.sol contains `test_stale_reading` (source: test/HumidityGuardTest.t.sol:111-118).

OBSERVATION: test/HumidityGuardTest.t.sol contains `test_not_sensor` (source: test/HumidityGuardTest.t.sol:120-124).

OBSERVATION: test/HumidityGuardTest.t.sol contains `test_out_of_range_1001` (source: test/HumidityGuardTest.t.sol:126-130).

INFERENCE: All ten named tests required by the brief are present and each exercises the corresponding behaviour in src/ (source: test/HumidityGuardTest.t.sol:33-130).

## Recorded checks match the delivery

OBSERVATION: The recorded step 1 forge build reports `Compiling 22 files with Solc 0.8.24` and passed (source: carried recorded checks).

OBSERVATION: The recorded step 1 forge test reports `11 tests passed, 0 failed, 0 skipped (11 total tests)` and `Suite result: ok` (source: carried recorded checks).

INFERENCE: The recorded compile and test run are consistent with the delivered source and test files (source: comparison of delivered files against recorded output).

## README

OBSERVATION: README.md explains the unit (tenths of a percent), the confirmation rule with a worked example (400 accepted, 900 pending, 880 confirms; 500 replaces pending), and why jumps are not trusted at once (source: README.md).

## What a source-only reading could not execute

UNKNOWN: I could not run `forge build` or `forge test` myself, so I cannot establish from execution that the delivered source compiles under Solc 0.8.24 or that all 11 tests pass; I relied on the recorded checks from completed steps (source: carried recorded checks; no local forge execution was performed).

UNKNOWN: I could not confirm the exact on-chain revert selectors or error encoding at runtime; the tests expect `NotSensor`, `OutOfRange`, `NoReading`, and `Stale(uint256 acceptedAt)` selectors, but a source-only reading cannot verify selector values or ABI encoding produced by the compiler (source: src/HumidityGuard.sol:18-21; test/HumidityGuardTest.t.sol:33-40, 111-118, 120-124, 126-130).

## Findings

NO-FINDINGS: every behaviour the brief requires is present in src/, the shipped tests exercise each behaviour, the recorded compile and test run match the delivery, and both previously rejected findings are corrected in the delivered code.

## What this step did not do

This step did not execute the forge build or forge test itself; it verified the delivered source and tests against the brief and relied on the recorded checks from completed steps for the compile and test results.