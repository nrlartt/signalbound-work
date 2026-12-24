# Independent verification — PwvTrimmedOracle

## Scope

OBSERVATION: The delivered bundle contains exactly foundry.toml, src/PwvTrimmedOracle.sol, test/PwvTrimmedOracle.t.sol and README.md, the four files the paid brief names (source: carried input file list, CARRIED_INPUT_COMPLETE header).
OBSERVATION: foundry.toml pins solc_version = "0.8.24" with src = "src", test = "test", libs = ["lib"] (source: foundry.toml, lines 1-7).
INFERENCE: The project is configured for Solidity 0.8.24 as the brief requires (source: foundry.toml, line 5).

## Constructor

OBSERVATION: The constructor takes address[5] memory _stations and uint64 _maxAgeSec and reverts InvalidMaxAge when _maxAgeSec < 30 or > 7200 (source: src/PwvTrimmedOracle.sol, lines 32-36).
OBSERVATION: The constructor loop reverts ZeroStation on address(0) and DuplicateStation when an earlier entry equals the current one (source: src/PwvTrimmedOracle.sol, lines 38-48).
INFERENCE: All non-zero and all distinct station checks plus the 30..7200 max-age bound are enforced as the brief states (source: src/PwvTrimmedOracle.sol, lines 32-48).

## submitPwv

OBSERVATION: submitPwv scans the 5 stored stations and reverts UnauthorizedStation when msg.sender is not among them (source: src/PwvTrimmedOracle.sol, lines 58-68).
OBSERVATION: submitPwv reverts InvalidPwv when microns < 50 or > 25000, then stores pwvReadings[msg.sender] and readingTimestamps[msg.sender] = uint64(block.timestamp) and emits PwvSubmitted(msg.sender, microns, uint64(block.timestamp)) (source: src/PwvTrimmedOracle.sol, lines 70-76).
OBSERVATION: The event is declared as PwvSubmitted(address indexed station, uint32 microns, uint64 ts) (source: src/PwvTrimmedOracle.sol, line 20).
INFERENCE: The whitelist, range, storage and event signature match the brief exactly (source: src/PwvTrimmedOracle.sol, lines 20, 58-76).

## trimmedMeanPwv

OBSERVATION: trimmedMeanPwv gathers stations whose readingTimestamps[station] != 0 and current - ts <= maxAgeSec, and reverts InsufficientFreshStations when count < 4 (source: src/PwvTrimmedOracle.sol, lines 84-98).
OBSERVATION: The fresh values are insertion-sorted ascending, then sum accumulates indices 1..count-2 and meanMicrons = uint32(sum / (count - 2)) (source: src/PwvTrimmedOracle.sol, lines 100-124).
OBSERVATION: oldestFreshTs is computed as the minimum timestamp over the fresh set after sorting (source: src/PwvTrimmedOracle.sol, lines 126-131).
INFERENCE: The single lowest and single highest fresh readings are dropped and the integer mean of the middle values is returned with the oldest fresh timestamp, as the brief requires (source: src/PwvTrimmedOracle.sol, lines 100-131).

## Tests

OBSERVATION: The test file contains cases for zero station, duplicate station, max age 29 and 7201, unauthorized submit, microns 49 and 25001, storage plus event emission, 5-station trimmed mean, outlier suppression, 4-station fallback, revert with 3 fresh stations, revert after staleness warp, oldest fresh timestamp, and boundary microns 50 and 25000 (source: test/PwvTrimmedOracle.t.sol, lines 22-152).
INFERENCE: Every behaviour the brief names is exercised by a shipped test (source: test/PwvTrimmedOracle.t.sol, lines 22-152).
OBSERVATION: The recorded step 1 checks report forge build passed with Solc 0.8.24 and forge test passed with 15 tests passed, 0 failed, 0 skipped (source: recorded checks, step 1 forge build and step 1 forge test lines).
INFERENCE: The recorded run is consistent with the 15 test functions present in the delivered test file (source: test/PwvTrimmedOracle.t.sol, lines 22-152; recorded step 1 forge test).

## Findings

NO-FINDINGS: I checked the constructor bounds and zero/duplicate checks, the submitPwv whitelist, range, storage and event, the freshness rule, the 4-station minimum with InsufficientFreshStations revert, the min/max trim and integer mean, the oldest fresh timestamp, and the test coverage of each; all are present in the delivered source and exercised by the shipped tests, and nothing the brief requires is broken.

## What a source-only reading could not execute

UNKNOWN: I did not re-run forge build or forge test in this step, so the compile and 15-test pass results are taken from the recorded step 1 checks and were not independently re-executed here (source: recorded step 1 forge build and forge test lines; no build or test output was produced by this verification).
UNKNOWN: Gas cost, optimizer behaviour and the exact bytecode hash of the compiled artifact could not be established from source alone (source: foundry.toml optimizer settings, lines 6-7; no compiler run in this step).
