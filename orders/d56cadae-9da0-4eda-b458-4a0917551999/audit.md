# DetectorBeamTimeAuction Audit

## Findings (worst first)

### 1. Unguarded fee-vault redirection
OBSERVATION: `updateFeeVault(address nextVault)` assigns `feeVault = nextVault` with no caller check. (source: supplied source, lines 20-22)
INFERENCE: Any caller can redirect the address that receives the settlement fee. (source: supplied source, lines 20-22 and 49-52)
UNKNOWN: Whether permissionless fee-vault updates are intended could not be established. (source: supplied source, lines 20-22; no design specification provided)

### 2. Chair-controlled sweep can move live bid funds
OBSERVATION: `sweepCavernFunds(address payable dest, uint256 amt)` requires `msg.sender == chair`, then transfers `amt` without checking `settled`, `auctionEnd`, `topBid`, or balance sufficiency. (source: supplied source, lines 40-44)
INFERENCE: The chair role can move contract balance, including funds associated with an active top bid, before settlement. (source: supplied source, lines 40-44)
UNKNOWN: Whether `chair` is trusted and whether sweep is intended as emergency recovery could not be established. (source: supplied source, lines 13-17 and 40-44; no role model provided)

### 3. Synchronous push refund can block higher bids
OBSERVATION: `placeBid()` updates `topBidder`, `topBid`, and `bonusPoints`, then calls `prev.call{value: prevAmt}("")` and requires success. (source: supplied source, lines 25-37)
INFERENCE: If the previous bidder rejects ETH, the refund revert can prevent a new higher bid from completing. (source: supplied source, lines 34-37)
UNKNOWN: No reviewed runtime proof confirms this lockout in deployment. (source: supplied source, lines 25-37; no execution trace provided)

### 4. Fee basis can diverge from swept balance
OBSERVATION: `finalizeAuction()` computes `fee = (topBid * 500) / 10_000` from recorded `topBid`, while `sweepCavernFunds()` can reduce balance without updating `topBid`. (source: supplied source, lines 31, 40-45, and 49-52)
INFERENCE: A pre-settlement sweep can leave insufficient balance for the fee transfer computed from `topBid`. (source: supplied source, lines 40-52)
UNKNOWN: Whether runtime state would actually leave insufficient balance could not be established. (source: supplied source, lines 40-53; no runtime trace provided)

### 5. Bonus points truncate below one ether
OBSERVATION: `bonusPoints[msg.sender] += (msg.value / 1 ether) * 100;` divides before multiplying. (source: supplied source, line 33)
INFERENCE: Bids below 1 ETH add zero bonus points under this formula. (source: supplied source, line 33)
UNKNOWN: Whether truncation to whole-ether units is intended business behavior could not be established. (source: supplied source, line 33; no specification or tests provided)

### 6. Settlement leaves non-fee bid amount unresolved
OBSERVATION: `finalizeAuction()` sends only `fee` to `feeVault`, sets `settled = true`, and exposes no withdrawal or prize-delivery function for `topBidder`. (source: supplied source, lines 46-52)
INFERENCE: After settlement, the non-fee portion of the winning bid remains in the contract under visible code paths. (source: supplied source, lines 7-11 and 46-52)
UNKNOWN: Whether `topBid` is intended to be retained, paid to chair, delivered off-chain, or claimed by the winner could not be established. (source: supplied source; no specification or operational documentation provided)

## What could not be checked
OBSERVATION: No reviewed runtime proof matches the supplied source. (source: supplied brief)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Gas behavior, deployed compiler settings, and on-chain execution traces were not checked because only source was reviewed. (source: supplied brief and supplied source only)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)