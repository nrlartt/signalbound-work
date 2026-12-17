# Independent verification findings

## Summary

I verified the delivered oracle project against the paid brief: constructor reporter guards, report() access control and queueLength bound, status() freshness and maxQueue logic, requireOnline() revert behaviour, the exact eight brief-named tests plus three constructor-guard tests, and the README worked example. No brief-required behaviour is broken; the prior review's HIGH findings on queueLength validation and reporter distinctness are corrected in the delivered source. I did not execute forge build or forge test myself, so the recorded passing compile/test run remains an unverified claim.

## NO-FINDINGS

NO-FINDINGS: every behaviour the brief requires is present in src/PressStatus.sol, exercised by test/PressStatus.t.sol, and documented in README.md; nothing in the delivery breaks a brief requirement.

## OBSERVATIONS

OBSERVATION: src/PressStatus.sol constructor reverts ZeroReporter when any reporter address is address(0) (source: src/PressStatus.sol lines 27-30).
OBSERVATION: src/PressStatus.sol constructor reverts DuplicateReporter when any two reporter addresses are equal (source: src/PressStatus.sol lines 32-37).
OBSERVATION: src/PressStatus.sol report() reverts NotReporter when msg.sender is not one of the three constructor reporters (source: src/PressStatus.sol lines 55-57).
OBSERVATION: src/PressStatus.sol report() reverts QueueTooLong when queueLength > 500 (source: src/PressStatus.sol lines 59-61).
OBSERVATION: src/PressStatus.sol report() stores only the caller's latest Report and emits Reported with the same timestamp (source: src/PressStatus.sol lines 63-66).
OBSERVATION: src/PressStatus.sol status() iterates exactly the three reporters, counts reports with r.timestamp != 0 and now - r.timestamp <= maxAge as fresh, counts online only when at least two fresh reports say up, and sets maxQueue to the largest queueLength among fresh up reports (source: src/PressStatus.sol lines 74-95).
OBSERVATION: src/PressStatus.sol status() has no require/revert and never reverts (source: src/PressStatus.sol lines 74-95).
OBSERVATION: src/PressStatus.sol requireOnline() reverts PressOffline(freshReports) when not online and QueueFull(maxQueue) when maxQueue exceeds the argument (source: src/PressStatus.sol lines 97-104).
OBSERVATION: src/PressStatus.sol declares no function named latestAnswer, latestRoundData or price (source: src/PressStatus.sol).
OBSERVATION: test/PressStatus.t.sol defines exactly test_no_reports_offline, test_two_up_is_online, test_one_up_two_down_offline, test_stale_reports_ignored, test_max_queue_from_up_reports_only, test_require_online_reverts_offline, test_require_online_reverts_queue_full, test_stranger_cannot_report plus test_queue_too_long_reverts, test_duplicate_reporters_revert and test_zero_reporter_reverts (source: test/PressStatus.t.sol).
OBSERVATION: README.md contains one worked example with three reports in plain words (source: README.md Worked example section).
OBSERVATION: foundry.toml sets solc_version = "0.8.24" and src/test/lib paths matching the brief (source: foundry.toml).

## INFERENCES

INFERENCE: The constructor's zero-address and duplicate-address checks make freshReports and online reflect exactly three distinct volunteers, so the prior HIGH finding on reporter distinctness no longer applies (source: src/PressStatus.sol lines 27-37).
INFERENCE: The queueLength > 500 check with QueueTooLong satisfies the brief's 0-500 bound, so the prior HIGH finding on queueLength validation no longer applies (source: src/PressStatus.sol lines 59-61).
INFERENCE: status() ignoring reports with r.timestamp == 0 means unset slots are never counted as fresh reports (source: src/PressStatus.sol lines 80-81).
INFERENCE: The eight brief-named tests cover offline-with-no-reports, two-up online, one-up offline, stale-report exclusion, maxQueue from up reports only, requireOnline PressOffline, requireOnline QueueFull, and stranger access control (source: test/PressStatus.t.sol).

## UNKNOWN

UNKNOWN: I could not execute forge build or forge test myself; the recorded step 1 result (compiled with Solc 0.8.24, 11 tests passed) was not re-run in this verification step, so I cannot establish from direct execution that the delivery compiles and passes (source: recorded checks from completed steps; no local forge invocation performed).
UNKNOWN: I could not confirm whether the test suite contains any tests beyond the eleven observed in test/PressStatus.t.sol, because I read only the delivered file and did not list the test directory (source: test/PressStatus.t.sol; directory listing not performed).
UNKNOWN: I could not confirm the README worked example produces the exact values claimed when executed against the deployed contract, because I did not run the example (source: README.md; no execution performed).