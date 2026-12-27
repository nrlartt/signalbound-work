# findings-economics.md

## findings

### 1. Chair-controlled balance sweep can remove funds needed for settlement (unverified economic-loss hypothesis)
OBSERVATION: `sweepCavernFunds(address payable dest, uint256 amt)` requires `msg.sender == chair`, then executes `(bool ok, ) = dest.call{value: amt}("")` and requires `ok`; it does not check `settled`, `auctionEnd`, `topBid`, or whether `amt` corresponds to non-bid funds. (source: DetectorBeamTimeAuction.sol, lines 42-47)
OBSERVATION: `finalizeAuction()` requires `block.timestamp >= auctionEnd && !settled`, sets `settled = true`, computes `fee = (topBid * 500) / 10_000`, and sends `fee` to `feeVault` via `call{value: fee}("")` requiring success. (source: DetectorBeamTimeAuction.sol, lines 49-55)
INFERENCE: Because `sweepCavernFunds` can transfer contract balance before settlement and `finalizeAuction` later requires a successful fee transfer of `fee` computed from `topBid` (not current balance), a pre-settlement sweep is an unverified hypothesis for causing `finalizeAuction` fee transfer to fail when remaining balance is insufficient; no reviewed runtime proof record confirms this outcome. (source: DetectorBeamTimeAuction.sol, lines 42-55)

### 2. Fee recipient is mutable without access control
OBSERVATION: `updateFeeVault(address nextVault)` is `external` and assigns `feeVault = nextVault` with no caller check. (source: DetectorBeamTimeAuction.sol, lines 20-23)
OBSERVATION: `finalizeAuction()` sends the computed fee to `feeVault`. (source: DetectorBeamTimeAuction.sol, lines 49-55)
INFERENCE: Any account can change `feeVault`, which changes where the settlement fee is sent if `finalizeAuction` succeeds; this is an unverified economic-redirection hypothesis without a reviewed runtime proof record. (source: DetectorBeamTimeAuction.sol, lines 20-23, 49-55)

### 3. Settlement transfers only the fee and leaves winner economics undefined
OBSERVATION: `finalizeAuction()` computes `fee` as `(topBid * 500) / 10_000`, sends only `fee` to `feeVault`, sets `settled = true`, and performs no transfer to `topBidder` or `chair` for the remaining bid amount. (source: DetectorBeamTimeAuction.sol, lines 49-55)
OBSERVATION: The contract stores `topBidder` and `topBid` but exposes no withdrawal or prize-delivery function for the winning bid. (source: DetectorBeamTimeAuction.sol, lines 7-11, 49-55)
INFERENCE: After settlement, the non-fee portion of the winning bid remains in the contract balance under the visible code paths, creating an unresolved economic outcome for the winner and retained funds. (source: DetectorBeamTimeAuction.sol, lines 7-11, 42-55)

### 4. Push refund couples new bids to previous bidder behavior
OBSERVATION: `placeBid()` requires `block.timestamp < auctionEnd` and `msg.value > topBid`, updates `topBidder` and `topBid`, increments `bonusPoints[msg.sender]`, then refunds the previous bidder with `prev.call{value: prevAmt}("")` and `require(ok, "refund failed")`. (source: DetectorBeamTimeAuction.sol, lines 25-40)
OBSERVATION: The refund is a synchronous external call before `placeBid()` completes. (source: DetectorBeamTimeAuction.sol, lines 36-39)
INFERENCE: If a previous bidder address rejects ETH, the refund require can revert the new bid transaction; this is an unverified liveness/economic-loss hypothesis for later bidders and auction progression, not a proven exploit in this review. (source: DetectorBeamTimeAuction.sol, lines 25-40)

### 5. Bonus points use integer division that truncates small bids
OBSERVATION: `placeBid()` adds bonus points with `bonusPoints[msg.sender] += (msg.value / 1 ether) * 100;`. (source: DetectorBeamTimeAuction.sol, lines 34-35)
OBSERVATION: Solidity 0.8 integer division truncates fractional results; there is no `unchecked` block around this expression. (source: DetectorBeamTimeAuction.sol, lines 2, 34-35)
INFERENCE: Bids below 1 ETH produce zero added bonus points by this formula, while bids of 1 ETH or more add points in whole-ether units; this is an economic precision/rounding property visible in code. (source: DetectorBeamTimeAuction.sol, lines 34-35)

## limits
UNKNOWN: Whether `topBid` is intended to be retained by the contract, paid to `chair`, delivered as beam time value off-chain, or refunded/claimed by the winner cannot be established. (source: supplied Solidity source; no specification or deployment/operational documentation provided)
UNKNOWN: Whether `chair` and `feeVault` are trusted operator roles and whether `sweepCavernFunds` is intended as emergency recovery or custodial withdrawal cannot be established. (source: supplied Solidity source; no role model or governance documentation provided)
UNKNOWN: No reviewed runtime proof record was provided for this exact source, so no drain, takeover, lockout, or settlement-failure scenario is proven here. (source: supplied source and task-provided proof-catalogue statement: "No reviewed runtime proof matches the supplied source.")
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
