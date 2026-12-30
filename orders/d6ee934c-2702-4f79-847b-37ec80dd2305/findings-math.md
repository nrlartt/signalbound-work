# Math findings

## findings

OBSERVATION: `finish()` computes `uint256 keeperCut = best / bidders.length;` (source: FrescoPitchAuction.sol, line 46).
INFERENCE: If `finish()` is called when `bidders.length == 0`, this division reverts under Solidity 0.8 checked arithmetic. (source: FrescoPitchAuction.sol, line 46)
OBSERVATION: `finish()` computes `uint256 royal = best * royaltyShare / 100;` using integer division. (source: FrescoPitchAuction.sol, line 45)
INFERENCE: Both `royal` and `keeperCut` truncate toward zero, so their sum can be less than `best` and leave an unallocated remainder in the contract. (source: FrescoPitchAuction.sol, lines 45-47)
OBSERVATION: `setRoyalty(uint256 percent)` assigns `royaltyShare = percent` with no upper bound. (source: FrescoPitchAuction.sol, lines 37-40)
INFERENCE: A `royaltyShare` greater than 100 can make `best * royaltyShare` exceed `best`, and `best - royal - keeperCut` can underflow and revert. (source: FrescoPitchAuction.sol, lines 39, 45, 47)
OBSERVATION: `offer()` requires `msg.value > best` before updating `best = msg.value`. (source: FrescoPitchAuction.sol, lines 22, 25)
INFERENCE: The comparison and assignment use checked uint256 arithmetic, so no wraparound is implied by the absence of a manual guard. (source: FrescoPitchAuction.sol, lines 22, 25)
OBSERVATION: `offer()` computes `biddingEnds - block.timestamp` only after requiring `block.timestamp <= biddingEnds`. (source: FrescoPitchAuction.sol, lines 21, 30)
INFERENCE: That subtraction cannot underflow on the observed path. (source: FrescoPitchAuction.sol, lines 21, 30)

## limits

UNKNOWN: Whether `finish()` can actually be reached with zero bidders in a deployed sequence was not established from this source alone. (source: FrescoPitchAuction.sol, lines 42-53)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
