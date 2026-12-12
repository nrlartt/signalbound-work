# GroveCouncil Audit - Angle 4: Chair Power

## findings

OBSERVATION: `chairVeto` requires `msg.sender == chair` and sets `proposals[id].againstVotes = type(uint256).max`. (source: GroveCouncil.sol lines 64-66)

OBSERVATION: `chair` is assigned once in the constructor as `msg.sender` and never reassigned by any function. (source: GroveCouncil.sol lines 13-14)

OBSERVATION: `execute` requires `p.forVotes > p.againstVotes` before the external call. (source: GroveCouncil.sol line 52)

OBSERVATION: `execute` requires `p.forVotes * 4 >= totalWeight` for quorum before the external call. (source: GroveCouncil.sol line 53)

OBSERVATION: `vote` adds `weight[msg.sender]` to `againstVotes` without an overflow guard, so a later vote against a vetoed proposal can revert on overflow. (source: GroveCouncil.sol line 59)

INFERENCE: The chair can veto any proposal at any time by saturating `againstVotes`, flipping a passing proposal to failing because `forVotes > type(uint256).max` is impossible. (source: GroveCouncil.sol lines 52, 64-66)

INFERENCE: A veto cannot be undone because no function resets `againstVotes` or lowers it below `type(uint256).max`. (source: GroveCouncil.sol lines 64-66)

INFERENCE: The chair cannot be removed because no function changes `chair` after construction. (source: GroveCouncil.sol lines 13-14)

INFERENCE: After a veto, any subsequent `vote(id, false)` that adds weight to `againstVotes` will revert on overflow since `type(uint256).max + weight` exceeds `uint256` range, potentially blocking legitimate opposition votes. (source: GroveCouncil.sol lines 59, 65)

UNKNOWN: Whether `chairVeto` can be called after `execute` has set `p.executed = true`, and whether a vetoed-but-executed state is reachable, because no ordering constraint between veto and execute exists in the source. (source: GroveCouncil.sol lines 49-56, 64-66)

UNKNOWN: The exact revert propagation when `vote` overflows against a vetoed proposal, because no bounded runtime proof catalogue was supplied for this source. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

- No code was compiled, run, or deployed.
- The interaction between `chairVeto` and `execute` ordering was not established because the source imposes no sequence constraint.
- Overflow revert behavior in `vote` after a veto was not verified against a bounded runtime proof.

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
