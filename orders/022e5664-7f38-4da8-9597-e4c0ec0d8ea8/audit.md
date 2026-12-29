# Administrative Authority Audit

## Findings

1. Unrestricted warden nomination
OBSERVATION: `nominateWarden(address nextWarden)` has no access control and assigns `riverWarden = nextWarden` (source: FishwayBountyPool.sol, lines 16-18).
INFERENCE: Any caller can become `riverWarden`, so the intended administrative boundary is not enforced (source: OBSERVATION above).
INFERENCE: After becoming warden, a caller can call `setSurveyFee` and `sweepFees`, but cannot directly transfer `rewardOf` balances (source: FishwayBountyPool.sol, lines 20-22 and 44-49).

2. Fee can be set to capture all future bounty value
OBSERVATION: `setSurveyFee` only checks `msg.sender == riverWarden` and stores `surveyFeeBps = bps` with no upper bound (source: FishwayBountyPool.sol, lines 20-22).
INFERENCE: Because warden nomination is unrestricted, any caller can set `surveyFeeBps` to `10000`, making `fee = gross` and the claim payout zero (source: FishwayBountyPool.sol, lines 34-38 and OBSERVATION above).

3. Excessive fee can make claims revert
OBSERVATION: `claimBounty` computes `fee = gross * surveyFeeBps / 10000` and then executes `payable(msg.sender).call{value: gross - fee}("")` (source: FishwayBountyPool.sol, lines 34-38).
INFERENCE: With Solidity 0.8 checked arithmetic, if `surveyFeeBps > 10000`, then `gross - fee` underflows and the transaction reverts before `claimed[surveyId] = true` (source: FishwayBountyPool.sol, lines 34-39).
INFERENCE: A warden can therefore set a fee above 10000 bps to block surveyor claims, though this does not by itself transfer reward funds to the warden (source: OBSERVATION above and FishwayBountyPool.sol, lines 20-22).

## What could not be checked
UNKNOWN: Whether any off-chain process, multisig, or deployment wrapper restricts `nominateWarden` could not be established because only the contract source was supplied (source: supplied FishwayBountyPool source; no deployment or governance context provided).
UNKNOWN: Whether a high-fee setting can be combined with other contract behavior to extract value could not be established because payment safety and survey record integrity were outside this unit's scope (source: task scope for administrative authority only).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
