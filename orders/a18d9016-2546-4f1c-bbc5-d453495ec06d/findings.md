# Independent Verification

NO-FINDINGS: The delivered source and tests satisfy the paid brief's required behaviours; writer boundary, both finalization paths, duplicate submissions, cancellation including zero submissions, and staleness are present and exercised.

OBSERVATION: The constructor stores one admin and three reporter addresses, and `_reporterIndex` rejects non-reporters. (source: src/ShaftDepthOracle.sol:23-31, 45-52)
INFERENCE: The writer boundary required by the brief is implemented. (source: src/ShaftDepthOracle.sol:23-52)
OBSERVATION: `submit` finalizes at the average when two readings differ by at most 20 cm and otherwise waits for a third reading and finalizes at the median. (source: src/ShaftDepthOracle.sol:60-104)
INFERENCE: Both finalization paths required by the brief are implemented. (source: src/ShaftDepthOracle.sol:60-104)
OBSERVATION: `cancelRound` has no submission-count guard and reverts only when the round is already finalized. (source: src/ShaftDepthOracle.sol:110-116)
INFERENCE: The prior medium finding about cancelling an unfinished round with zero submissions is corrected. (source: src/ShaftDepthOracle.sol:110-116)
OBSERVATION: `getFresh` reverts when `latestTimestamp == 0` or when the latest value is older than one day. (source: src/ShaftDepthOracle.sol:127-132)
INFERENCE: The reader that must refuse a stale value is present. (source: src/ShaftDepthOracle.sol:127-132)
OBSERVATION: Tests cover average finalization, median finalization, duplicate submission, staleness, unset feed, cancellation with and without submissions, unauthorized submission, and non-admin cancellation. (source: test/ShaftDepthOracle.t.sol:15-118)
INFERENCE: The tests exercise each behaviour named in the brief. (source: test/ShaftDepthOracle.t.sol:15-118)
UNKNOWN: A source-only reading could not execute `forge build` or `forge test`; the recorded compile and test results were accepted as verified facts but their runtime behaviour was not independently reproduced here. (source: supplied recorded checks; no execution performed in this verification step)