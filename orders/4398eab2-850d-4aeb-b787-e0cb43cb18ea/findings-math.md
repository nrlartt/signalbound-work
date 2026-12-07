# findings-math.md

# Math findings

## findings

OBSERVATION: In donate(), when totalStaked > 0, accPerStake increases by (msg.value * ACC) / totalStaked using integer division, discarding the remainder; the discarded dust is never credited to any staker and is lost forever. (source: RotaPool.sol, donate(), lines 52-54)

INFERENCE: Repeated small donations accumulate rounding loss that benefits no staker and is not recoverable through any function in the contract. (source: RotaPool.sol, donate(), lines 52-54)

OBSERVATION: In stake(), debt[msg.sender] is overwritten with (msg.value * accPerStake) / ACC based only on the new deposit, discarding any previously accrued debt for that staker. (source: RotaPool.sol, stake(), lines 63-65)

INFERENCE: A staker who tops up resets their debt to only the new deposit's share, so a subsequent claim() can pay out rewards that were already claimed on the old balance, double-paying past rewards. (source: RotaPool.sol, stake(), lines 63-65; claim(), lines 72-78)

OBSERVATION: In pending(), the expression (staked[who] * accPerStake) / ACC - debt[who] can underflow when debt[who] exceeds the accrued amount, reverting the entire transaction under Solidity 0.8 checked arithmetic. (source: RotaPool.sol, pending(), lines 44-46)

INFERENCE: A staker whose debt has been inflated (for example by a prior top-up resetting debt, or by donation-driven accPerStake growth) can have pending() revert, blocking their own claim() and unstake() because both call pending(). (source: RotaPool.sol, pending(), lines 44-46; claim(), lines 72-78; unstake(), lines 80-88)

OBSERVATION: In flushUndistributed(), accPerStake increases by (undistributed * ACC) / totalStaked using integer division, discarding the remainder; the discarded dust is never credited and is lost. (source: RotaPool.sol, flushUndistributed(), lines 57-59)

INFERENCE: Rounding loss in flushUndistributed() is permanent and benefits no staker; the function does not clear undistributed, so the same undistributed balance can be flushed repeatedly, crediting accPerStake multiple times for the same funds. (source: RotaPool.sol, flushUndistributed(), lines 57-59)

OBSERVATION: In donate(), when totalStaked == 0, msg.value is added to undistributed and no division occurs, so there is no division-by-zero in that path. (source: RotaPool.sol, donate(), lines 50-51)

INFERENCE: The only division by totalStaked occurs in donate()'s else branch and flushUndistributed(), both guarded by totalStaked > 0, so division by zero is not reachable from the supplied source. (source: RotaPool.sol, donate(), lines 50-54; flushUndistributed(), lines 57-59)

OBSERVATION: In claim(), amount = pending(msg.sender) is paid via msg.sender.call{value: amount} before debt[msg.sender] is updated to (staked[msg.sender] * accPerStake) / ACC. (source: RotaPool.sol, claim(), lines 72-78)

INFERENCE: Because payment precedes the debt update, a reentrant call into claim() from the recipient can request pending() again with stale debt and receive a second payment before the first debt is recorded. (source: RotaPool.sol, claim(), lines 72-78)

OBSERVATION: In unstake(), amount + pending(msg.sender) is paid via msg.sender.call before staked[msg.sender], totalStaked, and debt[msg.sender] are updated. (source: RotaPool.sol, unstake(), lines 80-88)

INFERENCE: Because payment precedes the state updates, a reentrant call into unstake() from the recipient can withdraw again against the not-yet-reduced staked balance. (source: RotaPool.sol, unstake(), lines 80-88)

OBSERVATION: In stake(), staked[msg.sender] += msg.value and totalStaked += msg.value use checked Solidity 0.8 arithmetic; no overflow guard is present but absence of a guard does not imply wrapping. (source: RotaPool.sol, stake(), lines 61-62)

INFERENCE: Overflow in stake() is not established from the source alone; it would require astronomically large inputs beyond any realistic ETH value. (source: RotaPool.sol, stake(), lines 61-62)

OBSERVATION: In pending(), staked[who] * accPerStake can overflow only if both values are near 2^256, which is not reachable from any realistic staking or donation input in the supplied source. (source: RotaPool.sol, pending(), lines 44-46)

INFERENCE: Multiplication overflow in pending() is not established from the source alone. (source: RotaPool.sol, pending(), lines 44-46)

OBSERVATION: In donate(), msg.value * ACC can overflow only if msg.value is near 2^256 / 1e12, which is not reachable from any realistic ETH input. (source: RotaPool.sol, donate(), lines 52-54)

INFERENCE: Multiplication overflow in donate() is not established from the source alone. (source: RotaPool.sol, donate(), lines 52-54)

OBSERVATION: In flushUndistributed(), undistributed * ACC can overflow only if undistributed is near 2^256 / 1e12, which is not reachable from any realistic donation input. (source: RotaPool.sol, flushUndistributed(), lines 57-59)

INFERENCE: Multiplication overflow in flushUndistributed() is not established from the source alone. (source: RotaPool.sol, flushUndistributed(), lines 57-59)

OBSERVATION: In claim(), debt[msg.sender] is set to (staked[msg.sender] * accPerStake) / ACC after payment, so the post-claim debt exactly equals the accrued amount, making pending() return 0 immediately after a successful claim. (source: RotaPool.sol, claim(), lines 72-78)

INFERENCE: After a successful claim, the staker's pending balance is zeroed by construction, so no residual reward remains claimable from that state absent further donations. (source: RotaPool.sol, claim(), lines 72-78)

OBSERVATION: In unstake(), debt[msg.sender] is set to (staked[msg.sender] * accPerStake) / ACC after the partial withdrawal, using the reduced staked balance. (source: RotaPool.sol, unstake(), lines 80-88)

INFERENCE: After unstake(), pending() for the remaining staked amount returns 0 by construction, so no residual reward remains on the unstaked portion. (source: RotaPool.sol, unstake(), lines 80-88)

OBSERVATION: In donate(), when totalStaked == 0, funds are stored in undistributed rather than being reflected in accPerStake, so no staker can earn them until flushUndistributed() is called with totalStaked > 0. (source: RotaPool.sol, donate(), lines 50-51)

INFERENCE: Donations made while no stake exists are idle until a staker appears and flushUndistributed() is invoked; there is no automatic mechanism to credit them. (source: RotaPool.sol, donate(), lines 50-51; flushUndistributed(), lines 57-59)

## limits

UNKNOWN: Whether the rounding loss in donate() and flushUndistributed() is economically significant cannot be established without knowing typical donation sizes and totalStaked values. (source: RotaPool.sol, donate() lines 50-54 and flushUndistributed() lines 57-59; no deployment data or input distribution supplied)

UNKNOWN: Whether the debt-overwriting behavior in stake() is exploitable for double-payment cannot be established without an executable trace showing a staker claiming, topping up, and claiming again with concrete balances. (source: RotaPool.sol, stake() lines 61-65 and claim() lines 72-78; no runtime execution observed)

UNKNOWN: Whether the pending() underflow is reachable in practice cannot be established without knowing whether debt[] can exceed accrued amounts from reachable states. (source: RotaPool.sol, pending() lines 44-46; no state-transition proof supplied)

UNKNOWN: Whether reentrancy through claim() or unstake() can actually drain funds cannot be established without knowing the recipient's fallback behavior and without an executable trace. (source: RotaPool.sol, claim() lines 72-78 and unstake() lines 80-88; no recipient contract code supplied)

UNKNOWN: Whether flushUndistributed() can be called repeatedly to credit undistributed multiple times cannot be established without knowing whether undistributed is reset or drained elsewhere. (source: RotaPool.sol, flushUndistributed() lines 57-59; no evidence that undistributed is cleared after flushing)

UNKNOWN: Whether integer overflow in any multiplication is reachable cannot be established without concrete input values approaching 2^256. (source: RotaPool.sol, all multiplication sites; no input bounds supplied)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

# Summary

This step reviewed the arithmetic of RotaPool.sol: rounding loss in donate() and flushUndistributed(), debt overwriting on stake(), pending() underflow, division-by-zero exposure, multiplication overflow exposure, and payment-before-update ordering in claim() and unstake(). It did not produce the merged and ranked audit.md report, which is the judge's responsibility in a later step.
