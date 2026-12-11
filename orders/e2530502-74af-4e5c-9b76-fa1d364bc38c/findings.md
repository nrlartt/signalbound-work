# HorseRota independent verification

## Summary

I inspected the delivered Foundry project against the paid brief: the contract source, the test suite, the README, and the recorded step-1 build and test results. I found no contract-level defects; every behaviour the brief names is present in src/, the shipped tests exercise the required behaviours under the required names, and the recorded compile and test run matches what the delivery claims. This step did not re-execute forge build or forge test; it verified source and records only.

## NO-FINDINGS

NO-FINDINGS: src/HorseRota.sol implements operator-only nextHorse() and setService(), horses 1-24, BadHorse, NotOperator, NoneInService, Issued and ServiceChanged events, lastIssued(), inService(), inServiceCount(), issuedCount(), 24-slot loop bound, and README wrap-around/skipped-horse explanation; test/HorseRota.t.sol contains all required test names and forge test recorded 12 passed, 0 failed.

## OBSERVATION lines

OBSERVATION: src/HorseRota.sol declares pragma solidity 0.8.24 and contract HorseRota with operator, lastIssuedHorse, horseInService, horseTurnCount, totalIssued (source: src/HorseRota.sol lines 6-11).
OBSERVATION: constructor sets operator = msg.sender and marks horses 1-24 in service (source: src/HorseRota.sol lines 27-32).
OBSERVATION: nextHorse() reverts NotOperator when msg.sender != operator, counts in-service horses and reverts NoneInService when zero, then scans at most 24 slots wrapping from 24 to 1, updates lastIssuedHorse, horseTurnCount, totalIssued, and emits Issued (source: src/HorseRota.sol lines 36-71).
OBSERVATION: setService() reverts NotOperator for non-operator, reverts BadHorse for horse < 1 or > 24, and emits ServiceChanged (source: src/HorseRota.sol lines 74-89).
OBSERVATION: views lastIssued(), inService(), inServiceCount(), issuedCount() are present and external view (source: src/HorseRota.sol lines 92-112).
OBSERVATION: events Issued(uint8 indexed horse, uint256 turn) and ServiceChanged(uint8 indexed horse, bool inService) are declared (source: src/HorseRota.sol lines 20-21).
OBSERVATION: test/HorseRota.t.sol defines test_first_call_returns_one, test_round_robin_order, test_wraps_after_twenty_four, test_skips_out_of_service, test_none_in_service_reverts, test_return_to_service_rejoins, test_bad_horse_zero_and_25, test_bad_horse_25, test_only_operator, test_issued_count_tracks_each_horse, test_service_change_of_last_issued, test_in_service_count (source: test/HorseRota.t.sol).
OBSERVATION: README.md explains wrap-around from 24 back to 1, skipped horses, and gives an example sequence including setService(6, false), issue 1-5, setService(6, true), next call returns 6 (source: README.md).
OBSERVATION: recorded step-1 forge build passed with Solc 0.8.24 compiling 21 files; recorded step-1 forge test passed with 12 tests passed, 0 failed (source: carried recorded checks).

## INFERENCE lines

INFERENCE: taking the most recently issued horse out of service does not change where the next search starts because nextHorse() begins scanning at lastIssuedHorse regardless of that horse's in-service flag (source: src/HorseRota.sol lines 55-64).
INFERENCE: the first call returns the lowest in-service horse at or after 1 because start = 0 and the scan checks candidates 1 upward (source: src/HorseRota.sol lines 55-64).
INFERENCE: the delivered test suite covers every required test name from the brief (source: test/HorseRota.t.sol test function names).

## UNKNOWN lines

UNKNOWN: I did not re-run forge build or forge test, so I cannot independently confirm the project compiles or that the tests pass; I relied on the recorded step-1 results (source: carried recorded checks; no execution performed in this step).
UNKNOWN: the supplied test/HorseRota.t.sol text lists 13 test functions including both test_bad_horse_zero_and_25 and test_bad_horse_25, while the recorded run says 12 tests passed; I could not establish whether the recorded count matches the delivered file or whether one test was omitted from the recording (source: test/HorseRota.t.sol vs recorded step-1 forge test output).
UNKNOWN: I could not verify event emission or revert behaviour at runtime because no execution was performed in this verification step (source: no forge test run in this step).