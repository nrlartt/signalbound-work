# Audit: FrescoPitchAuction

## Findings (worst first)

### 1. Unrestricted curator handover
OBSERVATION: `handOver(address next)` is external and assigns `curator = next` with no caller or role check. (source: FrescoPitchAuction.sol, lines 33-35)
OBSERVATION: `setRoyalty` checks `msg.sender == curator`, and `finish` sends `best - royal - keeperCut` to `payable(curator)`. (source: FrescoPitchAuction.sol, lines 38-41, 48)
INFERENCE: Any caller can change the `curator` address used by the curator check and the curator payment path. (source: FrescoPitchAuction.sol, lines 33-35, 38-41, 48)

### 2. Royalty has no bounds and can make finish revert
OBSERVATION: `setRoyalty(uint256 percent)` sets `royaltyShare = percent` with no upper bound. (source: FrescoPitchAuction.sol, lines 38-41)
OBSERVATION: `finish()` computes `royal = best * royaltyShare / 100` and sends `best - royal - keeperCut`. (source: FrescoPitchAuction.sol, lines 46-48)
INFERENCE: If `royal + keeperCut` exceeds `best`, the subtraction in the curator payment reverts under Solidity 0.8 checked arithmetic, blocking this `finish` path. (source: FrescoPitchAuction.sol, lines 40, 46-48)

### 3. Withdrawal clears balance after external call
OBSERVATION: `takeBack()` reads `refundable[msg.sender]`, calls `msg.sender.call{value: amount}("")`, requires success, then sets `refundable[msg.sender] = 0`. (source: FrescoPitchAuction.sol, lines 56-61)
INFERENCE: The refundable balance is cleared after the external call, so this function does not follow check-effects-interactions ordering for that balance. (source: FrescoPitchAuction.sol, lines 56-61)

### 4. Finish divides by zero when no bidders and leaves keeperCut unassigned
OBSERVATION: `finish()` computes `keeperCut = best / bidders.length` with no check that `bidders.length` is nonzero. (source: FrescoPitchAuction.sol, line 47)
OBSERVATION: `finish()` sends `best - royal - keeperCut` to the curator and credits `refundable[leader] += royal`, but no code credits `keeperCut` to any participant. (source: FrescoPitchAuction.sol, lines 48, 53)
INFERENCE: When `bidders.length` is zero, the division reverts under Solidity 0.8 arithmetic, blocking this `finish` path. (source: FrescoPitchAuction.sol, lines 43-54)
INFERENCE: The `keeperCut` amount is deducted from the curator payment but not assigned to any recorded balance in the shown code. (source: FrescoPitchAuction.sol, lines 47-53)

### 5. Finish is permissionless
OBSERVATION: `finish()` is external and requires only `!finished && block.timestamp > biddingEnds`. (source: FrescoPitchAuction.sol, lines 42-44)
INFERENCE: Any caller can trigger finalization after the bidding period ends, subject to the function's checks. (source: FrescoPitchAuction.sol, lines 42-54)
UNKNOWN: Whether permissionless finalization is intended could not be established from the supplied source alone. (source: FrescoPitchAuction.sol, full contract; no specification provided)

### 6. Finish loops over unbounded bidder list
OBSERVATION: `finish()` loops `for (uint256 i = 0; i < bidders.length; i++) { refundable[bidders[i]] += 0; }`. (source: FrescoPitchAuction.sol, lines 50-52)
OBSERVATION: `bidders` grows when a new address offers (`!joined[msg.sender]`). (source: FrescoPitchAuction.sol, lines 27-30)
INFERENCE: The loop cost grows with unique bidder count and the loop body makes no balance change. (source: FrescoPitchAuction.sol, lines 27-30, 50-52)

## Limits
UNKNOWN: No reviewed runtime proof matches the supplied source; no compilation, deployment, execution, or test was performed in this review. (source: task instructions; supplied brief)
UNKNOWN: The intended authorization model, keeperCut destination, and economic specification could not be established from code alone. (source: FrescoPitchAuction.sol, full contract; no specification/comments provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
