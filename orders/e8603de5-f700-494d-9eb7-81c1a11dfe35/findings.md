# Independent Verification Findings

## Summary

I inspected the delivered Foundry project source, tests, README and foundry.toml against the paid brief and the previous review findings, and confirmed whether each required behaviour is present and exercised. All required contract actions, roles, rules, errors and events are present in src/CaskRegister.sol, all eleven required test names exist in test/CaskRegister.t.sol, and the recorded forge build/test results match the delivery claims. No blocking findings remain.

## Findings

NO-FINDINGS: every behaviour the brief names is present in src/CaskRegister.sol, all required test names exist and exercise it, and the recorded compile/test run matches the delivery claims.

## Observations

OBSERVATION: fill() is cellarer-only via the onlyCellarer modifier and reverts NotCellarer(msg.sender) for non-cellarers (source: src/CaskRegister.sol lines 68-70, 90-92)

OBSERVATION: fill() validates cask 1-64 with BadCask, variety 0-2 with BadVariety, litres 1-225 with BadVolume, and reverts InUse when the cask already holds cider (source: src/CaskRegister.sol lines 94-103)

OBSERVATION: bottle() reverts Empty(cask) for an empty cask, reverts TooYoung(readyAt) before ageing, empties the cask via delete, and adds litres to bottledLitres[variety] (source: src/CaskRegister.sol lines 109-127)

OBSERVATION: topUp() reverts Empty for an empty cask and reverts Overfill(cask, newVolume) when newVolume > MAX_VOLUME, without changing filledAt (source: src/CaskRegister.sol lines 133-146)

OBSERVATION: caskOf() returns exactly (uint8 variety, uint32 litres, uint64 filledAt, uint64 readyAt) (source: src/CaskRegister.sol lines 152-158)

OBSERVATION: readyCasks() filters litres > 0 and block.timestamp >= readyAt and returns cask numbers in ascending loop order (source: src/CaskRegister.sol lines 164-181)

OBSERVATION: TooYoung is declared as TooYoung(uint256 readyAt) (source: src/CaskRegister.sol line 47)

OBSERVATION: Events Filled, ToppedUp and Bottled are declared with indexed cask and are emitted in fill, topUp and bottle respectively (source: src/CaskRegister.sol lines 51-53, 100, 125, 145)

OBSERVATION: All eleven required test names exist: test_fill_records_cask, test_fill_in_use_reverts, test_bad_cask_and_variety, test_volume_bounds, test_bottle_too_young_reports_ready_time, test_bottle_exactly_at_ready_time, test_top_up_keeps_fill_time, test_overfill_reverts, test_ready_casks_sorted, test_bottled_litres_by_variety, test_only_cellarer (source: test/CaskRegister.t.sol)

OBSERVATION: README.md explains ageing periods with a dated example for each variety (source: README.md lines 14-20)

OBSERVATION: foundry.toml pins solc_version 0.8.24 and uses forge-std only under test (source: foundry.toml, test/CaskRegister.t.sol import)

OBSERVATION: Step 1 recorded forge build passed with Solc 0.8.24 compiling 21 files, and forge test passed with 11 tests passed, 0 failed (source: recorded step-1 results)

## Inferences

INFERENCE: The previous HIGH findings about missing access control, validation, bottle behaviour, Overfill guard, caskOf signature, TooYoung signature and events are corrected in the delivered source (source: comparison of previous review findings to src/CaskRegister.sol)

INFERENCE: The tests exercise cellarer-only access, cask validation, InUse, volume bounds, TooYoung ready time, exact ready-time bottling, fill-time preservation on topUp, Overfill, ready casks sorting, bottled litres by variety, and cellarer restriction (source: test/CaskRegister.t.sol)

INFERENCE: The delivery matches the recorded step-1 compile and test claims (source: recorded step-1 results vs delivered files)

## Unknowns

UNKNOWN: I could not execute forge build or forge test myself; the pass status rests on the recorded step-1 results, which I was instructed to treat as verified facts (source: step 1 recorded forge build and forge test results)

UNKNOWN: Runtime behaviour such as exact timestamp boundaries and event emission order cannot be established from a source-only reading; it requires executing the test suite (source: src/CaskRegister.sol and test/CaskRegister.t.sol, not executed in this step)