# Math findings

## findings

OBSERVATION: `distributeRewards()` computes `(msg.value * 1e18) / totalStaked` only after `require(msg.value > 0 && totalStaked > 0, "invalid")`. (source: StakingRewardsLite.sol:17-18)
INFERENCE: Division by zero is guarded for this path, but the multiplication can revert on overflow for very large `msg.value` because Solidity 0.8.24 arithmetic is checked. (source: StakingRewardsLite.sol:18)
OBSERVATION: `stake()` sets `rewardDebt[msg.sender] = (staked[msg.sender] * rewardPerShare) / 1e18` after increasing both `staked[msg.sender]` and `totalStaked`. (source: StakingRewardsLite.sol:23-25)
INFERENCE: A newly staked amount is assigned debt at the current reward index, so rewards accrued before that stake are not claimable by the new stake under this formula. (source: StakingRewardsLite.sol:23-25)
OBSERVATION: `claim()` computes `pending = entitled - rewardDebt[msg.sender]` where `entitled = (staked[msg.sender] * rewardPerShare) / 1e18`. (source: StakingRewardsLite.sol:29-30)
INFERENCE: If `rewardDebt[msg.sender]` exceeds `entitled`, the subtraction underflows and the transaction reverts under checked arithmetic. (source: StakingRewardsLite.sol:29-30)
OBSERVATION: `unstake()` reduces `staked[msg.sender]` and `totalStaked` but does not update `rewardDebt[msg.sender]`. (source: StakingRewardsLite.sol:42-43)
INFERENCE: After a partial or full unstake, `rewardDebt` can remain larger than the new `entitled` value, causing later `claim()` calls to revert due to underflow. (source: StakingRewardsLite.sol:29-30, 42-43)
OBSERVATION: `unstake()` computes `penalty = (amount * penaltyBps) / 10000` and transfers `amount - penalty`. (source: StakingRewardsLite.sol:39-40)
INFERENCE: If `penalty` exceeds `amount`, the subtraction underflows and reverts; this can occur when `penaltyBps` is greater than 10000. (source: StakingRewardsLite.sol:39-40, 46-47)
OBSERVATION: `setPenaltyBps()` assigns `penaltyBps = nextBps` without range validation. (source: StakingRewardsLite.sol:46-47)
INFERENCE: An out-of-range penalty rate can make `unstake()` mathematically invalid for all positive amounts. (source: StakingRewardsLite.sol:39-40, 46-47)
OBSERVATION: Reward accounting uses integer division by `1e18` in `distributeRewards()`, `stake()`, and `claim()`. (source: StakingRewardsLite.sol:18, 25, 29)
INFERENCE: Repeated truncation can leave small reward amounts unallocated or unclaimable, creating precision dust. (source: StakingRewardsLite.sol:18, 25, 29)

## limits

UNKNOWN: Whether the reward-debt inconsistency after unstake can be used to extract value rather than merely cause reverts is not established. (source: supplied source only; no executable trace or reviewed proof)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
