# Survey Record Integrity Audit

## Findings

1. Unrestricted reposting overwrites an existing survey record
OBSERVATION: `postBounty` has no access-control check and unconditionally sets `rewardOf[surveyId]`, `surveyorOf[surveyId]`, and `claimed[surveyId] = false` (source: FishwayBountyPool.sol, lines 25-30).
INFERENCE: Any caller can repost an existing `surveyId`, replacing its reward and assigned surveyor and resetting its claim status (source: OBSERVATION above).
INFERENCE: This can redirect a future payout to an attacker-chosen surveyor or reset a record that was already claimed (source: OBSERVATION above and FishwayBountyPool.sol, lines 32-39).

2. Reposting after a claim can enable a second payout for the same surveyId
OBSERVATION: `claimed[surveyId]` is reset to `false` by `postBounty` even if it was previously `true` (source: FishwayBountyPool.sol, lines 27-29).
INFERENCE: If a surveyor already claimed the original reward, a later repost with new ether and a new surveyor allows that new surveyor to call `claimBounty` again for the same `surveyId` (source: OBSERVATION above and FishwayBountyPool.sol, lines 32-39).
INFERENCE: The charity can therefore pay twice for one survey identifier, while the original surveyor retains the first payment (source: OBSERVATION above).

3. Reposting an unclaimed survey strands the prior reward
OBSERVATION: `postBounty` overwrites `rewardOf[surveyId]` without checking whether the prior reward was claimed or preserving the prior amount (source: FishwayBountyPool.sol, lines 25-30).
INFERENCE: If the prior reward was unclaimed, its ether remains in the contract balance but no mapping still references it for claiming (source: OBSERVATION above and FishwayBountyPool.sol, lines 7, 27).
INFERENCE: Those funds are not recoverable through `claimBounty` or `sweepFees`, which only transfers `feesHeld` (source: FishwayBountyPool.sol, lines 42-49).

4. Reposting can reset claim status without reversing prior fee accounting
OBSERVATION: `claimBounty` increases `feesHeld` by `fee` and sets `claimed[surveyId] = true` (source: FishwayBountyPool.sol, lines 37-39).
INFERENCE: A repost resets `claimed[surveyId]` to `false` but does not reverse the fee already added to `feesHeld` from the earlier claim (source: OBSERVATION above and FishwayBountyPool.sol, lines 27-29).
INFERENCE: Fee accounting can therefore become inconsistent with the number of actual claims if a record is reposted after claiming (source: OBSERVATION above).

## What could not be checked
UNKNOWN: Whether reposting is intended to be permitted for corrections or re-surveying could not be established because no specification or access-control requirement was supplied (source: supplied FishwayBountyPool source only).
UNKNOWN: Whether stranded unclaimed rewards can be recovered by any off-chain or administrative process could not be established (source: supplied source; no recovery function is present).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
