# RotaPool merged audit

## Summary

This step merged the four specialist notes (maths, permissions, control, economics) into one ranked report for RotaPool.sol (Solidity 0.8.24). It did not re-run the four specialist lanes; it only merged and ranked what they delivered.

## Findings ranked worst first

### 1. Reentrancy in claim() pays before debt is updated

OBSERVATION: claim() computes amount = pending(msg.sender), sends ETH via msg.sender.call{value: amount}(""), then updates debt[msg.sender] = (staked[msg.sender] * accPerStake) / ACC. (source: RotaPool.sol, claim(), lines 72-78)

INFERENCE: A recipient contract can re-enter claim() while its debt is still stale, read the same pending() value again, and receive a second payment before the first debt is recorded. (source: RotaPool.sol, claim(), lines 72-78)

INFERENCE: If the contract balance is exhausted, the outer require(ok) reverts and rolls back all state changes including the first payout, so net extraction depends on runtime balances and recipient behaviour. (source: RotaPool.sol, claim(), lines 72-78; Solidity 0.8.24 revert semantics)

UNKNOWN: Whether reentrancy through claim() extracts net value cannot be established from source alone; it depends on the contract's ETH balance at call time and the recipient's fallback behaviour. (source: RotaPool.sol, claim(), lines 72-78; no runtime trace supplied)

Fix: Update debt[msg.sender] before the external call, or use a non-reentrant guard.

### 2. Reentrancy in unstake() pays before state is reduced

OBSERVATION: unstake() sends amount + pending(msg.sender) via msg.sender.call{value: ...}("") before reducing staked[msg.sender], totalStaked, and recomputing debt[msg.sender]. (source: RotaPool.sol, unstake(), lines 80-88)

INFERENCE: A recipient contract can re-enter unstake() against the not-yet-reduced staked balance and draw amount + pending() again, repeating until the contract balance is insufficient and the outer require(ok) reverts everything. (source: RotaPool.sol, unstake(), lines 80-88)

UNKNOWN: Whether unstake() reentrancy yields net extracted value before the final revert cannot be established from source alone; it depends on the contract's ETH balance and recipient behaviour. (source: RotaPool.sol, unstake(), lines 80-88; no runtime trace supplied)

Fix: Update staked, totalStaked, and debt before the external call, or use a non-reentrant guard.

### 3. flushUndistributed() never clears undistributed, allowing repeated credit

OBSERVATION: flushUndistributed() requires totalStaked > 0, adds (undistributed * ACC) / totalStaked to accPerStake, and does not set undistributed = 0. (source: RotaPool.sol, flushUndistributed(), lines 57-59)

INFERENCE: The same undistributed balance can be flushed repeatedly, crediting accPerStake multiple times for funds that were already distributed. (source: RotaPool.sol, flushUndistributed(), lines 57-59)

UNKNOWN: Whether repeated flushing is reachable in practice cannot be established without knowing whether undistributed is drained or reset elsewhere. (source: RotaPool.sol, flushUndistributed(), lines 57-59; no evidence undistributed is cleared after flushing)

Fix: Set undistributed = 0 after crediting accPerStake.

### 4. Donations while totalStaked == 0 are idle and never auto-credited

OBSERVATION: donate() adds msg.value to undistributed when totalStaked == 0 and does not touch accPerStake. (source: RotaPool.sol, donate(), lines 50-51)

INFERENCE: Those funds remain idle until a staker appears and flushUndistributed() is called with totalStaked > 0; there is no automatic mechanism to credit them. (source: RotaPool.sol, donate(), lines 50-51; flushUndistributed(), lines 57-59)

UNKNOWN: Whether this idle state is economically significant cannot be established without knowing typical donation patterns and staker arrival times. (source: RotaPool.sol, donate() lines 50-51; no deployment data supplied)

Fix: Credit undistributed into accPerStake automatically when the first stake arrives, or document the idle-funds behaviour.

### 5. stake() overwrites debt on top-up, enabling double-payment of past rewards

OBSERVATION: stake() sets debt[msg.sender] = (msg.value * accPerStake) / ACC based only on the new deposit, discarding any previously accrued debt. (source: RotaPool.sol, stake(), lines 63-65)

INFERENCE: A staker who claims, then tops up, resets debt to only the new deposit's share, so a subsequent claim() can pay rewards already claimed on the old balance. (source: RotaPool.sol, stake(), lines 63-65; claim(), lines 72-78)

UNKNOWN: Whether this double-payment is exploitable in practice cannot be established without an executable trace showing a staker claiming, topping up, and claiming again with concrete balances. (source: RotaPool.sol, stake() lines 61-65 and claim() lines 72-78; no runtime execution observed)

Fix: Accumulate debt instead of overwriting it: debt[msg.sender] += (msg.value * accPerStake) / ACC.

### 6. pending() can underflow when debt exceeds accrued rewards

OBSERVATION: pending() computes (staked[who] * accPerStake) / ACC - debt[who] with Solidity 0.8 checked subtraction, which reverts if debt[who] exceeds the accrued amount. (source: RotaPool.sol, pending(), lines 44-46)

INFERENCE: A staker whose debt has been inflated can have pending() revert, blocking their own claim() and unstake() because both call pending(). (source: RotaPool.sol, pending(), lines 44-46; claim(), lines 72-78; unstake(), lines 80-88)

UNKNOWN: Whether the underflow is reachable from a valid state sequence cannot be established without a state-transition proof showing debt[] exceeding accrued amounts. (source: RotaPool.sol, pending() lines 44-46; no state-transition proof supplied)

Fix: Guard pending() with a max(0, ...) pattern or ensure debt never exceeds accrued rewards.

### 7. emergencyExit() leaves debt untouched and bypasses the seven-day lock

OBSERVATION: emergencyExit() sets staked[msg.sender] = 0, reduces totalStaked, and transfers the staked amount without clearing debt[msg.sender] or checking stakedAt. (source: RotaPool.sol, emergencyExit(), lines 79-84)

INFERENCE: A user can exit immediately without observing the seven-day lock, and any later stake by that address inherits stale debt because debt is never reset. (source: RotaPool.sol, emergencyExit(), lines 79-84; stake(), lines 63-65)

UNKNOWN: Whether stale debt from emergencyExit() can be combined with reentrant claim() or unstake() to inflate payouts cannot be established from source alone; it requires cross-lane evidence. (source: RotaPool.sol, emergencyExit() lines 79-84; claim() lines 72-78; unstake() lines 80-88)

Fix: Clear debt[msg.sender] and reset stakedAt[msg.sender] in emergencyExit(), or enforce the lock.

### 8. setWarden() can be triggered by a briefly borrowed majority stake

OBSERVATION: setWarden() allows msg.sender == warden or staked[msg.sender] * 2 > totalStaked to replace the warden. (source: RotaPool.sol, setWarden(), lines 87-91)

INFERENCE: An address that briefly controls more than half the stake (for example through a borrowed or flash-staked position) can replace the warden. (source: RotaPool.sol, setWarden(), lines 87-91)

UNKNOWN: Whether a borrowed-majority attack is feasible cannot be established without knowing how stake can be temporarily acquired. (source: RotaPool.sol, setWarden() lines 87-91; no stake-borrowing mechanism in source)

Fix: Restrict warden replacement to the current warden or add a timelock.

### 9. rescue() lets the warden transfer arbitrary ETH with no solvency check

OBSERVATION: rescue() requires only msg.sender == warden and transfers amount to payable(warden). (source: RotaPool.sol, rescue(), lines 93-96)

INFERENCE: The warden can withdraw ETH that includes stakers' principal, with no check that the pool remains solvent or that amount is bounded by unallocated funds. (source: RotaPool.sol, rescue(), lines 93-96)

UNKNOWN: Whether balance can fall below totalStaked plus owed rewards cannot be established without knowing the intended solvency invariant and off-chain accounting. (source: RotaPool.sol, rescue() lines 93-96; no solvency requirement supplied)

Fix: Cap rescue() to unallocated funds or require a multi-sig / timelock.

### 10. Rounding loss in donate() and flushUndistributed()

OBSERVATION: donate() adds (msg.value * ACC) / totalStaked to accPerStake using integer division, discarding the remainder. flushUndistributed() adds (undistributed * ACC) / totalStaked the same way. (source: RotaPool.sol, donate() lines 52-54; flushUndistributed() lines 57-59)

INFERENCE: The discarded dust is never credited to any staker and is lost forever; repeated small donations accumulate rounding loss that benefits no one. (source: RotaPool.sol, donate() lines 52-54; flushUndistributed() lines 57-59)

UNKNOWN: Whether the rounding loss is economically significant cannot be established without knowing typical donation sizes and totalStaked values. (source: RotaPool.sol, donate() lines 52-54 and flushUndistributed() lines 57-59; no deployment data or input distribution supplied)

Fix: Track remainders or use a higher-precision accumulator.

## What could not be checked

UNKNOWN: No reviewed runtime proof record matches the supplied source, so no exploit, drain, wraparound, or reentrancy claim can be treated as established; all impact claims above remain source-bound hypotheses. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

UNKNOWN: Integer overflow in any multiplication (staked * accPerStake, msg.value * ACC, undistributed * ACC) cannot be ruled in or out without concrete input values approaching 2^256. (source: RotaPool.sol, all multiplication sites; no input bounds supplied)

UNKNOWN: Behaviour under concurrent calls or across block boundaries is not verifiable from the static source alone. (source: RotaPool.sol; no execution environment supplied)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
