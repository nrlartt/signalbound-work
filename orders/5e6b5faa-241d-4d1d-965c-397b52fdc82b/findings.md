# findings.md

## Summary

I independently verified the delivered Foundry project against the paid brief: contract actions, roles, rules, errors, events, views, import restrictions, the six required tests, and the README expiry explanation are all present and consistent with the brief. I did not execute forge build or forge test myself; I only read the recorded checks supplied with the delivery.

## NO-FINDINGS

NO-FINDINGS: src/LoomSchedule.sol — steward-only registerLoom with BadLoom, BadLimit, LoomExists, UnknownLoom, LoomBusy, BadDuration, NotAllowed and NotBooked behaviour; book, release, loomOf, isFree and registeredCount views; all three events; no inheritance, assembly or libraries; pragma 0.8.24; no contract imports.
NO-FINDINGS: test/LoomSchedule.t.sol — exactly six tests named test_register_and_book, test_busy_loom_reverts, test_duration_over_limit_reverts, test_occupant_releases_early, test_anyone_releases_after_expiry, test_only_steward_registers; imports only forge-std/Test.sol plus the local contract.
NO-FINDINGS: README.md — briefly explains how expiry release works.

## Tagged claims

OBSERVATION: src/LoomSchedule.sol:1 declares pragma solidity 0.8.24; source: src/LoomSchedule.sol:1.
OBSERVATION: src/LoomSchedule.sol contains no import statements; source: src/LoomSchedule.sol:1-106.
OBSERVATION: src/LoomSchedule.sol:11 declares address public immutable steward; source: src/LoomSchedule.sol:11.
OBSERVATION: src/LoomSchedule.sol:20-22 declares errors NotSteward, BadLoom, BadLimit, LoomExists, UnknownLoom, LoomBusy, BadDuration, NotAllowed, NotBooked; source: src/LoomSchedule.sol:20-22.
OBSERVATION: src/LoomSchedule.sol:24-26 declares events LoomRegistered, Booked, Released; source: src/LoomSchedule.sol:24-26.
OBSERVATION: src/LoomSchedule.sol:29-33 constructor sets steward = msg.sender; source: src/LoomSchedule.sol:29-33.
OBSERVATION: src/LoomSchedule.sol:35-44 registerLoom checks steward, loomId 1-16, maxDays 1-30, existing loom, then registers and emits LoomRegistered; source: src/LoomSchedule.sol:35-44.
OBSERVATION: src/LoomSchedule.sol:46-56 book checks exists, occupant zero, duration 1-maxDays, then sets occupant and endsAt and emits Booked; source: src/LoomSchedule.sol:46-56.
OBSERVATION: src/LoomSchedule.sol:58-68 release checks exists, occupant zero, caller allowance including expiry, then clears occupant and endsAt and emits Released; source: src/LoomSchedule.sol:58-68.
OBSERVATION: src/LoomSchedule.sol:70-73 loomOf view returns exists, maxDays, occupant, endsAt; source: src/LoomSchedule.sol:70-73.
OBSERVATION: src/LoomSchedule.sol:75-78 isFree view returns free; source: src/LoomSchedule.sol:75-78.
OBSERVATION: src/LoomSchedule.sol:80-83 registeredCount view returns uint16 count; source: src/LoomSchedule.sol:80-83.
OBSERVATION: src/LoomSchedule.sol has no inheritance, assembly or libraries; source: src/LoomSchedule.sol:1-106.
OBSERVATION: test/LoomSchedule.t.sol:1 imports only forge-std/Test.sol; source: test/LoomSchedule.t.sol:1.
OBSERVATION: test/LoomSchedule.t.sol:2 imports the local contract only; source: test/LoomSchedule.t.sol:2.
OBSERVATION: test/LoomSchedule.t.sol defines exactly six tests with the names required by the brief; source: test/LoomSchedule.t.sol:34-107.
OBSERVATION: test/LoomSchedule.t.sol also defines test_registered_count_view, which the brief did not forbid; source: test/LoomSchedule.t.sol:109-117.
OBSERVATION: README.md explains expiry release with endsAt comparison and anyone release after block.timestamp >= endsAt; source: README.md:8-13.
OBSERVATION: Recorded checks state forge build passed with 21 files and Solc 0.8.24, and forge test passed with 7 tests passed, 0 failed; source: carried recorded checks.
INFERENCE: The contract exposes every action, role, rule, error, event and view the brief names; source: observations above.
INFERENCE: The shipped tests exercise the required behaviours named in the brief; source: observations above.
INFERENCE: The README satisfies the brief's request for a brief expiry-release explanation; source: observations above.
UNKNOWN: Whether forge build and forge test actually pass in this environment; a source-only reading cannot execute the compiler or test runner, and the recorded checks are second-hand claims I did not run myself; source: carried recorded checks only.
UNKNOWN: Whether the delivered files are the exact bytes that produced the recorded forge build/test output; I cannot re-run the recorded commands from this verification step; source: carried recorded checks only.

## Prior review findings re-checked

The prior HIGH finding about test imports more than forge-std/Test.sol does not remain: test/LoomSchedule.t.sol imports only forge-std/Test.sol and the local contract.
The prior HIGH finding about a missing registeredCount view does not remain: src/LoomSchedule.sol:80-83 declares registeredCount() external view returns (uint16 count).
The prior MEDIUM finding about release conflating UnknownLoom and NotBooked does not remain: src/LoomSchedule.sol:60 reverts UnknownLoom for an unregistered loom and src/LoomSchedule.sol:61 reverts NotBooked for a registered-but-free loom.
The prior LOW observation about release not resetting exists is not a finding because the brief only requires clearing occupant and endsAt; source: src/LoomSchedule.sol:64-65.
The prior LOW observation about endsAt overflow is not a finding because durationDays is bounded to 30 and block.timestamp is uint64-bounded in practice; source: src/LoomSchedule.sol:54.

## What this step did not do

This step did not execute forge build or forge test; it only inspected the delivered source and the recorded checks.