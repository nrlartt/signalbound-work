# findings.md

## Summary

Independent verification of the delivered AbyssalPressureQuorum oracle project against the paid brief. I read foundry.toml, src/AbyssalPressureQuorum.sol, test/AbyssalPressureQuorum.t.sol and README.md, compared every behaviour the brief names with what the source contains, checked that the eight required tests exist and exercise each behaviour, and compared the recorded compile and test outputs with the delivery. No Solidity was written or modified.

## OBSERVATION lines

OBSERVATION: foundry.toml sets src = "src", test = "test", solc_version = "0.8.24" (source: foundry.toml lines 1-6)
OBSERVATION: src/AbyssalPressureQuorum.sol declares contract AbyssalPressureQuorum with errors BadBuoys, BadWindow, NotBuoy, PressureOutOfRange and event PressurePushed(address indexed buoy, uint32 decibars, uint64 at) (source: src/AbyssalPressureQuorum.sol lines 5-10)
OBSERVATION: constructor validates _maxAgeSec between 60 and 7200 inclusive, reverts BadWindow otherwise, then checks each buoy is nonzero and pairwise distinct, reverting BadBuoys on violation (source: src/AbyssalPressureQuorum.sol lines 22-40)
OBSERVATION: pushPressure is external, checks msg.sender against the five registered buoys reverting NotBuoy, requires decibars between 1000 and 115000 reverting PressureOutOfRange, stores decibars and uint64(block.timestamp), and emits PressurePushed (source: src/AbyssalPressureQuorum.sol lines 45-68)
OBSERVATION: consensusPressure iterates the five buoys, treats a reading as fresh when updatedAt > 0 and block.timestamp - updatedAt <= maxAgeSec, returns (false, 0, count) when count < 3, otherwise insertion-sorts freshReadings ascending and returns the middle element for odd count or the floor average of the two middle elements for count == 4 (source: src/AbyssalPressureQuorum.sol lines 73-107)
OBSERVATION: buoyReading(address) returns (decibars[_buoy], updatedAt[_buoy]) (source: src/AbyssalPressureQuorum.sol lines 70-72)
OBSERVATION: test/AbyssalPressureQuorum.t.sol imports only forge-std/Test.sol and the local contract, defines exactly eight tests named test_two_fresh_invalid, test_three_fresh_median, test_four_fresh_middle_average, test_five_fresh_median, test_stale_buoy_excluded, test_stranger_reverts, test_out_of_range_reverts, test_duplicate_buoy_reverts (source: test/AbyssalPressureQuorum.t.sol lines 1-112)
OBSERVATION: README.md describes the three-of-five quorum rule, the freshness definition, the median and floor-average behaviour, the constructor, the three functions, and the eight tests (source: README.md)
OBSERVATION: recorded step-1 checks state forge build passed compiling 25 files with Solc 0.8.24, forge test passed with 8 tests passed 0 failed, and verifier replay passed with the same fuzz seed 741929394 (source: recorded checks)

## INFERENCE lines

INFERENCE: The contract imports nothing, as required (source: src/AbyssalPressureQuorum.sol has no import statements)
INFERENCE: The tests import solely forge-std/Test.sol plus the local contract, as required (source: test/AbyssalPressureQuorum.t.sol import lines)
INFERENCE: Each required behaviour in the brief has a corresponding test: two-fresh invalid, three-fresh median, four-fresh middle average, five-fresh median, stale exclusion, stranger revert, out-of-range revert, duplicate buoy revert (source: test function names matched to brief requirements)
INFERENCE: The recorded compile and test run are consistent with the delivered source: one contract artifact, 8 tests passing (source: recorded checks vs delivered file count)

## UNKNOWN lines

UNKNOWN: I did not execute forge build or forge test myself; a source-only reading cannot confirm the compiled bytecode sha256, gas costs, or that the recorded outputs were produced from exactly this source (source: recorded checks only; no local forge execution performed)
UNKNOWN: I could not confirm the exact line numbers of the recorded artifact bytecode sha256 b067c33fd44b… against a locally rebuilt artifact, because I did not run the compiler (source: recorded check artifact f0ae9ebf5f6d)
UNKNOWN: Runtime freshness behaviour depending on block.timestamp and vm.warp could not be observed directly; it is only asserted in the recorded test run (source: test/AbyssalPressureQuorum.t.sol test_stale_buoy_excluded uses vm.warp, but I did not run it)

## NO-FINDINGS

NO-FINDINGS: Every behaviour the paid brief requires is present in src/AbyssalPressureQuorum.sol, the eight required tests exist in test/AbyssalPressureQuorum.t.sol and exercise each behaviour, README.md explains the three-of-five quorum, and the recorded compile and test run match the delivery; no brief-required behaviour is missing or broken.

## What this step did not do

This step did not compile or test the project itself; it verified the delivered source and README against the brief and relied on the recorded step-1 check outputs for the compile and test results.