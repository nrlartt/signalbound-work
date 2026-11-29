# findings-reentrancy-loops-external-calls-ordering.md

## findings

OBSERVATION: settle calls payable(l.grower).transfer(toGrower) before payable(beekeeper).transfer(penalty), and l.settled is set to true before either transfer executes (source: PollinationLease.sol lines 72-78)
INFERENCE: If either transfer target is a contract with a receive/fallback function that re-enters settle, l.settled is already true so the require(msg.sender == beekeeper) check would still pass but there is no settled-guard before the transfers; however the storage write l.settled = true occurs before external calls, which is the checks-effects-interactions ordering for the settled flag itself (source: PollinationLease.sol lines 72-78)
OBSERVATION: growerReclaim sets l.settled = true before performing the external call (bool ok,) = l.grower.call{value: l.bond}(""); (source: PollinationLease.sol lines 85-87)
INFERENCE: Because l.settled is set before the external call, a re-entrant call into growerReclaim from the grower contract's receive/fallback would fail the !l.settled require, so growerReclaim cannot re-enter itself through that flag; however the external call happens after the state mutation, which follows checks-effects-interactions for the flag (source: PollinationLease.sol lines 82-88)
OBSERVATION: settle uses Solidity .transfer for both payouts, which forwards a fixed 2300 gas stipend and reverts the entire transaction on failure (source: PollinationLease.sol lines 77-78)
INFERENCE: If the grower is a contract without a payable receive/fallback, or one whose receive/fallback reverts or consumes more than 2300 gas, the grower transfer reverts and the whole settle transaction rolls back, leaving the lease unsettled and funds locked in the contract (source: PollinationLease.sol lines 77-78)
INFERENCE: If the beekeeper is a contract whose receive/fallback reverts or consumes more than 2300 gas, the beekeeper transfer reverts and the whole settle transaction rolls back; since the grower transfer already executed before the revert, state is rolled back entirely including l.settled, so the lease returns to unsettled and both payouts are reversed (source: PollinationLease.sol lines 77-78)
OBSERVATION: growerReclaim uses low-level .call{value: l.bond}("") with require(ok, "send") instead of .transfer (source: PollinationLease.sol line 87)
INFERENCE: A low-level call forwards all available gas, so a malicious grower contract can re-enter growerReclaim during the call; however l.settled is already true so the !l.settled guard blocks re-entry into growerReclaim, and settle requires msg.sender == beekeeper so a grower contract cannot re-enter settle (source: PollinationLease.sol lines 82-88)
INFERENCE: If the grower contract's receive/fallback reverts or out-of-gas occurs, require(ok) reverts the entire growerReclaim transaction; because l.settled was set before the call, the state change rolls back with the transaction, so the lease returns to unsettled and no funds move (source: PollinationLease.sol lines 85-88)
OBSERVATION: open contains no external calls and no loops (source: PollinationLease.sol lines 55-64)
INFERENCE: open cannot be a reentrancy vector and cannot loop indefinitely (source: PollinationLease.sol lines 55-64)
OBSERVATION: setRates contains no external calls and no loops (source: PollinationLease.sol lines 47-51)
INFERENCE: setRates cannot be a reentrancy vector and cannot loop indefinitely (source: PollinationLease.sol lines 47-51)
OBSERVATION: There are no for, while, or do-while loops anywhere in the contract (source: PollinationLease.sol lines 1-93)
INFERENCE: There are no unbounded loops that could cause denial of service through iteration (source: PollinationLease.sol lines 1-93)
OBSERVATION: settle performs the grower transfer before the beekeeper transfer (source: PollinationLease.sol lines 77-78)
INFERENCE: Ordering matters for partial failure: if the grower transfer succeeds and the beekeeper transfer reverts, the entire transaction reverts including the grower credit, so no partial payout persists; if the beekeeper transfer were first and reverted, the grower would receive nothing (source: PollinationLease.sol lines 77-78)
OBSERVATION: growerReclaim performs the state update l.settled = true before the external .call (source: PollinationLease.sol lines 85-87)
INFERENCE: This ordering follows checks-effects-interactions for the settled flag, preventing re-entrancy into growerReclaim itself through the settled guard (source: PollinationLease.sol lines 82-88)
UNKNOWN: Whether the grower or beekeeper address is a contract or an externally owned account cannot be determined from the source alone; this determines whether .transfer or .call can be re-entered or fail (source: PollinationLease.sol lines 77-78 and 87; no deployment context available)
UNKNOWN: Whether a re-entrancy path exists through the grower or beekeeper contract's receive/fallback into any other function of this contract cannot be established without knowing the code of those external contracts (source: PollinationLease.sol lines 77-78 and 87; external contract code not supplied)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

UNKNOWN: I could not check whether the grower or beekeeper addresses are contracts or externally owned accounts, because the source contains no deployment context or address restrictions beyond msg.sender == beekeeper (source: PollinationLease.sol lines 47-51, 55-64, 72-78, 82-88)
UNKNOWN: I could not check whether any external contract called via .transfer or .call contains malicious receive/fallback logic that re-enters this contract, because those contracts are not part of the supplied source (source: PollinationLease.sol lines 77-78 and 87)
UNKNOWN: I could not check the actual gas consumption of any receive/fallback function against the 2300-stipend limit of .transfer, because those functions are not supplied (source: PollinationLease.sol lines 77-78)
UNKNOWN: I could not check whether block.timestamp manipulation by a miner could affect the bloomEnds or 30-day wait comparisons, because no block production context is supplied (source: PollinationLease.sol lines 73 and 84)

This step did not perform the merged and ranked audit.md report; it only produced the reentrancy, loops, external calls, and ordering specialist note.
