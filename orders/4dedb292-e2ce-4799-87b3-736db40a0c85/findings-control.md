# findings-reentrancy.md

# Reentrancy and call-ordering review

## findings

OBSERVATION: redeem at HoodPool.sol:22-28 performs an external call `msg.sender.call{value: amount}("")` at line 24 before `shares[msg.sender]` and `totalShares` are decremented at lines 25-26, so a reentrant call to redeem from the recipient can draw against the pre-withdrawal share balance. (source: HoodPool.sol lines 22-28)

OBSERVATION: pay at HoodPool.sol:33-39 performs an external call `c.vet.call{value: c.amount}("")` at line 35 before `c.paid` is set to true at line 37 and `reserved` is decremented at line 38, so a reentrant call to pay from the vet can pay the same claim again while `c.paid` is still false. (source: HoodPool.sol lines 33-39)

INFERENCE: Because Solidity 0.8.24 uses checked arithmetic, a second pay call on the same claim would underflow `reserved` at line 38 if `reserved` is less than `c.amount`, reverting the entire transaction and rolling back all state changes including the first transfer. (source: HoodPool.sol line 38; Solidity 0.8 checked arithmetic)

INFERENCE: A reentrant redeem that withdraws more than the post-first-withdrawal balance would cause the outer `require(ok, "send failed")` at line 25 to fail when the contract lacks sufficient ETH, reverting the whole redeem and rolling back all transfers. (source: HoodPool.sol lines 24-25; Solidity 0.8 checked arithmetic)

UNKNOWN: Whether a reentrant redeem or pay can actually drain funds cannot be established from the source alone, because no executable trace, recipient contract, or initial balance state is provided to demonstrate a successful reentrancy that completes without reverting. (source: HoodPool.sol lines 22-39; no runtime trace supplied)

UNKNOWN: The interaction between redeem's call-before-update and outstanding reserved claims (line 14 state variable) cannot be fully assessed from this angle, because the relationship between `address(this).balance` at line 23 and `reserved` at line 14 depends on runtime state not visible in the source. (source: HoodPool.sol lines 14, 22-28)

## limits

This angle covers only reentrancy, external calls, and state-update ordering. It does not cover share pricing inflation, authority flaws, cooldown windows, arithmetic edge cases, or forced ETH accounting, which are assigned to other specialists.
