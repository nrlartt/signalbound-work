# Independent Security Review: AuctionHouseMini.sol

## Scope
OBSERVATION: Reviewed the supplied Solidity 0.8.24 source for `AuctionHouseMini` (constructor, `bid`, `finalize`, `setFeeBps`) as provided in the brief. (source: AuctionHouseMini.sol, lines 1-39)
OBSERVATION: No reviewed runtime proof matches the supplied source. (source: task evidence policy; no matching reviewed proof record supplied)
UNKNOWN: No compilation, execution, deployment, or test was performed. (source: read-only source review only)

## Findings (ranked worst first)

### 1. Unrestricted fee configuration (access control/accounting)
OBSERVATION: `setFeeBps(uint256 newBps)` is external, has no access control, and assigns `feeBps = newBps` with no upper bound. (source: AuctionHouseMini.sol, lines 36-38)
OBSERVATION: `finalize` computes `fee = (highestBid * feeBps) / 10000` and pays `highestBid - fee` to `seller`. (source: AuctionHouseMini.sol, lines 30-31)
INFERENCE: Any caller can set `feeBps > 10000`; under Solidity 0.8.24 checked arithmetic, `highestBid - fee` would revert on underflow (not wrap), making finalization unavailable for that state. (source: AuctionHouseMini.sol, lines 30-31, 36-38)
INFERENCE: Severity High. Why it matters: seller proceeds or finalization outcome can be altered by any caller; this is a source-based hypothesis, not a proven exploit. Remediation: restrict to seller and require `newBps <= 10000`. (source: AuctionHouseMini.sol, lines 30-31, 36-38)

### 2. Finalize missing single-finalization guard and state update after external call
OBSERVATION: `finalize` requires `block.timestamp >= endTime` but does not require `!finalized`. (source: AuctionHouseMini.sol, lines 28-29)
OBSERVATION: `finalize` performs `payable(seller).call{value: highestBid - fee}("")` before setting `finalized = true`. (source: AuctionHouseMini.sol, lines 31-33)
INFERENCE: A seller contract could reenter `finalize` before `finalized` is set; repeated payout depends on contract balance and execution path and is not established by a reviewed proof record. (source: AuctionHouseMini.sol, lines 28-34)
INFERENCE: Severity High. Why it matters: missing guard and post-call state update create a reentrancy/duplicate-finalization risk hypothesis. Remediation: add `require(!finalized)`, set `finalized = true` before the external call, and consider pull payment. (source: AuctionHouseMini.sol, lines 28-34)

### 3. Bid refunds previous bidder before state update (reentrancy/ordering)
OBSERVATION: In `bid`, when `highestBidder != address(0)`, the contract calls `payable(highestBidder).call{value: highestBid}("")` and requires success before updating `highestBidder` and `highestBid`. (source: AuctionHouseMini.sol, lines 20-25)
INFERENCE: The external call occurs before state updates, so checks-effects-interactions is not followed; any reentrancy impact is an unresolved hypothesis without a reviewed proof record. (source: AuctionHouseMini.sol, lines 17-26)
INFERENCE: Severity Medium. Why it matters: refund callback control could affect bid flow. Remediation: update state before refund or use pull withdrawals. (source: AuctionHouseMini.sol, lines 17-26)

### 4. Push refund failure can block new bids (DoS)
OBSERVATION: `bid` reverts with `"refund fail"` if the external refund call returns `ok == false`. (source: AuctionHouseMini.sol, lines 20-22)
INFERENCE: A previous highest bidder whose receive/fallback reverts could prevent replacement bids, a push-payment DoS hypothesis. (source: AuctionHouseMini.sol, lines 17-25)
INFERENCE: Severity Medium. Why it matters: bidding availability may depend on a prior bidder's receiver behavior. Remediation: record pending refunds and let users withdraw. (source: AuctionHouseMini.sol, lines 17-25)

### 5. Seller payout push payment can block finalization (DoS)
OBSERVATION: `finalize` sends ETH to `seller` via external call and reverts with `"seller fail"` on failure. (source: AuctionHouseMini.sol, lines 31-32)
INFERENCE: If the seller address cannot accept ETH, finalization cannot complete through this function; funds would remain in the contract until another path exists (none observed). (source: AuctionHouseMini.sol, lines 28-34)
INFERENCE: Severity Medium. Why it matters: end-of-auction settlement depends on seller receiver behavior. Remediation: use pull withdrawal for seller proceeds. (source: AuctionHouseMini.sol, lines 28-34)

## What could not be checked
UNKNOWN: Whether `seller` or bidders are EOAs or contracts, and their ETH-receiving behavior, is not established. (source: supplied source only; no deployment/runtime data)
UNKNOWN: Whether constructor inputs create undesired auction durations or timestamp edge cases in deployed environments is not established. (source: AuctionHouseMini.sol, lines 12-15; no deployment/runtime data)
UNKNOWN: Whether the contract holds other ETH balances affecting duplicate-finalization outcomes is not established. (source: AuctionHouseMini.sol, lines 28-34; no deployment/runtime state)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
