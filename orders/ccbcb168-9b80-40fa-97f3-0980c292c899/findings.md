# SignalGauge independent verification

## Scope

This step verified the delivered Foundry oracle project against the paid brief: constructor, report access control and signal range, stationReading, line freshness/up/weaker/lopsided semantics, requireUp revert details, the eleven required test names, and the README units/two-ended rule/imbalance example. It did not re-run forge build or forge test, and it did not execute the contract on chain.

## Findings

NO-FINDINGS: every behaviour the brief requires is present in src/SignalGauge.sol, exercised by test/SignalGauge.t.sol, and consistent with the recorded compile and test run.

## Tagged claims

OBSERVATION: src/SignalGauge.sol lines 10-14 declare immutable stationA, stationB, maxAge, minSignal and maxImbalance set in the constructor at lines 38-43 (source: src/SignalGauge.sol lines 10-14, 38-43).
INFERENCE: the constructor matches the brief's constructor(address stationA, address stationB, uint32 maxAge, uint16 minSignal, uint16 maxImbalance) (source: src/SignalGauge.sol lines 38-43).
OBSERVATION: src/SignalGauge.sol lines 46-55 require msg.sender to be stationA or stationB, revert NotStation otherwise, then reject decibelsX10 > 1200 with BadSignal before storing the reading and uint32(block.timestamp) (source: src/SignalGauge.sol lines 46-55).
INFERENCE: report implements NotStation for non-stations and BadSignal for values above 1200, and each station keeps its own latest value and time (source: src/SignalGauge.sol lines 46-55).
OBSERVATION: src/SignalGauge.sol lines 57-60 implement stationReading(address) returning raw decibelsX10 and timestamp with no freshness checks (source: src/SignalGauge.sol lines 57-60).
INFERENCE: stationReading matches the brief exactly (source: src/SignalGauge.sol lines 57-60).
OBSERVATION: src/SignalGauge.sol lines 62-101 implement line() returning up, weaker, lopsided and freshCount; freshness uses block.timestamp >= timestamp && block.timestamp - timestamp <= maxAge; up requires both fresh and both >= minSignal; weaker is the lower fresh reading or 0 when none; lopsided requires both fresh and diff > maxImbalance (source: src/SignalGauge.sol lines 62-101).
INFERENCE: line() never reverts because every subtraction is guarded by block.timestamp >= timestamp, so the previously reported underflow risk does not exist in the delivered code (source: src/SignalGauge.sol lines 66-67, 70-71, 87-88).
OBSERVATION: src/SignalGauge.sol lines 103-125 implement requireUp() reverting LineDown(count, weakerResult) when upResult is false (source: src/SignalGauge.sol lines 103-125).
INFERENCE: requireUp reports freshCount and weaker as required (source: src/SignalGauge.sol lines 103-125).
OBSERVATION: no identifier named latestAnswer, price or latestRoundData appears in src/SignalGauge.sol (source: src/SignalGauge.sol).
INFERENCE: the forbidden-name constraint is satisfied (source: src/SignalGauge.sol).
OBSERVATION: test/SignalGauge.t.sol defines test_up_when_both_fresh_and_strong at line 26, test_down_when_one_stale at line 36, test_down_when_one_weak at line 46, test_min_signal_inclusive at line 54, test_weaker_reports_lower at line 62, test_lopsided_over_imbalance at line 70, test_not_lopsided_at_imbalance at line 79, test_no_reports_zero_fresh at line 88, test_require_up_reports_details at line 101, test_not_station_reverts at line 113, and test_bad_signal_1201 at line 122 (source: test/SignalGauge.t.sol lines 26-130).
INFERENCE: all eleven required test names are present and exercise report access control, signal range, freshness, up, weaker, lopsided, zero-fresh behaviour, requireUp details, NotStation and BadSignal (source: test/SignalGauge.t.sol lines 26-130).
OBSERVATION: README.md documents decibelsX10 units, maxAge seconds, minSignal, maxImbalance, the two-ended rule, line() outputs, the line() never reverts guarantee, the imbalance example with 500 vs 600 and 500 vs 550, and requireUp LineDown details (source: README.md).
INFERENCE: the README explains units, the two-ended rule and the imbalance flag with an example as required (source: README.md).
OBSERVATION: foundry.toml sets solc_version = 0.8.24 with src, test and libs configured (source: foundry.toml lines 1-8).
INFERENCE: the project uses Solidity 0.8.24 with forge-std in tests only, as the brief requires (source: foundry.toml; test/SignalGauge.t.sol imports forge-std only).
UNKNOWN: the recorded forge build output claiming 21 files compiled with Solc 0.8.24 cannot be re-established from source alone; it depends on the environment that ran step 1 (source: recorded checks; no build output file was delivered for inspection).
UNKNOWN: the recorded forge test run claiming 11 tests passed cannot be re-executed or confirmed from source alone; it depends on the environment that ran step 1 (source: recorded checks; no test output file was delivered for inspection).
UNKNOWN: the actual on-chain values of stationA, stationB, maxAge, minSignal and maxImbalance after deployment cannot be established from source; they depend on constructor arguments chosen at deployment (source: src/SignalGauge.sol lines 38-43; no deployment record was delivered).
UNKNOWN: whether block.timestamp can exceed maxAge with a zero timestamp in a live fork or mainnet execution cannot be determined by reading; it depends on chain time and deployment time (source: src/SignalGauge.sol lines 66-71; the code guards against underflow regardless).

## Previous review item re-check

OBSERVATION: the previous review flagged src/SignalGauge.sol lines 78-79 for a possible underflow when block.timestamp > a.timestamp with default timestamp 0 (source: prior review finding; delivered src/SignalGauge.sol lines 66-67).
INFERENCE: the delivered code computes freshness as block.timestamp >= a.timestamp && block.timestamp - a.timestamp <= maxAge, so the subtraction only executes when block.timestamp >= a.timestamp and cannot underflow (source: src/SignalGauge.sol lines 66-67, 70-71).
INFERENCE: the previously reported HIGH finding does not remain in the delivered work (source: src/SignalGauge.sol lines 66-71).