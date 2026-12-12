# WaterLog independent verification

## Summary

I inspected the delivered Foundry project (foundry.toml, src/WaterLog.sol, test/WaterLog.t.sol, README.md) against the paid brief and checked whether every contract action, role, rule, view, event and required test name is present and exercised, and whether the recorded compile/test run matches the delivery claims. I found no brief-required behaviour missing or broken, so this step reports NO-FINDINGS. This step did not execute forge build or forge test itself; it only read the delivered source and the recorded run summary carried in the order.

## NO-FINDINGS

NO-FINDINGS: every behaviour the brief names is present in src/WaterLog.sol and exercised by tests under test/WaterLog.t.sol, and the recorded build/test run matches what the delivery claims.

## OBSERVATIONS

OBSERVATION: src/WaterLog.sol declares pragma solidity 0.8.24 and imports nothing (source: src/WaterLog.sol line 2).
OBSERVATION: the deployer is stored as immutable curator in the constructor (source: src/WaterLog.sol lines 46-48).
OBSERVATION: addAquarist and removeAquarist are guarded by onlyCurator and revert NotCurator for non-curator callers (source: src/WaterLog.sol lines 31-33, 62-70, 81-85).
OBSERVATION: record is guarded by an aquarist mapping check and reverts NotAquarist for non-aquarists (source: src/WaterLog.sol lines 96-98).
OBSERVATION: record accepts tank 1-40 and reverts BadTank for tank 0 or above 40 (source: src/WaterLog.sol lines 97, 159-162).
OBSERVATION: record stores centiPh, centiAmmonia, deciTemp, block.timestamp as at, and the healthy boolean (source: src/WaterLog.sol lines 100-105).
OBSERVATION: healthy is true exactly when centiPh is 780-850 inclusive, centiAmmonia is at most 25, and deciTemp is 220-280 inclusive (source: src/WaterLog.sol lines 101-103).
OBSERVATION: unhealthy readings increment a uint16 streak; a healthy reading resets it to 0 (source: src/WaterLog.sol lines 107-111).
OBSERVATION: the third consecutive unhealthy reading sets inQuarantine and emits Quarantined (source: src/WaterLog.sol lines 115-119).
OBSERVATION: release is curator-only, reverts StillUnhealthy when the latest reading is unhealthy, lifts quarantine only when healthy, and emits Released (source: src/WaterLog.sol lines 124-135).
OBSERVATION: lastReading returns (uint16 centiPh, uint16 centiAmmonia, uint16 deciTemp, uint64 at, bool healthy) (source: src/WaterLog.sol lines 140-150).
OBSERVATION: streakOf returns uint16 and quarantined returns bool (source: src/WaterLog.sol lines 154-159, 164-168).
OBSERVATION: quarantinedTanks returns quarantined tank numbers in ascending order by scanning tanks 1 through 40 (source: src/WaterLog.sol lines 173-187).
OBSERVATION: events Recorded(uint8 indexed tank, bool healthy, uint8 streak), Quarantined(uint8 indexed tank), Released(uint8 indexed tank) are declared (source: src/WaterLog.sol lines 22-24).
OBSERVATION: the README explains the health ranges, the three-strike rule, and gives a sample sequence (source: README.md sections "Health ranges" and "Three-strike quarantine").
OBSERVATION: all eleven required test names exist in test/WaterLog.t.sol: test_healthy_reading_bounds, test_ph_779_is_unhealthy, test_ammonia_26_is_unhealthy, test_temperature_edges, test_third_unhealthy_quarantines, test_healthy_resets_streak, test_quarantine_survives_healthy_reading, test_release_requires_healthy, test_only_aquarist_records, test_bad_tank, test_quarantined_tanks_sorted (source: test/WaterLog.t.sol lines 29, 43, 55, 64, 84, 108, 124, 142, 174, 220, 236).
OBSERVATION: the recorded step-1 run states forge build compiled 21 files with Solc 0.8.24 and forge test ran 21 tests, all passed (source: order text, recorded checks).
OBSERVATION: the rebuilt src/WaterLog.sol stores the streak as uint16 and exposes it through streakOf as uint16, so the previously rejected uint8 saturation defect is addressed in source (source: src/WaterLog.sol lines 29-30, 107-111, 154-159).
OBSERVATION: the Recorded event still carries a uint8 streak field with saturation above 255, exactly as the rebuilt code documents (source: src/WaterLog.sol lines 22, 113-114; README.md "Three-strike quarantine").

## INFERENCES

INFERENCE: because streakOf returns uint16 and the storage field is uint16, consecutive unhealthy counts above 255 are tracked exactly and not lost (source: observations from src/WaterLog.sol lines 29-30, 107-111, 154-159).
INFERENCE: the previously rejected findings about streak saturation at uint8 max no longer describe the delivered source, because the brief-required count is exposed through the uint16 streakOf view (source: observations from src/WaterLog.sol lines 154-159 and test/WaterLog.t.sol test_unhealthy_streak_tracks_beyond_uint8_max).
INFERENCE: the tests exercise curator-only access, aquarist-only recording, BadTank bounds, health bounds, streak counting, quarantine on the third unhealthy reading, streak reset, quarantine surviving a healthy reading, release requiring a healthy reading, and ascending quarantinedTanks output (source: observations from test/WaterLog.t.sol).
INFERENCE: the recorded build and test run is consistent with the delivery claims that the project compiles and all tests pass (source: order text recorded checks).

## UNKNOWN

UNKNOWN: whether forge build and forge test actually pass on this exact delivered tree, because this verification step only read the files and the recorded run summary; it did not execute the Forge toolchain (source: foundry.toml, src/WaterLog.sol, test/WaterLog.t.sol; no tool output was produced in this step).
UNKNOWN: whether the recorded 21-test count matches the delivered test file exactly, because the recorded summary does not list individual test names and this step did not run the suite (source: order text recorded checks vs test/WaterLog.t.sol).
UNKNOWN: whether the README sample sequence and health ranges match on-chain behaviour, because a source-only reading cannot execute the contract (source: README.md vs src/WaterLog.sol).
UNKNOWN: whether the deployer of any deployed instance is the curator in practice, because this step did not deploy or call the contract on a live chain (source: src/WaterLog.sol constructor line 47).

## Prior rejected findings re-check

The two previously rejected findings both concerned the unhealthy streak saturating at uint8 max 255. In the delivered rebuild, streak is stored as uint16 and streakOf returns uint16, so counts above 255 are tracked exactly; the Recorded event keeps its required uint8 signature with documented saturation at 255, which the brief permits because the event signature is fixed and the exact count is available through the view. Neither finding remains valid against the delivered source (source: src/WaterLog.sol lines 22, 29-30, 107-111, 154-159; README.md "Three-strike quarantine").