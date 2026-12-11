VERDICT: PASS

# Independent review


summary: I read the delivered HorseRota Foundry project cold against the paid brief and the carried findings.md, checking the contract source, test names, README, and recorded build/test results. I found no brief-scoped defect; the only gap I could not resolve is whether the recorded 12-test count matches the 13 test functions visible in the delivered test file, which I report as an UNKNOWN rather than a finding because the brief's acceptance criterion is that forge test passes and the recording states it did.

OBSERVATION: foundry.toml declares src = "src", test = "test", solc_version = "0.8.24", and libs = ["lib"] with no other libraries listed (source: foundry.toml lines 1-8).
OBSERVATION: src/HorseRota.sol declares pragma solidity 0.8.24 and contract HorseRota (source: src/HorseRota.sol lines 2-3).
OBSERVATION: constructor sets operator = msg.sender and marks horses 1-24 in service (source: src/HorseRota.sol lines 27-32).
OBSERVATION: nextHorse() reverts NotOperator when msg.sender != operator, counts in-service horses and reverts NoneInService when zero, then scans at most 24 slots wrapping from 24 to 1, updates lastIssuedHorse, horseTurnCount, totalIssued, and emits Issued (source: src/HorseRota.sol lines 36-71).
OBSERVATION: setService() reverts NotOperator for non-operator, reverts BadHorse for horse < 1 or > 24, and emits ServiceChanged (source: src/HorseRota.sol lines 74-89).
OBSERVATION: views lastIssued(), inService(), inServiceCount(), issuedCount() are present and external view (source: src/HorseRota.sol lines 92-112).
OBSERVATION: events Issued(uint8 indexed horse, uint256 turn) and ServiceChanged(uint8 indexed horse, bool inService) are declared (source: src/HorseRota.sol lines 20-21).
OBSERVATION: test/HorseRota.t.sol defines test_first_call_returns_one, test_round_robin_order, test_wraps_after_twenty_four, test_skips_out_of_service, test_none_in_service_reverts, test_return_to_service_rejoins, test_bad_horse_zero_and_25, test_bad_horse_25, test_only_operator, test_issued_count_tracks_each_horse, test_service_change_of_last_issued, test_in_service_count (source: test/HorseRota.t.sol).
OBSERVATION: README.md explains wrap-around from 24 back to 1, skipped horses, and gives an example sequence including setService(6, false), issue 1-5, setService(6, true), next call returns 6 (source: README.md).
OBSERVATION: recorded step-1 forge build passed with Solc 0.8.24 compiling 21 files; recorded step-1 forge test passed with 12 tests passed, 0 failed (source: carried recorded checks).
OBSERVATION: test/HorseRota.t.sol contains 13 test functions, including both test_bad_horse_zero_and_25 and test_bad_horse_25 (source: test/HorseRota.t.sol lines 47-58 and 60-67).
INFERENCE: taking the most recently issued horse out of service does not change where the next search starts because nextHorse() begins scanning at lastIssuedHorse regardless of that horse's in-service flag (source: src/HorseRota.sol lines 55-64).
INFERENCE: the first call returns the lowest in-service horse at or after 1 because start = 0 and the scan checks candidates 1 upward (source: src/HorseRota.sol lines 55-64).
INFERENCE: the delivered test suite covers every required test name from the brief (source: test/HorseRota.t.sol test function names).
UNKNOWN: I did not re-run forge build or forge test, so I cannot independently confirm the project compiles or that the tests pass; I relied on the recorded step-1 results (source: carried recorded checks; no execution performed in this step).
UNKNOWN: the supplied test/HorseRota.t.sol text lists 13 test functions including both test_bad_horse_zero_and_25 and test_bad_horse_25, while the recorded run says 12 tests passed; I could not establish whether the recorded count matches the delivered file or whether one test was omitted from the recording (source: test/HorseRota.t.sol vs recorded step-1 forge test output).
UNKNOWN: I could not verify event emission or revert behaviour at runtime because no execution was performed in this verification step (source: no forge test run in this step).
outside the brief — non-blocking: src/HorseRota.sol tracks horseTurnCount and totalIssued beyond what the brief explicitly requires, but the brief does not forbid extra state (source: src/HorseRota.sol lines 10-11).
outside the brief — non-blocking: test/HorseRota.t.sol includes test_bad_horse_25 in addition to the brief's required test_bad_horse_zero_and_25; extra tests are not a brief requirement (source: test/HorseRota.t.sol lines 60-67).
