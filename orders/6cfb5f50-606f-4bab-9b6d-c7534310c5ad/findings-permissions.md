# Permissions findings

## findings

OBSERVATION: `setPenaltyBps(uint256 nextBps)` is declared `external` and assigns `penaltyBps = nextBps` with no caller check, role check, or owner check. (source: StakingRewardsLite.sol, lines 46-48)
INFERENCE: Any externally owned account or contract can change `penaltyBps`; this is a missing permission boundary on a parameter used by `unstake()` to compute `penalty = (amount * penaltyBps) / 10000`. (source: StakingRewardsLite.sol, lines 37-48)
UNKNOWN: Whether unrestricted `setPenaltyBps()` is intended, and what maximum penalty value is acceptable, could not be established from the supplied source. (source: StakingRewardsLite.sol, lines 46-48; no specification or tests provided)

OBSERVATION: `admin` is set to `msg.sender` in the constructor and is never read or required by any other function in the contract. (source: StakingRewardsLite.sol, lines 5, 12-14, 16-51)
INFERENCE: The contract declares an admin identity but enforces no admin-gated permission path; the role currently provides no access control. (source: StakingRewardsLite.sol, lines 5, 12-14, 46-48)

OBSERVATION: `distributeRewards()` is `external payable` and updates `rewardPerShare` when `msg.value > 0` and `totalStaked > 0`, with no caller restriction. (source: StakingRewardsLite.sol, lines 16-19)
INFERENCE: Reward distribution is permissionless by code; any caller who sends ETH can trigger the reward-per-share update. (source: StakingRewardsLite.sol, lines 16-19)
UNKNOWN: Whether permissionless reward distribution is an intended design choice could not be established. (source: StakingRewardsLite.sol, lines 16-19; no specification or tests provided)

OBSERVATION: `receive()` is `external payable` and has no body or caller restriction, so it accepts ETH from any sender. (source: StakingRewardsLite.sol, line 50)
INFERENCE: Direct ETH transfers to the contract are permissionless and not tied to `distributeRewards()` accounting. (source: StakingRewardsLite.sol, lines 16-19, 50)
UNKNOWN: Whether unrestricted `receive()` is intended could not be established. (source: StakingRewardsLite.sol, line 50; no specification or tests provided)

OBSERVATION: `stake()`, `claim()`, and `unstake(uint256 amount)` are `external` functions that operate on `msg.sender`'s own `staked` and `rewardDebt` entries, with no privileged role requirement. (source: StakingRewardsLite.sol, lines 21-44)
INFERENCE: These functions expose self-service user actions rather than admin-only actions; from the permissions angle alone, they do not show a missing role gate for another user's balance. (source: StakingRewardsLite.sol, lines 21-44)

## limits

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploitation or safety claim is made. (source: supplied brief; no reviewed runtime proof provided)
UNKNOWN: Math correctness, reentrancy/flow safety, and economic attack vectors were not assessed because they are outside the permissions angle. (source: task scope limited to permissions/access control)
UNKNOWN: Whether the contract is intended to have an owner/admin-controlled configuration model could not be established. (source: supplied source only; no specification, deployment context, or tests provided)
