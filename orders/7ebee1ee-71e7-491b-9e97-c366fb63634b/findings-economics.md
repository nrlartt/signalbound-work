# findings-economics.md

## findings

OBSERVATION: redeem() computes amount from offer and shares[msg.sender], sends it with a low-level call at line 65, requires success at line 66, and only then sets shares[msg.sender] = 0 at line 67. (source: supplied brief listing, lines 62-69)

OBSERVATION: redeem() has no reentrancy guard and no per-holder redeemed flag. A holder's share balance is the only thing that changes between the send and the zeroing. (source: supplied brief listing, lines 62-69)

INFERENCE: The listing shows call-before-update ordering in redeem(), which is a defensive weakness. Whether a re-entered redeem() could pay a holder more than one slice depends on the contract's ETH balance and on a receiver contract's behaviour, and neither is in the source. (source: supplied brief listing, lines 64-67)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: cancelOffer() has no soldOut check. It requires only msg.sender == bidder or msg.sender == curator, then calls payable(bidder).transfer(offer) and sets offer = 0 and bidder = address(0). (source: supplied brief listing, lines 71-76)

OBSERVATION: redeem() reads the storage variable offer at line 64, and makeOffer() cannot run once soldOut is true. (source: supplied brief listing, lines 37 and 64)

INFERENCE: If cancelOffer() runs after finalize() has set soldOut, offer becomes 0. Any later redeem() then computes 0 * shares / TOTAL_SHARES = 0, because redeem() reads the live offer variable and nothing snapshots the sale price. The bidder, who is also an authorised caller, receives the refund. (source: supplied brief listing, lines 58, 64, 71-75)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: makeOffer() refunds the previous bidder with payable(bidder).transfer(offer) before the new bidder is recorded. (source: supplied brief listing, lines 39-43)

OBSERVATION: cancelOffer() also refunds with transfer to the current bidder. (source: supplied brief listing, line 73)

INFERENCE: A bidder address whose receive path reverts, or needs more than the 2300-gas stipend, would make the refund in makeOffer() revert, and with it the whole new offer. The same bidder's refund in cancelOffer() would revert too. The listing does not show whether any such bidder exists. (source: supplied brief listing, lines 40 and 73)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: accept() adds shares[msg.sender] to acceptedShares and sets accepted[msg.sender] = true. The flag is per address, and transfer() has no lock or snapshot. (source: supplied brief listing, lines 31-34 and 48-53)

OBSERVATION: makeOffer() writes bidder, offer and offerEnds but does not reset acceptedShares or any accepted[] entry. cancelOffer() does not reset them either. (source: supplied brief listing, lines 36-46 and 71-76)

INFERENCE: By the source arithmetic, shares can be accepted at one address, moved by transfer() to a fresh address, and accepted again. This makes acceptedShares exceed the shares actually held. (source: supplied brief listing, lines 31-34 and 48-53)

INFERENCE: Because acceptedShares persists across offers, acceptances made for an earlier, lower offer still count toward the line 57 threshold for a later offer. (source: supplied brief listing, lines 15, 36-46 and 57)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: The constructor loops over holders.length and indexes amounts[i]. It does not check that amounts.length equals holders.length, and it does not check that the amounts sum to TOTAL_SHARES. (source: supplied brief listing, lines 24-29)

OBSERVATION: finalize() compares acceptedShares * 10000 against the constant TOTAL_SHARES * ACCEPT_BPS, not against a stored total supply. (source: supplied brief listing, lines 6-7 and 57)

INFERENCE: If the constructor amounts sum to less than 1000, the line 57 threshold can only be reached by acceptedShares counted above real supply, for example through the re-accept path. If they sum to more than 1000, the threshold can be met with less than half of the real supply. redeem() divides by the constant 1000, so total payouts could then exceed offer. (source: supplied brief listing, lines 6, 27, 57 and 64)

INFERENCE: In Solidity 0.8.24 an amounts array shorter than holders causes an index-out-of-bounds revert in the constructor, so deployment would fail. A longer amounts array has its extra entries ignored silently. (source: supplied brief listing, lines 2 and 24-29)

UNKNOWN: The deployed holder and amount arrays are not in the source, so whether the supply invariant holds in any real deployment is not established. (source: supplied brief listing, lines 24-29; constructor arguments not supplied)

OBSERVATION: finalize() requires only the vote threshold. It has no check on block.timestamp against offerEnds, none that bidder is non-zero, and none that soldOut is still false. (source: supplied brief listing, lines 56-60)

OBSERVATION: Each makeOffer() sets offerEnds to block.timestamp + 3 days, so every higher offer reopens the accept window. (source: supplied brief listing, lines 38 and 44)

INFERENCE: Because of the acceptedShares carry-over, finalize() can set soldOut for whatever offer is currently stored, including one whose window has closed. Whether that harms holders depends on the amounts involved, which are not in the source. (source: supplied brief listing, lines 44, 49 and 56-60)

OBSERVATION: accept() has no minimum-shares check. An address holding zero shares can call it, add 0 to acceptedShares, and set its accepted flag to true. (source: supplied brief listing, lines 48-53)

INFERENCE: A zero-share caller adds no votes at that moment. The flag stays set, so if that address later receives shares by transfer() it cannot accept with them. (source: supplied brief listing, lines 31-34 and 50-52)

OBSERVATION: The curator is set once in the constructor at line 25, and no function changes it. (source: supplied brief listing, lines 10 and 25)

OBSERVATION: The curator's only coded power is cancelOffer(), which sends the stored offer to the stored bidder and not to the curator. Nothing in the listing lets the curator withdraw ETH to itself or change shares. (source: supplied brief listing, lines 71-76)

INFERENCE: From the source alone, the curator can cancel any live offer and refund its bidder, but it has no coded route to take holder funds. This is not a proof that holders cannot lose money by other paths. (source: supplied brief listing, lines 71-76)

OBSERVATION: transfer() uses checked arithmetic under pragma 0.8.24. An amount above the sender's balance makes shares[msg.sender] -= amount revert. (source: supplied brief listing, lines 2 and 31-34)

OBSERVATION: finalize() can be called repeatedly. Each call re-sets soldOut = true and emits Sold again, with no other state change. (source: supplied brief listing, lines 56-60)

## limits

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

UNKNOWN: No reviewed runtime proof record matches the supplied source, so no AUDIT_EVIDENCE record can be copied and every impact above is a source-reading hypothesis. (source: supplied brief, semantic evidence policy; no proof record was supplied)

UNKNOWN: The contract's actual ETH balance at any moment is not in the source, so how much any reentrancy or refund path could move is not established. (source: supplied brief listing, lines 62-76; no deployment state supplied)

UNKNOWN: Vote counting, timing and curator authority were read only for their money consequences. The detailed call traces for those lanes belong to other specialists. (source: supplied brief, lanes 1, 4 and 5)

UNKNOWN: The panel could not decide whether any single listed weakness is exploitable end to end, because no executable trace or reviewed proof record was available. (source: supplied brief listing, lines 1-77; no proof catalogue match)
