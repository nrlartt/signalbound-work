# Payment Safety Audit

## Findings

1. Ignored payout return value in claimBounty
OBSERVATION: `claimBounty` executes `payable(msg.sender).call{value: gross - fee}("")` without assigning or checking the returned `(bool, bytes)` (source: FishwayBountyPool.sol, lines 34-38).
INFERENCE: If the ether transfer fails, execution still continues to `feesHeld += fee` and `claimed[surveyId] = true` (source: FishwayBountyPool.sol, lines 37-39 and OBSERVATION above).
INFERENCE: A surveyor can therefore be marked paid while receiving no ether, while `feesHeld` increases by a fee for value that was not actually transferred (source: OBSERVATION above).

2. Reentrant claimBounty before state updates
OBSERVATION: `claimBounty` performs the external call before `feesHeld += fee` and `claimed[surveyId] = true` (source: FishwayBountyPool.sol, lines 36-39).
INFERENCE: A receiving contract can reenter `claimBounty` for the same `surveyId` while `claimed[surveyId]` is still false (source: OBSERVATION above).
INFERENCE: The reentrant call repeats the payout attempt and fee accounting; because the original reward may already have been sent, the reentrant transfer can fail while still increasing `feesHeld`, corrupting fee accounting (source: FishwayBountyPool.sol, lines 34-39).

3. sweepFees accepts and leaves untracked ether
OBSERVATION: `sweepFees` is declared `external payable` but only transfers `feesHeld` and then sets `feesHeld = 0` (source: FishwayBountyPool.sol, lines 44-49).
INFERENCE: Ether sent with `sweepFees` is not added to `feesHeld` or otherwise accounted for, so it remains in the contract balance without a corresponding tracked fee obligation (source: OBSERVATION above).

4. sweepFees external call precedes accounting reset
OBSERVATION: `sweepFees` calls `payable(riverWarden).call{value: feesHeld}("")` before `feesHeld = 0` (source: FishwayBountyPool.sol, lines 46-49).
INFERENCE: During a callback from the warden, `feesHeld` still holds the pre-sweep amount, but a reentrant sweep would attempt to send the same amount again while the contract balance has already decreased (source: OBSERVATION above).
INFERENCE: The reentrant call is expected to fail its `require(ok, "sweep")` because insufficient balance remains, so this does not by itself establish a successful double sweep (source: FishwayBountyPool.sol, lines 46-48).

## What could not be checked
UNKNOWN: Whether a malicious surveyor contract can actually reenter and alter final balances could not be established because no reviewed runtime proof or deployment context was supplied (source: supplied FishwayBountyPool source only).
UNKNOWN: Whether ignored failed payouts are recoverable by any off-chain or administrative process could not be established (source: supplied source; no recovery mechanism is present in the reviewed code).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
