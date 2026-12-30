# Economics findings

## findings

OBSERVATION: `offer()` adds the previous leader's `best` to `refundable[leader]` when a new higher bid arrives. (source: FrescoPitchAuction.sol, lines 23-25)
INFERENCE: Previous leaders' funds remain in the contract as refund liabilities rather than being returned immediately. (source: FrescoPitchAuction.sol, lines 23-25)
OBSERVATION: `finish()` computes `keeperCut = best / bidders.length`. (source: FrescoPitchAuction.sol, line 46)
OBSERVATION: `finish()` sends `best - royal - keeperCut` to the curator and adds `royal` to `refundable[leader]`, but does not add `keeperCut` to any bidder's refundable balance. (source: FrescoPitchAuction.sol, lines 47 and 52)
INFERENCE: The `keeperCut` amount is subtracted from the curator payment but is not assigned to any participant, leaving it unallocated in the contract. (source: FrescoPitchAuction.sol, lines 46-52)
OBSERVATION: `finish()` performs `best / bidders.length` without checking that `bidders.length` is nonzero. (source: FrescoPitchAuction.sol, line 46)
INFERENCE: If no bidder joined, `finish()` reverts due to division by zero, so an auction with no bids cannot be finished through this function. (source: FrescoPitchAuction.sol, lines 42-53)
OBSERVATION: `setRoyalty()` allows the curator to set `royaltyShare` to any `uint256` value. (source: FrescoPitchAuction.sol, lines 37-40)
OBSERVATION: `finish()` computes `royal = best * royaltyShare / 100` and then sends `best - royal - keeperCut`. (source: FrescoPitchAuction.sol, lines 45-47)
INFERENCE: A royalty share large enough to make `royal` exceed `best - keeperCut` causes the subtraction in the curator payment to underflow and revert under Solidity 0.8 checked arithmetic. (source: FrescoPitchAuction.sol, lines 45-47)
OBSERVATION: `finish()` contains `refundable[bidders[i]] += 0;` in a loop over all bidders. (source: FrescoPitchAuction.sol, lines 49-51)
INFERENCE: That loop does not change any refundable balance and has no economic effect. (source: FrescoPitchAuction.sol, lines 49-51)
OBSERVATION: `takeBack()` sends `refundable[msg.sender]` to the caller and then sets the balance to zero. (source: FrescoPitchAuction.sol, lines 55-60)
INFERENCE: A caller can withdraw only their own recorded refundable balance, so public withdrawal of one's own balance is not by itself a missing authorization issue. (source: FrescoPitchAuction.sol, lines 55-60)

## limits

UNKNOWN: Whether the contract remains solvent under reentrant or adversarial withdrawal sequences could not be established from this angle. (source: FrescoPitchAuction.sol, lines 55-60; no runtime execution or proof was available)
UNKNOWN: Whether `keeperCut` is intended to be retained, distributed, or refunded could not be established from the supplied source. (source: FrescoPitchAuction.sol, lines 46-52; no specification beyond the contract)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
