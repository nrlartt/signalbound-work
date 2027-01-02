# StakingRewardsLite.sol audit

## Findings (worst first)

1. Unrestricted penalty configuration can break unstaking.
OBSERVATION: `setPenaltyBps(uint256 nextBps)` assigns `penaltyBps = nextBps` with no caller check or range check. (source: StakingRewardsLite.sol lines 46-48)
OBSERVATION: `unstake()` computes `penalty = (amount * penaltyBps) / 10000` and transfers `amount - penalty`. (source: StakingRewardsLite.sol lines 39-40)
INFERENCE: A caller can set `penaltyBps` above 10000, making `amount - penalty` underflow and reverting every `unstake()`; a value of zero removes the intended withdrawal cost. (source: StakingRewardsLite.sol lines 39-40, 46-48)

2. Unstake leaves stale reward debt, breaking later claims.
OBSERVATION: `unstake()` transfers value and decrements `staked[msg.sender]` and `totalStaked`, but does not update `rewardDebt[msg.sender]`. (source: StakingRewardsLite.sol lines 39-43)
OBSERVATION: `claim()` computes `pending = entitled - rewardDebt[msg.sender]`. (source: StakingRewardsLite.sol lines 29-30)
INFERENCE: After partial or full unstaking, `rewardDebt` can exceed the new entitled value, causing `claim()` to underflow and revert. (source: StakingRewardsLite.sol lines 29-30, 39-43)

3. Additional staking can forfeit previously accrued rewards.
OBSERVATION: `stake()` increases `staked[msg.sender]`, then sets `rewardDebt[msg.sender] = (staked[msg.sender] * rewardPerShare) / 1e18`. (source: StakingRewardsLite.sol lines 23-25)
INFERENCE: A user who stakes more without first claiming has reward debt reset for the full new balance, so previously accrued but unclaimed rewards are no longer claimable. (source: StakingRewardsLite.sol lines 23-25, 28-34)

4. External calls occur before accounting updates.
OBSERVATION: `unstake()` calls `payable(msg.sender).call{value: amount - penalty}("")` before decrementing stake accounting. (source: StakingRewardsLite.sol lines 40-43)
OBSERVATION: `claim()` calls `payable(msg.sender).call{value: pending}("")` before assigning `rewardDebt[msg.sender] = entitled`. (source: StakingRewardsLite.sol lines 32-34)
INFERENCE: Reentrant entry during either call would observe stale accounting; this is a defensive control-flow concern, not a proven exploit. (source: StakingRewardsLite.sol lines 29-34, 38-43)

5. Direct ETH transfers are not accounted for.
OBSERVATION: `receive()` is `external payable` with an empty body. (source: StakingRewardsLite.sol lines 50-51)
INFERENCE: ETH sent directly is not represented in `totalStaked`, `rewardPerShare`, or user balances, so it becomes untracked contract balance. (source: StakingRewardsLite.sol lines 16-19, 50-51)

6. Penalty ETH is not tracked or distributed.
OBSERVATION: `unstake()` computes and withholds `penalty`, but does not transfer it to `admin` or update reward accounting. (source: StakingRewardsLite.sol lines 39-41)
INFERENCE: Withheld penalty ETH remains untracked contract balance rather than a distributable or recoverable value under visible logic. (source: StakingRewardsLite.sol lines 16-18, 39-41)

## What could not be checked
UNKNOWN: Whether any reentrant or cross-function path avoids unwind rollback and causes unintended balance effects is not established. (source: supplied StakingRewardsLite.sol source only; no executable trace or reviewed runtime proof record)
UNKNOWN: Whether unrestricted `setPenaltyBps()`, `distributeRewards()`, and `receive()` are intended design choices could not be established. (source: supplied source only; no specification, deployment context, or tests provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
