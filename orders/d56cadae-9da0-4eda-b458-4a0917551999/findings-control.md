# Control-Flow Shape Findings — DetectorBeamTimeAuction

## Findings

### 1. Push refund to previous bidder creates external-call revert choke point
OBSERVATION: `placeBid()` updates `topBidder`, `topBid`, and `bonusPoints` at DetectorBeamTimeAuction.sol L30-33, then performs an external call to the previous bidder at L35 (`prev.call{value: prevAmt}("")`) and reverts the entire transaction if it fails at L36 (`require(ok, "refund failed")`). (source: DetectorBeamTimeAuction.sol L25-38)
OBSERVATION: The external call at L35 forwards all available gas (no gas limit specified) to `prev`, which is an arbitrary address stored from a prior bidder. (source: DetectorBeamTimeAuction.sol L28, L35)
INFERENCE: Because the refund failure propagates as a revert (L36), any previous bidder address whose fallback/receive logic reverts or consumes gas in a way that causes failure will prevent `placeBid()` from completing for any new higher bidder; this is a control-flow liveness hazard observed from source ordering and revert propagation. (source: DetectorBeamTimeAuction.sol L34-38)
INFERENCE: The auction state (`topBidder`, `topBid`, `bonusPoints`) is written before the external call (L30-33 before L35), so the checks-effects-interactions ordering is followed for those state variables; a reentrant call from `prev` during the refund would observe the already-updated top bidder/bid. However, reentrancy into `placeBid()` would also require `msg.value > topBid` (L27) and `block.timestamp < auctionEnd` (L26), and no executable trace was reviewed to confirm a profitable reentrant path. (source: DetectorBeamTimeAuction.sol L26-27, L30-36)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 2. Finalization depends on external call to mutable fee vault after settlement flag
OBSERVATION: `finalizeAuction()` checks `block.timestamp >= auctionEnd && !settled` at L48, sets `settled = true` at L49, computes a fee at L50, then makes an external call to `feeVault` at L51 and reverts on failure at L52. (source: DetectorBeamTimeAuction.sol L47-53)
OBSERVATION: `feeVault` is a mutable address set in the constructor (L15) and updatable via `updateFeeVault()` (L20-22); the call at L51 forwards all available gas to that address. (source: DetectorBeamTimeAuction.sol L15, L20-22, L51)
INFERENCE: The `settled` flag is set before the external call (L49 before L51), which prevents reentrant re-entry into `finalizeAuction()` via the `!settled` guard; however, if the `feeVault` address reverts on receipt, the `require(ok)` at L52 reverts the whole finalization, leaving the auction unsettled from the caller's perspective. This is a control-flow dependency on an external address observed from source. (source: DetectorBeamTimeAuction.sol L48-52)
UNKNOWN: Whether `feeVault` can be set or forced to a reverting address in a real deployment context is not established from this shape-only review. (source: DetectorBeamTimeAuction.sol L20-22, L51; no deployment/runtime evidence)

### 3. Chair sweep performs unchecked-destination external call with no internal accounting update
OBSERVATION: `sweepCavernFunds()` restricts callers to `chair` (L42), then performs an external call sending `amt` to a caller-supplied `dest` at L43 and reverts on failure at L44; it does not update `topBid`, `topBidder`, `bonusPoints`, or `settled`. (source: DetectorBeamTimeAuction.sol L41-45)
INFERENCE: From a control-flow/shape perspective, this function is a direct value-transfer path controlled by `chair` with revert propagation on failure; it has no reentrancy guard and no state mutation before or after the call, but reentrant re-entry is constrained by the `msg.sender == chair` check (L42). Impact on solvency or authorization policy is outside this angle. (source: DetectorBeamTimeAuction.sol L41-45)
UNKNOWN: Whether a chair-controlled reentrant or malicious `dest` can produce harmful cross-function sequencing beyond the chair's own call context is not established. (source: DetectorBeamTimeAuction.sol L41-45; no executable trace)

## Limits
OBSERVATION: No loops (`for`, `while`, `do`) were found in the supplied contract source. (source: DetectorBeamTimeAuction.sol L1-54, full-text review)
OBSERVATION: No reviewed runtime proof matches the supplied source. (source: supplied brief: "No reviewed runtime proof matches the supplied source.")
UNKNOWN: Gas behavior, actual deployed compiler settings, and on-chain execution traces were not checked because only the supplied source was reviewed and no compilation, execution, or deployment was performed. (source: supplied brief and DetectorBeamTimeAuction.sol source only)
UNKNOWN: Economic/governance authorization intent (who should control `feeVault`/sweep), bidding-game liveness policy beyond observed revert propagation, and arithmetic/bonus-point accounting correctness were not assessed because they belong to other specialist angles. (source: supplied brief angle assignment; DetectorBeamTimeAuction.sol L20-22, L33, L41-45)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
