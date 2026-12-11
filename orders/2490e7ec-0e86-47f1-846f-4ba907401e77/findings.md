# Independent verification of SpinSpeed delivery

## Scope

OBSERVATION: The delivery contains foundry.toml, src/SpinSpeed.sol, test/SpinSpeed.t.sol and README.md (source: carried input listing).
OBSERVATION: The paid brief names src/SpinSpeed.sol, test/SpinSpeed.t.sol and README.md as project files, and requires forge test to pass (source: paid brief).
OBSERVATION: This verification step reads only; it does not compile, run forge test, or edit any delivered file (source: step instructions).

## Requirement: Solidity 0.8.24, forge-std only by tests

OBSERVATION: foundry.toml sets solc_version = "0.8.24" (source: foundry.toml line 5).
OBSERVATION: src/SpinSpeed.sol declares pragma solidity ^0.8.24 (source: src/SpinSpeed.sol line 3).
OBSERVATION: test/SpinSpeed.t.sol imports forge-std/Test.sol; src/SpinSpeed.sol does not import forge-std (source: test/SpinSpeed.t.sol line 4 and src/SpinSpeed.sol).
INFERENCE: The compiler version and forge-std usage match the brief.

## Requirement: constructor(address primary, address backup, uint32 maxAge, uint16 tolerance)

OBSERVATION: src/SpinSpeed.sol constructor has exactly that signature (source: src/SpinSpeed.sol lines 27-33).
OBSERVATION: It stores primary, backup, maxAge and tolerance as public immutables (source: src/SpinSpeed.sol lines 8-11).
OBSERVATION: It rejects zero addresses and equal primary/backup (source: src/SpinSpeed.sol lines 28-30).
INFERENCE: Constructor behaviour matches the brief; the extra zero/equality guards are not prohibited.

## Requirement: report(uint16 centiRpm) only by primary or backup, NotTacho, 0 to 1200, OutOfRange

OBSERVATION: report reverts NotTacho(msg.sender) when caller is neither primary nor backup (source: src/SpinSpeed.sol lines 40-42).
OBSERVATION: report reverts OutOfRange(centiRpm) when centiRpm > 1200 (source: src/SpinSpeed.sol lines 43-44).
OBSERVATION: report stores centiRpm and uint32(block.timestamp) per caller in readings mapping (source: src/SpinSpeed.sol lines 45-47).
INFERENCE: Each source keeps its own latest value and time, and access control plus range validation match the brief.

## Requirement: speed() returns (uint16 centiRpm, bool fromBackup, bool disputed)

OBSERVATION: speed() has that exact return signature (source: src/SpinSpeed.sol line 50).
OBSERVATION: It uses primary when timestamp != 0 and now - timestamp <= maxAge (source: src/SpinSpeed.sol lines 57-58).
OBSERVATION: Otherwise it uses backup when fresh (source: src/SpinSpeed.sol lines 59-60).
OBSERVATION: Otherwise it reverts BothStale(uint256(primaryReading.timestamp), uint256(backupReading.timestamp)) (source: src/SpinSpeed.sol lines 61-62).
OBSERVATION: An unreported source has timestamp 0, so it counts as stale (source: src/SpinSpeed.sol lines 56-58).
OBSERVATION: disputed is true only when both fresh and absolute difference > tolerance (source: src/SpinSpeed.sol lines 64-70).
INFERENCE: Freshness fallback, stale revert with times, unreported-as-time-0 and dispute rule match the brief.

## Requirement: safeToBoard() returns true when chosen speed at most 50

OBSERVATION: safeToBoard() applies the same freshness choice and returns chosen <= 50 (source: src/SpinSpeed.sol lines 74-86).
INFERENCE: Safety threshold matches the brief.

## Requirement: sourceOf(address) raw reading and time, no freshness check

OBSERVATION: sourceOf returns (r.centiRpm, r.timestamp) directly from the mapping (source: src/SpinSpeed.sol lines 89-91).
INFERENCE: sourceOf matches the brief.

## Requirement: no names latestAnswer, price, latestRoundData

OBSERVATION: A search of src/SpinSpeed.sol finds none of latestAnswer, price or latestRoundData (source: src/SpinSpeed.sol).
INFERENCE: Naming prohibition is satisfied.

## Requirement: named tests exist and forge test passes

OBSERVATION: test/SpinSpeed.t.sol defines all 11 named tests: test_primary_used_when_fresh, test_backup_used_when_primary_stale, test_both_stale_reverts_with_times, test_never_reported_counts_as_stale, test_disputed_over_tolerance, test_not_disputed_at_tolerance, test_not_disputed_when_one_stale, test_safe_to_board_at_50, test_not_safe_at_51, test_not_tacho, test_out_of_range_1201 (source: test/SpinSpeed.t.sol lines 26-101).
OBSERVATION: The recorded step 1 result states: Ran 1 test suite ... 11 tests passed, 0 failed (source: carried input, recorded checks).
INFERENCE: The test file exercises each named behaviour and the recorded run reports all passing.
UNKNOWN: I could not execute forge test myself; the pass status rests on the recorded output from the earlier step, which this verification did not run.

## Requirement: README explains units, fallback order, dispute flag, with an example

OBSERVATION: README.md has Units, Fallback order, Dispute flag, Safety and Example sections (source: README.md).
OBSERVATION: The README example states bool ok = feed.safeToBoard(); // true, since 100 > 50 is false (source: README.md example block).
INFERENCE: The README covers units, fallback order, dispute flag and includes an example, matching the brief.

## Findings

NO-FINDINGS: Every behaviour the paid brief requires is present in src/SpinSpeed.sol, exercised by the named tests in test/SpinSpeed.t.sol, and the recorded compile and test run reports success; nothing in the delivery breaks a brief requirement.

## What a source-only reading could not execute

UNKNOWN: Whether the project actually compiles with Solidity 0.8.24 and whether forge test passes could not be established by reading the source; this verification relied on the recorded step 1 outputs and did not run forge build or forge test (source: carried input recorded checks; no execution performed in this step).
UNKNOWN: Runtime behaviour such as block.timestamp handling, uint32 overflow of now - timestamp across warp boundaries, and exact revert data encoding could not be observed without executing the contract (source: src/SpinSpeed.sol; no execution performed in this step).

## Notes (not findings)

OBSERVATION: README example comment says safeToBoard returns true for centiRpm 100 because 100 > 50 is false, which is consistent with the contract rule chosen <= 50 (source: README.md example; src/SpinSpeed.sol line 85).
OBSERVATION: The constructor adds zero-address and distinct-address guards not required by the brief; these do not violate any brief requirement (source: src/SpinSpeed.sol lines 28-30).
OBSERVATION: safeToBoard duplicates the freshness selection logic of speed(); this is not prohibited by the brief (source: src/SpinSpeed.sol lines 74-86).
