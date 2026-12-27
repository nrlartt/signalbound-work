# SpeleoSensorPool Audit

## Findings (worst first)

### 1. Unguarded coordinator takeover
OBSERVATION: `transferCoordinator(address nextCoord)` is external and assigns `coordinator = nextCoord` without checking `msg.sender`. (source: SpeleoSensorPool.sol lines 18-20)
INFERENCE: Any caller can replace the coordinator, so governance authority is not restricted to the current coordinator. (source: SpeleoSensorPool.sol lines 18-20)
UNKNOWN: Whether takeover can be chained into a harmful freeze or fund-flow outcome is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 2. Reward-debt overwrite on re-deposit
OBSERVATION: `depositRangerStake()` adds the deposit to `stakeWei[msg.sender]` and `totalStake`, then sets `rewardDebt[msg.sender] = (stakeWei[msg.sender] * accRewardPerWei) / 1e18` without paying pending rewards. (source: SpeleoSensorPool.sol lines 22-31)
INFERENCE: A ranger with an unclaimed positive delta who re-deposits loses that delta from the recorded reward-debt formula; the forfeited amount remains in contract balance but is no longer attributable to that ranger through stored accounting. (source: SpeleoSensorPool.sol lines 22-31, 34-43)
UNKNOWN: Exact forfeited wei depends on stake sizes, epoch funding, and timing, which are not supplied. (source: supplied brief only; no execution trace or deployment parameters)

### 3. Unbounded push loop and reverting receiver DoS
OBSERVATION: `fundAcousticEpoch()` loops over `rangers.length`, computes `due`, writes `rewardDebt[r]`, calls `r.call{value: due}("")`, and requires `ok`. (source: SpeleoSensorPool.sol lines 34-43)
OBSERVATION: `rangers` grows when `depositRangerStake()` pushes a new address on first deposit, with no maximum length or alternative iteration mechanism. (source: SpeleoSensorPool.sol lines 22-27, 37-43)
INFERENCE: A reverting or gas-heavy receiver, or large array growth, can block completion of epoch payouts. (source: SpeleoSensorPool.sol lines 34-43)
UNKNOWN: Whether the loop can exceed gas limits for any concrete array size was not established. (source: static source review only; no gas measurement or runtime trace)

### 4. Exited ranger causes checked subtraction underflow
OBSERVATION: `exitStake()` sets `stakeWei[msg.sender] = 0` and decreases `totalStake`, but does not update `rewardDebt[msg.sender]` or remove the ranger from `rangers`. (source: SpeleoSensorPool.sol lines 52-60)
OBSERVATION: `fundAcousticEpoch()` computes `due = (stakeWei[r] * accRewardPerWei) / 1e18 - rewardDebt[r]` using Solidity 0.8 checked arithmetic. (source: SpeleoSensorPool.sol lines 2, 37-39)
INFERENCE: For an exited ranger with nonzero `rewardDebt`, the expression evaluates to `0 - rewardDebt[r]`, which reverts and blocks the epoch loop at that entry. (source: SpeleoSensorPool.sol lines 2, 39, 52-60)
UNKNOWN: Whether any ranger has exited after a nonzero rewardDebt was recorded cannot be established from source alone. (source: supplied brief only; no state or transaction history)

### 5. One-way freeze traps stakes
OBSERVATION: `freezeCavernPool()` requires `msg.sender == coordinator`, then sets `frozen = true`. (source: SpeleoSensorPool.sol lines 47-50)
OBSERVATION: No function in the supplied source sets `frozen` back to `false`. (source: SpeleoSensorPool.sol lines 46-60)
INFERENCE: A coordinator freeze blocks deposits and exits, trapping recorded principal stakes. (source: SpeleoSensorPool.sol lines 22-31, 47-60)
UNKNOWN: Whether freeze authority is intended to be permanent cannot be established from code alone. (source: supplied source only; no specification or tests provided)

### 6. Precision loss on small stakes and funding
OBSERVATION: `accRewardPerWei` is incremented by `(msg.value * 1e18) / totalStake` using integer division. (source: SpeleoSensorPool.sol lines 34-36)
OBSERVATION: Per-ranger payout is computed as `(stakeWei[r] * accRewardPerWei) / 1e18 - rewardDebt[r]`, also using integer division. (source: SpeleoSensorPool.sol lines 39-40)
INFERENCE: Small funding amounts or small stakes can round to zero or leave unpaid dust in the contract. (source: SpeleoSensorPool.sol lines 34-41)
UNKNOWN: The economic materiality of rounding/stranding for realistic sizes cannot be established. (source: supplied source only; no deployment parameters or test cases provided)

## What could not be checked
OBSERVATION: This audit merges the four supplied specialist notes and the supplied contract source only. (source: supplied brief and carried files)
UNKNOWN: No compilation, execution, symbolic analysis, or on-chain state inspection was performed. (source: supplied brief and task constraints; no runtime evidence available)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
