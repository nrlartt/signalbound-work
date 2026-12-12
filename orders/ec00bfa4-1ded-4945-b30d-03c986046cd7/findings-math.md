# findings-math.md

## findings

OBSERVATION: In the constructor at GroveCouncil.sol lines 22-25, totalWeight starts at 0 and each weight[i] is added with totalWeight += weights[i]; under Solidity 0.8 checked arithmetic, if the sum exceeds 2^256-1 the constructor reverts, so no overflow silently wraps. (source: GroveCouncil.sol lines 22-25)

INFERENCE: Because totalWeight is only ever increased in the constructor and never updated by moveWeight, the quorum test p.forVotes * 4 >= totalWeight at GroveCouncil.sol line 61 uses a stale total that no longer reflects the currently distributed weight after any moveWeight call. (source: GroveCouncil.sol lines 22-25, 33-36, 61)

OBSERVATION: In moveWeight at GroveCouncil.sol lines 33-36, weight[msg.sender] -= amount is checked arithmetic; if amount exceeds the sender's current weight the transaction reverts, and weight[to] += amount reverts if the addition would overflow 2^256-1. (source: GroveCouncil.sol lines 33-36)

INFERENCE: moveWeight preserves the sum of all weights exactly (subtracts amount from one address, adds the same amount to another), so totalWeight remains equal to the constructor sum even though individual weights change; the quorum denominator therefore becomes stale relative to the live weight distribution. (source: GroveCouncil.sol lines 33-36)

OBSERVATION: In vote at GroveCouncil.sol lines 43-50, p.forVotes += weight[msg.sender] and p.againstVotes += weight[msg.sender] are checked additions; if either counter is near 2^256-1 the addition reverts and the vote does not take effect. (source: GroveCouncil.sol lines 43-50)

INFERENCE: A chairVeto that sets againstVotes to type(uint256).max at GroveCouncil.sol line 70 makes any later against vote at line 49 revert on overflow, because type(uint256).max + weight[msg.sender] exceeds 2^256-1 under checked arithmetic. (source: GroveCouncil.sol lines 49, 70)

OBSERVATION: In execute at GroveCouncil.sol line 61, p.forVotes * 4 is a checked multiplication; if p.forVotes exceeds (2^256-1)/4 the multiplication reverts before the external call, so a proposal with an enormous forVotes count cannot be executed through this path. (source: GroveCouncil.sol line 61)

INFERENCE: The quorum comparison p.forVotes * 4 >= totalWeight uses integer multiplication with no rounding or division; there is no rounding error, no precision loss, and no division-by-zero possible in this expression unless totalWeight is zero, in which case any non-zero forVotes passes quorum because p.forVotes * 4 >= 0 is always true. (source: GroveCouncil.sol line 61)

UNKNOWN: Whether totalWeight can be zero at construction (empty members array or all zero weights) cannot be ruled out from the source alone; if it is zero, every proposal passes the quorum check at GroveCouncil.sol line 61 regardless of vote weight. (source: GroveCouncil.sol lines 22-25, 61)

OBSERVATION: In propose at GroveCouncil.sol lines 38-41, the value parameter is stored directly into p.value with no conversion, scaling, or division, so the ETH amount travels unchanged from calldata into the proposal struct. (source: GroveCouncil.sol lines 38-41)

OBSERVATION: In execute at GroveCouncil.sol line 62, p.value is passed unchanged as the call value in p.target.call{value: p.value}(p.data); no rounding, precision adjustment, or division occurs between the stored value and the ETH transferred. (source: GroveCouncil.sol line 62)

INFERENCE: Since all arithmetic on ETH values is direct assignment and checked addition only, there is no rounding or precision loss in the way a number travels from propose input to the balance transferred at execute; the only arithmetic failure mode is a checked revert on overflow. (source: GroveCouncil.sol lines 38-41, 62)

UNKNOWN: Whether execute can be called re-entrantly to transfer p.value twice before p.executed is set at GroveCouncil.sol line 63 cannot be determined from static source alone; it depends on the target contract's fallback/receive behavior and the call depth and gas available at runtime. (source: GroveCouncil.sol lines 62-63)

UNKNOWN: The actual runtime values of totalWeight, forVotes, and againstVotes, and whether any checked addition or multiplication reverts in practice, cannot be established without executing the contract with concrete inputs. (source: GroveCouncil.sol lines 22-25, 43-50, 61; no execution performed)

## limits

This angle covers only arithmetic: rounding, precision, division by zero, checked overflow behavior, and the numeric flow from input to balance. It does not cover vote integrity, reentrancy beyond arithmetic effects, access control, chair power, proposal scope, or the merged panel report audit.md; those belong to the other specialists. No files were compiled or executed; all findings are static source observations. (source: supplied brief and GroveCouncil.sol)