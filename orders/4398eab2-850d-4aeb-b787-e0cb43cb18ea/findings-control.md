# findings-reentrancy.md

# Reentrancy and call-ordering review

## findings

OBSERVATION: claim() at RotaPool.sol:40-44 sends ETH to msg.sender via low-level call before updating debt[msg.sender] at line 43, so a reentrant call to claim() from the recipient can read the same debt and pending() value again. (source: RotaPool.sol lines 40-44)
INFERENCE: A malicious recipient contract can re-enter claim() and receive pending() repeatedly until the contract's ETH balance is exhausted, after which the outer call's require(ok) at line 41 reverts and rolls back all state changes including the first payout. (source: RotaPool.sol lines 40-44; Solidity 0.8.24 checked arithmetic revert semantics)
UNKNOWN: Whether the reentrancy can extract net value before the balance runs out and the transaction reverts cannot be established from source alone; it depends on the contract's ETH balance at call time and the recipient's reentrancy depth. (source: RotaPool.sol lines 40-44; no runtime balance trace available)
OBSERVATION: unstake() at RotaPool.sol:48-54 sends ETH equal to amount + pending(msg.sender) via low-level call before reducing staked[msg.sender] at line 53, totalStaked at line 54, and recomputing debt at line 55. (source: RotaPool.sol lines 48-55)
INFERENCE: A reentrant call to unstake() from the recipient can reuse the pre-withdrawal staked[msg.sender] to pass the require at line 50 and draw amount + pending() again, repeating until the contract balance is insufficient and the outer require(ok) at line 49 reverts everything. (source: RotaPool.sol lines 48-55)
UNKNOWN: Whether unstake() reentrancy yields net extracted value before the final revert cannot be established from source alone; it depends on the contract's ETH balance and the recipient's behaviour. (source: RotaPool.sol lines 48-55; no runtime balance trace available)
OBSERVATION: claim() at line 40 and unstake() at line 48 both use low-level .call{value: ...}("") to send ETH to an arbitrary address controlled by msg.sender. (source: RotaPool.sol lines 40 and 48)
INFERENCE: These are the only external ETH-sending calls in the contract, so they are the only reentrancy entry points from this angle; donate(), stake(), flushUndistributed(), emergencyExit(), setWarden(), and rescue() do not send ETH to user-controlled addresses. (source: RotaPool.sol lines 22-73)
UNKNOWN: Whether any reentrant path can combine with the accumulator debt-overwriting behaviour in stake() (line 36) to claim rewards on unstaked or partially unstaked balances cannot be established from this angle alone; it requires the accumulator-maths lane. (source: RotaPool.sol lines 36, 40-44, 48-55; cross-lane analysis not available to this specialist)
OBSERVATION: emergencyExit() at RotaPool.sol:58-62 uses payable(msg.sender).transfer(amount) at line 61, which forwards a fixed 2300 gas stipend and cannot execute reentrant code in the recipient. (source: RotaPool.sol lines 58-62)
INFERENCE: emergencyExit() is not a reentrancy vector through its transfer, but it does not update debt[msg.sender] or stakedAt[msg.sender], which is an exit-path ordering concern belonging to the exit-paths lane, not this one. (source: RotaPool.sol lines 58-62)
UNKNOWN: Whether the stale debt left by emergencyExit() can be combined with a reentrant claim() or unstake() to inflate payouts cannot be established from this angle alone; it requires the exit-paths and accumulator lanes. (source: RotaPool.sol lines 58-62, 40-44, 48-55; cross-lane analysis not available to this specialist)

## limits

UNKNOWN: This angle cannot verify whether reentrancy through claim() or unstake() results in net fund extraction, because that depends on runtime ETH balances and recipient contract behaviour not present in the source. (source: RotaPool.sol lines 40-55; no runtime execution trace available)
UNKNOWN: This angle cannot assess interactions between reentrancy and the accumulator debt model, the seven-day lock, emergencyExit debt handling, or warden authority, because those require cross-lane evidence outside this angle. (source: RotaPool.sol lines 22-73; other specialist lanes not available to this specialist)
