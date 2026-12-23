# MooringLineVote — merged panel audit

## Summary
This step merged the four specialist notes (math, permissions/eth-safety, economics, control) into one ranked report, deduplicating repeated observations about transfer() gas limits, reentrancy, division by zero, and month-boundary timing. It did not perform any new source review; it only reproduced and ranked what the four notes already established.

## Findings, ranked worst first

### 1. Division by zero in collectPayout (source: MooringLineVote.sol lines 47-49)
OBSERVATION: collectPayout() computes due = (linePot[monthId] * walkSeniority[msg.sender]) / ballotsTotal[monthId] with no guard that ballotsTotal[monthId] > 0. (source: MooringLineVote.sol lines 47-49)
INFERENCE: A collectPayout call for a month with a non-zero pot but zero ballots reverts entirely, so every payout for that month fails. (source: MooringLineVote.sol lines 47-49)
UNKNOWN: Whether any month ever reaches collectPayout with ballotsTotal == 0 while linePot > 0 cannot be established without deployment and call trace data. (source: MooringLineVote.sol lines 47-49; no runtime trace supplied)

### 2. Clerk can clear an already partially paid pot (source: MooringLineVote.sol lines 55-60)
OBSERVATION: clearPot() is restricted to harbourClerk, reads linePot[monthId] into rem, zeroes linePot[monthId], then transfers rem to an arbitrary sink address chosen by the clerk; there is no whitelist, no amount cap, and no check that payouts for that month are complete. (source: MooringLineVote.sol lines 55-60)
INFERENCE: The clerk can clear a pot after some users have collected, moving residual ETH to the sink and leaving remaining participants without their proportional share. (source: MooringLineVote.sol lines 55-60)
UNKNOWN: Whether the clerk has ever cleared a pot mid-month cannot be established from source alone; no event log or call history was supplied. (source: MooringLineVote.sol lines 55-60; no runtime trace)

### 3. Reentrancy on external transfer before state finalization (source: MooringLineVote.sol lines 46-52)
OBSERVATION: collectPayout() sets taken[monthId][msg.sender] = true, then calls payable(msg.sender).transfer(due); the contract has no reentrancy guard or Checks-Effects-Interactions separation beyond the single taken flag. (source: MooringLineVote.sol lines 46-52)
INFERENCE: A recipient contract that re-enters collectPayout during the transfer finds taken already true, so a direct double-collect is blocked by that flag, but re-entry could still read or modify other state or interact with clearPot; the full impact depends on recipient code. (source: MooringLineVote.sol lines 46-52)
UNKNOWN: Whether reentrancy can actually drain funds or cause loss cannot be established without the recipient contract's code. (source: MooringLineVote.sol lines 46-52; no recipient code supplied)

### 4. clearPot transfer to sink can fail after zeroing the pot (source: MooringLineVote.sol lines 56-59)
OBSERVATION: clearPot() zeroes linePot[monthId] before calling sink.transfer(rem); if sink is a contract whose receive/fallback reverts or needs more than 2300 gas, the transfer reverts and the entire call reverts, leaving linePot[monthId] already zeroed. (source: MooringLineVote.sol lines 56-59)
INFERENCE: The tracked pot is destroyed even when the ETH is not delivered, so the pot can be stranded without being recoverable through linePot. (source: MooringLineVote.sol lines 56-59)
UNKNOWN: Whether any chosen sink is a contract that reverts under 2300 gas cannot be determined without the sink's runtime code. (source: MooringLineVote.sol lines 56-59; sink code not supplied)

### 5. collectPayout transfer to a contract recipient can fail (source: MooringLineVote.sol line 51)
OBSERVATION: collectPayout() uses payable(msg.sender).transfer(due), which forwards exactly 2300 gas; if msg.sender is a contract whose receive/fallback is not payable or reverts, the transfer consumes all 2300 gas and reverts. (source: MooringLineVote.sol line 51; Solidity 0.8.24 transfer semantics)
INFERENCE: A payout to a contract roper can fail and revert the whole collectPayout call, stranding that user's claim even though taken is already set. (source: MooringLineVote.sol line 51)
UNKNOWN: Whether any roper is a contract with a problematic receive/fallback cannot be established without the recipient's runtime code. (source: MooringLineVote.sol line 51; recipient code not supplied)

### 6. Tracked linePot can diverge from actual ETH balance (source: MooringLineVote.sol lines 33-34, 47, 56-59)
OBSERVATION: linePot[monthId] is incremented by msg.value in seedPot() and read in collectPayout() and clearPot(); no function reads address(this).balance, and no receive/fallback exists to track direct ETH sent to the contract. (source: MooringLineVote.sol lines 33-34, 47, 56-59)
INFERENCE: The tracked pot may overstate or understate the contract's actual ETH; clearPot() could attempt to transfer more than the contract holds, and direct ETH sent to the contract has no recovery path. (source: MooringLineVote.sol lines 33-34, 47, 56-59)
UNKNOWN: Whether linePot[monthId] ever exceeds address(this).balance at execution time cannot be established without tracing all inflows and outflows. (source: MooringLineVote.sol lines 33-34, 47, 56-59; no balance trace supplied)

### 7. Repeated castBallot inflates ballotsTotal and shrinks other shares (source: MooringLineVote.sol lines 40-42)
OBSERVATION: castBallot() adds walkSeniority[msg.sender] to projectBallots[m][projectId] and ballotsTotal[m] on every call, with no cap and no once-per-month restriction. (source: MooringLineVote.sol lines 40-42)
INFERENCE: A single roper can vote repeatedly in the same month, inflating the denominator and reducing every other participant's due share. (source: MooringLineVote.sol lines 40-42)
UNKNOWN: Whether repeated voting materially changes outcomes depends on seniority values and participation, which were not supplied. (source: MooringLineVote.sol lines 40-42; no runtime data)

### 8. HarbourClerk can set arbitrary seniority (source: MooringLineVote.sol lines 25-27)
OBSERVATION: setSeniority() requires only msg.sender == harbourClerk and assigns walkSeniority[roper] = s with no bounds, decay, or rebalancing. (source: MooringLineVote.sol lines 25-27)
INFERENCE: The clerk can inflate a user's weight or freeze it at an advantageous value, directly changing payout shares. (source: MooringLineVote.sol lines 25-27)
UNKNOWN: Whether the clerk has abused this power cannot be established without off-chain authorization policy or call history. (source: MooringLineVote.sol lines 25-27; no governance record supplied)

### 9. Month boundaries are fixed 28-day intervals and unbounded monthIds (source: MooringLineVote.sol lines 5-6, 17-19)
OBSERVATION: MONTH = 28 days and activeMonth() = (block.timestamp - openedAt) / MONTH; callers may pass arbitrarily large monthId values to seedPot, castBallot, collectPayout, and clearPot. (source: MooringLineVote.sol lines 5-6, 17-19)
INFERENCE: Boundaries may not align with calendar months, and far-future monthIds address unbounded mapping slots without rejection. (source: MooringLineVote.sol lines 5-6, 17-19)
UNKNOWN: Whether block.timestamp manipulation or off-chain schedule misalignment causes material harm cannot be established without chain and schedule context. (source: MooringLineVote.sol lines 5-6, 17-19; no chain data)

### 10. Rounding dust is never redistributed (source: MooringLineVote.sol lines 47-49)
OBSERVATION: collectPayout() uses integer division, truncating (linePot * seniority) / ballotsTotal; the remainder stays in linePot[monthId] and is never redistributed. (source: MooringLineVote.sol lines 47-49)
INFERENCE: Per-month rounding dust accumulates in the tracked pot and is effectively lost to participants unless cleared by the clerk. (source: MooringLineVote.sol lines 47-49)
UNKNOWN: The aggregate dust across months and whether it is economically significant cannot be established without participation data. (source: MooringLineVote.sol lines 47-49; no runtime data)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## What could not be checked
No function reads address(this).balance, so solvency of linePot versus actual ETH could not be verified. No recipient or sink runtime code was supplied, so transfer() gas-limit failures and reentrancy impact could not be confirmed. No deployment, call trace, or off-chain schedule was supplied, so month-boundary harm, clerk abuse, and repeated-voting impact remain unproven. No reviewed runtime proof record matches the supplied source, so no exploit is reported as established.

## Minimal fixes (defensive, not findings)
- Guard collectPayout with require(ballotsTotal[monthId] > 0, "no ballots").
- Restrict clearPot to post-month completion or require a second authorization, and whitelist or cap the sink.
- Replace transfer() with call{value:}() and handle the return value, or use pull-payment.
- Add a reentrancy guard to collectPayout and clearPot.
- Cap castBallot to one ballot per address per month.
- Add bounds to setSeniority and expose address(this).balance for solvency checks.