# findings-economics.md

## findings

OBSERVATION: `stake()` increases `staked[msg.sender]` and `totalStaked`, then sets `rewardDebt[msg.sender] = (staked[msg.sender] * rewardPerShare) / 1e18` using the updated stake balance. (source: StakingRewardsLite.sol lines 23-25)

INFERENCE: A user who stakes additional tokens without first claiming pending rewards has `rewardDebt` reset to the current reward-per-share level for the full new balance, so previously accrued but unclaimed rewards are no longer claimable by that user. (source: StakingRewardsLite.sol lines 23-25, 28-34)

OBSERVATION: `unstake()` transfers `amount - penalty` to the caller before decrementing `staked[msg.sender]` and `totalStaked`, and does not update `rewardDebt[msg.sender]`. (source: StakingRewardsLite.sol lines 39-43)

INFERENCE: After partial or full unstaking, `rewardDebt` can exceed the new `(staked[msg.sender] * rewardPerShare) / 1e18`, causing `claim()` to underflow on `entitled - rewardDebt[msg.sender]` and revert until the debt relationship is restored. (source: StakingRewardsLite.sol lines 29-30, 39-43)

OBSERVATION: `unstake()` computes `penalty = (amount * penaltyBps) / 10000` but does not transfer the penalty to `admin` or any treasury; the ETH remains in the contract. (source: StakingRewardsLite.sol lines 39-41)

INFERENCE: Penalty ETH is not represented in `rewardPerShare` or any liability mapping, so it becomes untracked contract balance rather than a distributable or recoverable economic value under the visible logic. (source: StakingRewardsLite.sol lines 16-18, 39-41, 46-48)

OBSERVATION: `setPenaltyBps(uint256 nextBps)` assigns `penaltyBps = nextBps` without bounds or access control. (source: StakingRewardsLite.sol lines 46-48)

INFERENCE: A penalty above 10000 basis points makes `amount - penalty` underflow in Solidity 0.8 checked arithmetic, causing every `unstake()` call to revert; a penalty of zero removes the intended withdrawal cost. (source: StakingRewardsLite.sol lines 39-41, 46-48)

OBSERVATION: `receive() external payable {}` accepts ETH without updating `totalStaked`, `rewardPerShare`, or any user balance. (source: StakingRewardsLite.sol line 50)

INFERENCE: ETH sent through `receive()` is not attributable to stakers or rewards and becomes trapped, untracked contract balance. (source: StakingRewardsLite.sol line 50)

OBSERVATION: `distributeRewards()` increases `rewardPerShare` by `(msg.value * 1e18) / totalStaked`, using integer division. (source: StakingRewardsLite.sol lines 16-18)

INFERENCE: Rounding dust from reward distribution is not separately accounted for and remains in contract balance without a corresponding claimable entitlement. (source: StakingRewardsLite.sol lines 16-18, 28-34)

## limits

UNKNOWN: Whether reentrancy during `claim()` or `unstake()` can be used to extract more than the contract's intended liabilities is not established from this economics-only review. (source: StakingRewardsLite.sol lines 32, 40; no executable trace or reviewed proof record supplied)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
