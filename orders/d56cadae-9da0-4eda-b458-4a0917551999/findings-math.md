# Arithmetic & Accounting Findings

## findings

OBSERVATION: `bonusPoints[msg.sender] += (msg.value / 1 ether) * 100;` divides `msg.value` by `1 ether` before multiplying by `100`, so integer division truncates any remainder below 1 ether. (source: supplied source, line 33)
INFERENCE: For bids smaller than 1 ether, the computed bonus increment is zero, meaning the recorded bonus points do not reflect fractional-ether bid amounts even though the full `msg.value` is accepted and stored as `topBid`. (source: supplied source, lines 27-33)

OBSERVATION: `topBid` is set directly from `msg.value` in `placeBid()`, and `finalizeAuction()` computes the fee as `uint256 fee = (topBid * 500) / 10_000;` using `topBid` rather than `address(this).balance`. (source: supplied source, lines 31 and 50)
OBSERVATION: `sweepCavernFunds()` transfers `amt` ETH from the contract via `dest.call{value: amt}("")` and does not update `topBid`, `topBidder`, `bonusPoints`, or `settled`. (source: supplied source, lines 41-45)
INFERENCE: Because the fee is derived from recorded `topBid` while `sweepCavernFunds()` can reduce contract balance without adjusting accounting state, the recorded fee basis and actual available balance can diverge. (source: supplied source, lines 31, 41-45, and 50-52)

OBSERVATION: The only division operations in the supplied source use constant denominators `1 ether` and `10_000`; no division by a variable or user-controlled denominator is present. (source: supplied source, lines 33 and 50)
OBSERVATION: The contract uses Solidity `^0.8.24`, and the multiplication `topBid * 500` in fee calculation is not inside an `unchecked` block, so checked arithmetic applies. (source: supplied source, lines 2 and 50)

## limits

UNKNOWN: Whether truncating bonus points to whole-ether units is intended business behavior or an accounting defect could not be established from the supplied source alone. (source: supplied source, line 33; no specification or tests provided)
UNKNOWN: Whether any deployment or operational flow would leave insufficient balance for the fee transfer computed from `topBid` could not be established without runtime state or execution evidence. (source: supplied source, lines 41-53; no runtime trace provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
