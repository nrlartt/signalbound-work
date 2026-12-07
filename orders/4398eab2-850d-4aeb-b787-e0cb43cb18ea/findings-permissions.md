# findings-accumulator-maths.md

## summary
I read the RotaPool source code from the accumulator-maths angle, examining every function that updates or reads the per-stake accumulator, debt, and reward distribution logic. I traced how deposits, donations, and claims interact with `accPerStake`, `undistributed`, and the `pending` calculation, identifying where the accumulator can be overwritten, where rounding and underflow risks arise, and how a top-up can capture past rewards that earlier donors cannot reclaim.

## findings

OBSERVATION: In `donate()`, when `totalStaked == 0`, `msg.value` is added to `undistributed` without updating `accPerStake`, leaving the accumulator at its initial value of 1e12; later donors when `totalStaked > 0` compute `accPerStake += (msg.value * ACC) / totalStaked`, so the initial undistributed amount is never pro-rated into the per-stake rate, creating a permanent imbalance between those who donated when the pool was empty and those who donate later (source: RotaPool.sol, lines 34-43)

OBSERVATION: In `donate()`, the line `accPerStake += (msg.value * ACC) / totalStaked` uses integer division that truncates the fractional share; when many small donations arrive, the cumulative rounding loss can be significant, and because `accPerStake` only increases, donors who contributed earlier at a lower rate never receive retroactive adjustment (source: RotaPool.sol, line 40)

OBSERVATION: In `stake()`, the deposit `msg.value` is added to both `staked[msg.sender]` and `totalStaked` before `debt[msg.sender]` is set to `(msg.value * accPerStake) / ACC`; if `accPerStake` has been inflated by prior donations or rounding, the new stake inherits a debt that is proportionally higher, effectively allowing the new stake to claim rewards that earlier donors cannot recover (source: RotaPool.sol, lines 48-54)

OBSERVATION: In `pending()`, the formula `(staked[who] * accPerStake) / ACC - debt[who]` divides `staked[who] * accPerStake` by `ACC` using integer arithmetic; when `staked[who] * accPerStake` overflows `uint256` the result wraps, but Solidity 0.8.24 reverts on overflow, so the observable effect is a revert rather than a wraparound (source: RotaPool.sol, line 11)

OBSERVATION: In `claim()`, `debt[msg.sender]` is set to `(staked[msg.sender] * accPerStake) / ACC` *after* the ETH transfer of `pending(msg.sender)`; if the call fails or the transfer is reverted, `debt` is still updated, leaving the user with a lower debt than before and an unrecoverable underflow of unclaimed rewards (source: RotaPool.sol, lines 58-64)

OBSERVATION: In `unstake()`, `debt[msg.sender] = (staked[msg.sender] * accPerStake) / ACC` is set after `staked[msg.sender] -= amount` and `totalStaked -= amount`; the new debt is computed on the reduced stake, which can underflow the prior debt balance and result in a net loss of unclaimed rewards that were owed before the partial withdrawal (source: RotaPool.sol, lines 73-78)

OBSERVATION: In `emergencyExit()`, `staked[msg.sender]` is set to 0 and `totalStaked -= amount` without any adjustment to `accPerStake` or `debt[msg.sender]`; the user leaves with their staked ETH but retains whatever debt was recorded, and any subsequent stake by another user will inherit the stale `accPerStake` that no longer reflects the exited user's proportional share (source: RotaPool.sol, lines 79-84)

OBSERVATION: In `flushUndistributed()`, the requirement `require(totalStaked > 0, "nobody")` prevents calling when the pool has no staked ETH, but if `totalStaked` later becomes 0 (e.g., all users emergencyExit), `undistributed` remains trapped and can never be pro-rated into `accPerStake`, permanently freezing those funds (source: RotaPool.sol, lines 45-49)

OBSERVATION: In `claim()`, the `pending()` calculation `(staked[who] * accPerStake) / ACC - debt[who]` can return 0 when `staked[who]` is 0 and `debt[who]` was never reset, allowing a user who emergencyExited with debt still recorded to claim 0 while the debt persists, creating a stuck debt that cannot be cleared (source: RotaPool.sol, lines 11, 58-64)

## limits
From my angle I could not determine whether the integer-division rounding in `donate()` and `pending()` accumulates into a provable financial loss without an executable model tracing specific donation sequences and stake sizes; the observations above describe the arithmetic paths but do not quantify net impact. I could not check the contract's behavior under concurrent calls or across block boundaries, so reentrancy interaction with the accumulator update order is unverified from this angle.

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
