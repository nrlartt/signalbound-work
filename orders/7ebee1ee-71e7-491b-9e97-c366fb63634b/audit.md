# HorseShares merged audit

## Summary

This step merged the four specialist notes (math, permissions, economics, control) into one ranked report, reproducing their sourced observations and inferences and adding the required limitation line. It did not create the four specialist notes; they were supplied as prior work.

## Findings ranked worst first

### 1. Critical — Reentrancy in redeem() pays before zeroing shares

OBSERVATION: `redeem()` computes `amount = offer * shares[msg.sender] / TOTAL_SHARES`, executes `msg.sender.call{value: amount}("")`, requires success, and only then sets `shares[msg.sender] = 0`. (source: HorseShares.sol lines 72-75)

INFERENCE: A receiving contract can re-enter `redeem()` while its share balance is still non-zero and draw a second slice from the contract's whole balance before `soldOut` changes. (source: HorseShares.sol lines 72-75)

INFERENCE: Because payment precedes state update and there is no reentrancy guard or per-holder redeemed flag, a re-entrant receiver can claim funds intended for other holders before their own `redeem()` runs. (source: HorseShares.sol lines 72-75)

Fix: Zero `shares[msg.sender]` and record the payout before the external call, or use a reentrancy guard / escrow.

UNKNOWN: Whether a re-entrant second payout actually succeeds depends on the receiver contract's fallback behavior, gas, and the contract's ETH balance at runtime, none of which is in the source. (source: HorseShares.sol lines 72-75; no receiver contract or runtime state supplied)

### 2. High — Vote double-counting via transfer and accepted-carry-over

OBSERVATION: `accept()` sets `accepted[msg.sender] = true` and adds `shares[msg.sender]` to `acceptedShares`; `transfer()` moves shares between addresses with no lock or snapshot; `makeOffer()` and `cancelOffer()` do not reset `acceptedShares` or any `accepted[]` entry. (source: HorseShares.sol lines 42-45, 27-29, 36-46, 62-65)

INFERENCE: The same shares can be accepted at one address, transferred to a fresh address, and accepted again, inflating `acceptedShares` above the shares actually held. (source: HorseShares.sol lines 42-45 and 27-29)

INFERENCE: Acceptances made for an earlier, lower offer persist and still count toward the `finalize()` threshold for a later offer. (source: HorseShares.sol lines 15, 36-46, 57)

Fix: Reset `acceptedShares` and `accepted[]` on each new offer, and bind acceptance to the current offer so transferred shares cannot be double-counted.

UNKNOWN: Whether an attacker can execute this transfer-then-reaccept path end to end depends on off-chain caller behavior not supplied in the source. (source: HorseShares.sol lines 27-29, 42-45; no caller context provided)

### 3. High — cancelOffer() after soldOut zeroes the offer while holders still redeem

OBSERVATION: `cancelOffer()` has no `soldOut` check; it requires only `msg.sender == bidder || msg.sender == curator`, then refunds `offer` to `bidder` and clears `offer` and `bidder`. `redeem()` reads the live `offer` variable and computes `offer * shares[msg.sender] / TOTAL_SHARES`. (source: HorseShares.sol lines 62-65, 72-74)

INFERENCE: If `cancelOffer()` runs after `finalize()` sets `soldOut = true`, `offer` becomes 0 and every later `redeem()` pays 0, while holders have no way to un-accept or recover their votes. (source: HorseShares.sol lines 51, 62-65, 72-74)

Fix: Add `require(!soldOut, "sold")` to `cancelOffer()`, or snapshot the sale price at finalize and redeem against the snapshot.

UNKNOWN: Whether `cancelOffer()` is actually called after `finalize()` in any deployment cannot be established from source alone. (source: HorseShares.sol lines 51, 62-65; no deployment trace supplied)

### 4. Medium — Constructor supply invariant not enforced

OBSERVATION: The constructor loops `shares[holders[i]] += amounts[i]` without checking that `amounts.length == holders.length` or that the amounts sum to `TOTAL_SHARES`. `finalize()` compares `acceptedShares * 10000 >= TOTAL_SHARES * ACCEPT_BPS` against the constant, and `redeem()` divides by the same constant. (source: HorseShares.sol lines 35-39, 60-61, 72)

INFERENCE: If the constructor allocates less than 1000 shares, the sale can finalize with fewer than half of the actually issued shares; if it allocates more, the threshold may never be met or redemptions may overpay relative to real ownership. (source: HorseShares.sol lines 35-39, 60-61, 72)

Fix: Validate array lengths and require the sum of amounts to equal `TOTAL_SHARES`, or track real total supply and use it in `finalize()` and `redeem()`.

UNKNOWN: The deployed constructor arguments are not supplied, so whether the supply invariant holds in any real deployment cannot be established. (source: HorseShares.sol lines 35-39; constructor arguments not supplied)

### 5. Medium — Refund with transfer() blocks new offers and cancelOffer()

OBSERVATION: `makeOffer()` executes `payable(bidder).transfer(offer)` before recording the new bidder, and `cancelOffer()` refunds the current bidder with `transfer` before zeroing state. (source: HorseShares.sol lines 40-41, 63-65)

INFERENCE: A prior bidder whose receive path reverts or needs more than the 2300-gas stipend makes the refund revert, reverting the whole new offer in `makeOffer()` or the cancellation in `cancelOffer()`. (source: HorseShares.sol lines 40-41, 63-65)

Fix: Use a pull-payment pattern or `call{value: ...}` with proper gas forwarding instead of `transfer`.

UNKNOWN: Whether any such reverting bidder address exists cannot be established from the source. (source: HorseShares.sol lines 40-41, 63-65; no bidder addresses supplied)

### 6. Low — Timing gaps: finalize after offerEnds, zero-share accept, indefinite offer extension

OBSERVATION: `finalize()` has no check on `block.timestamp` against `offerEnds`, no check that `bidder` is non-zero, and no check that `soldOut` is still false. `accept()` requires only `block.timestamp < offerEnds` and `!accepted[msg.sender]`, with no minimum-shares check. Each `makeOffer()` resets `offerEnds = block.timestamp + 3 days`. (source: HorseShares.sol lines 60-61, 42-45, 53)

INFERENCE: `finalize()` can set `soldOut` for an offer whose window has closed, and a zero-share holder can consume its `accepted` flag, later blocking acceptance after receiving shares by transfer. Offers can be extended indefinitely by higher bids. (source: HorseShares.sol lines 60-61, 42-45, 53)

Fix: Require `block.timestamp < offerEnds` and `bidder != address(0)` in `finalize()`, guard against repeated finalization, and require `shares[msg.sender] > 0` in `accept()`.

UNKNOWN: Whether these timing paths cause holder loss depends on the offer amounts and share distribution, which are not in the source. (source: HorseShares.sol lines 42-45, 53, 60-61; no deployment state supplied)

## What could not be checked

UNKNOWN: No end-to-end exploit trace or reviewed proof record matches the supplied source, so no drain, theft, or wraparound is established; every impact above is a source-reading hypothesis. (source: supplied source and limited proof catalogue; no independent PoC)

UNKNOWN: The contract's actual ETH balance at any moment is not in the source, so how much any reentrancy or refund path could move cannot be determined. (source: HorseShares.sol lines 72-75, 62-65; no runtime state available)

UNKNOWN: Whether any holder contract re-enters `redeem()` or `cancelOffer()` during an ETH transfer cannot be checked because no receiver or holder contract source was supplied. (source: HorseShares.sol lines 72-75, 62-65; no external contract files provided)

UNKNOWN: Whether the constructor was called with amounts summing to exactly 1000 cannot be established from the source alone; no deployment arguments are supplied. (source: HorseShares.sol constructor lines 35-39)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)