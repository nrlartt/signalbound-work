# Findings — Arithmetic (SpeleoSensorPool)

## Findings

### 1. Reward-debt overwrite on re-deposit erases unclaimed reward entitlement (value-travel defect)
OBSERVATION: `depositRangerStake()` increases `stakeWei[msg.sender]` and `totalStake` by `msg.value`, then sets `rewardDebt[msg.sender] = (stakeWei[msg.sender] * accRewardPerWei) / 1e18` without computing or transferring any pending reward delta (source: supplied brief, SpeleoSensorPool.sol lines 28-30).
OBSERVATION: The pending reward formula used elsewhere is `(stakeWei[r] * accRewardPerWei) / 1e18 - rewardDebt[r]` (source: supplied brief, SpeleoSensorPool.sol line 39).
INFERENCE: When a ranger with `stakeWei > 0` and an unclaimed positive delta (`(stakeWei * accRewardPerWei) / 1e18 > rewardDebt`) deposits again, the overwrite at line 30 resets `rewardDebt` to the full entitlement of the new combined stake, making the previously accrued delta unclaimable by this formula; the forfeited amount remains in the contract balance but is no longer attributable to that ranger through the stored accounting (source: supplied brief, SpeleoSensorPool.sol lines 28-30, 39-40).
UNKNOWN: The exact wei amount forfeited in any real deployment depends on stake sizes, epoch funding amounts, and deposit timing, which are not supplied (source: supplied brief only; no execution trace or deployment parameters).

### 2. Exited ranger causes checked subtraction underflow in `fundAcousticEpoch()` reward calculation
OBSERVATION: `exitStake()` sets `stakeWei[msg.sender] = 0` and decreases `totalStake` by the withdrawn amount, but does not update `rewardDebt[msg.sender]` or remove the ranger from `rangers` (source: supplied brief, SpeleoSensorPool.sol lines 56-58).
OBSERVATION: `fundAcousticEpoch()` computes `due = (stakeWei[r] * accRewardPerWei) / 1e18 - rewardDebt[r]` for every address in `rangers` using Solidity 0.8 checked arithmetic (source: supplied brief, SpeleoSensorPool.sol lines 2, 37-39).
INFERENCE: For an exited ranger whose `rewardDebt` is nonzero and `stakeWei` is zero, the expression evaluates to `0 - rewardDebt[r]`, which triggers a checked arithmetic revert under Solidity 0.8; this blocks completion of the epoch loop at that ranger entry (source: supplied brief, SpeleoSensorPool.sol lines 2, 39, 56-58).
UNKNOWN: Whether any ranger has exited after a nonzero rewardDebt was recorded in a real deployment cannot be established from source alone (source: supplied brief only; no state or transaction history).

### 3. Integer division rounding drops reward dust in accumulator and per-ranger payout
OBSERVATION: `accRewardPerWei` is incremented by `(msg.value * 1e18) / totalStake` using integer division (source: supplied brief, SpeleoSensorPool.sol line 36).
OBSERVATION: Each ranger payout is computed as `(stakeWei[r] * accRewardPerWei) / 1e18 - rewardDebt[r]`, also using integer division (source: supplied brief, SpeleoSensorPool.sol line 39).
OBSERVATION: `fundAcousticEpoch()` requires `msg.value > 0 && totalStake > 0` but does not require that the scaled increment is nonzero (source: supplied brief, SpeleoSensorPool.sol lines 35-36).
INFERENCE: When `msg.value * 1e18 < totalStake`, the accumulator increment at line 36 rounds down to zero, so the epoch's ETH is accepted by the contract but no ranger's `due` increases; the ETH becomes undistributed dust relative to the accounting (source: supplied brief, SpeleoSensorPool.sol lines 35-36, 39-41).
INFERENCE: Per-ranger rounding down at line 39 leaves small remainders (`(stakeWei[r] * accRewardPerWei) mod 1e18`) unpaid on each epoch, accumulating as contract-held wei not reachable through the recorded reward-debt formula (source: supplied brief, SpeleoSensorPool.sol lines 36, 39-41).
UNKNOWN: The cumulative dust magnitude depends on real `msg.value`, `totalStake`, and ranger stake distribution, which are not supplied (source: supplied brief only; no execution trace).

### 4. Checked multiplication/addition can revert on extreme values (DoS boundary, not wraparound)
OBSERVATION: The contract uses Solidity 0.8.24 with no `unchecked` blocks; arithmetic operations include `stakeWei[msg.sender] += msg.value`, `totalStake += msg.value`, `stakeWei[r] * accRewardPerWei`, and `(msg.value * 1e18)` (source: supplied brief, SpeleoSensorPool.sol lines 2, 28-29, 36, 39).
INFERENCE: Under Solidity 0.8 checked arithmetic, overflow in these multiplications or additions reverts the transaction rather than wrapping; this prevents silent wraparound but means sufficiently large `stakeWei`, `accRewardPerWei`, or `msg.value` combinations can make deposit or epoch-funding calls revert (source: supplied brief, SpeleoSensorPool.sol lines 2, 28-30, 36, 39).
UNKNOWN: Whether reachable inputs can produce a `uint256` multiplication overflow in practice (e.g., `stakeWei * accRewardPerWei`) is not established without a concrete bound on `accRewardPerWei` growth across epochs (source: supplied brief, SpeleoSensorPool.sol lines 10, 36, 39; no execution trace or parameter bounds).

### 5. Number travel from input to balance is direct but reward settlement is coupled to mutable global accumulator
OBSERVATION: A deposit moves `msg.value` into the contract balance implicitly and records it as `stakeWei[msg.sender] += msg.value` and `totalStake += msg.value` (source: supplied brief, SpeleoSensorPool.sol lines 28-29).
OBSERVATION: `exitStake()` reads `stakeWei[msg.sender]` into `amt`, zeroes the stored stake, subtracts `amt` from `totalStake`, then sends `amt` via low-level call (source: supplied brief, SpeleoSensorPool.sol lines 54-59).
OBSERVATION: `exitStake()` does not compute or transfer pending rewards and does not update `rewardDebt`; it only returns principal stake (source: supplied brief, SpeleoSensorPool.sol lines 54-59).
INFERENCE: The principal-wei path is arithmetically consistent between deposit and exit (same `amt` stored then withdrawn) under checked arithmetic, but any reward entitlement not previously settled by `fundAcousticEpoch()` is not carried into the exit path and becomes subject to the rewardDebt/accumulator state left behind (source: supplied brief, SpeleoSensorPool.sol lines 28-30, 39-42, 54-59).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## Limits
OBSERVATION: This review covered only arithmetic, rounding, precision, division-by-zero, and number-travel paths visible in the supplied `SpeleoSensorPool` source (source: supplied brief, SpeleoSensorPool.sol lines 1-61).
UNKNOWN: No compilation, execution, symbolic analysis, or on-chain state inspection was performed; all behavioral conclusions are source-based inferences, not verified runtime outcomes (source: supplied brief and task constraints; no runtime evidence available).
UNKNOWN: Access-control, reentrancy, liveness/DoS, and governance risks were not assessed except where arithmetic revert behavior was directly implicated; those angles belong to other specialists (source: supplied brief panel assignment).
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploitation or safety claim is asserted as proven (source: supplied brief evidence policy).
