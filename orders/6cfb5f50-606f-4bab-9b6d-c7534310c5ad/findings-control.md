# Control-flow findings (shape / reentrancy / ordering)

## Findings

### 1. `unstake()` performs an external call before reducing stake accounting (highest flow concern)
OBSERVATION: `unstake(uint256 amount)` checks `staked[msg.sender] >= amount` at line 38, computes `penalty` at line 39, then performs an external ETH transfer `payable(msg.sender).call{value: amount - penalty}("")` at line 40 before updating `staked[msg.sender] -= amount` at line 42 and `totalStaked -= amount` at line 43. (source: StakingRewardsLite.sol lines 37-44)
OBSERVATION: The external call at line 40 uses `.call` with an empty payload and forwards all available gas, so callee code can execute during that transfer. (source: StakingRewardsLite.sol line 40)
OBSERVATION: At the point of the line 40 call, `staked[msg.sender]` and `totalStaked` still hold their pre-unstake values because the decrements occur only at lines 42-43. (source: StakingRewardsLite.sol lines 40-43)
INFERENCE: The observed call-before-update ordering at lines 40-43 means a reentrant entry during line 40 would observe stale stake accounting; this is a defensive control-flow concern, not a proven exploit. (source: StakingRewardsLite.sol lines 38-43)
INFERENCE: For a nested reentrant `unstake()` of the same amount, each unwinding frame would execute `staked[msg.sender] -= amount` (line 42) and `totalStaked -= amount` (line 43) under Solidity 0.8.24 checked arithmetic; if any subtraction underflows, the EVM reverts and rolls back state changes and ETH transfers from that transaction. (source: StakingRewardsLite.sol lines 42-43; Solidity 0.8.24 checked arithmetic applies unless `unchecked` is used, and no `unchecked` block is present in the supplied source)
UNKNOWN: Whether any reentrant or cross-function path exists that avoids unwind rollback and causes unintended balance effects is not established. (source: supplied StakingRewardsLite.sol source only; no executable trace or reviewed runtime proof record)

### 2. `claim()` performs an external call before recording reward debt
OBSERVATION: `claim()` computes `entitled` at line 29 and `pending` at line 30, requires `pending > 0` at line 31, performs an external ETH transfer `payable(msg.sender).call{value: pending}("")` at line 32, then assigns `rewardDebt[msg.sender] = entitled` at line 34. (source: StakingRewardsLite.sol lines 28-35)
OBSERVATION: The external call at line 32 uses `.call` with an empty payload and forwards all available gas, so callee code can execute during that transfer. (source: StakingRewardsLite.sol line 32)
OBSERVATION: At the point of the line 32 call, `rewardDebt[msg.sender]` has not yet been updated to `entitled`; the assignment happens at line 34 after the call returns successfully. (source: StakingRewardsLite.sol lines 32-34)
INFERENCE: The observed call-before-update ordering at lines 32-34 means a reentrant entry during line 32 would observe stale `rewardDebt` state; this is a defensive control-flow concern, not a proven exploit. (source: StakingRewardsLite.sol lines 29-34)
OBSERVATION: The post-call state change in `claim()` is an assignment at line 34, not a checked subtraction; no unwind underflow from that specific assignment is visible in the supplied source. (source: StakingRewardsLite.sol line 34)

### 3. No unbounded loops observed; contract accepts direct ETH
OBSERVATION: The supplied contract contains no `for` loop, no `while` loop, and no self-recursive function call. (source: StakingRewardsLite.sol lines 1-51)
OBSERVATION: `receive()` is declared as `external payable` with an empty body at lines 50-51, so the contract can accept direct ETH transfers without calling a named function. (source: StakingRewardsLite.sol lines 50-51)
INFERENCE: No non-terminating loop shape is visible in the supplied source; this does not establish overall safety. (source: StakingRewardsLite.sol lines 1-51)

## Limits
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: No reviewed runtime proof matches the supplied source, so no execution-backed exploitation or safety conclusion is established. (source: supplied brief semantic evidence policy; no matching reviewed runtime proof record)
UNKNOWN: Cross-function reentrancy paths (for example entering `claim()` from `unstake()` or the reverse), actual ETH-balance sufficiency for repeated payouts, and deployed-environment gas/behavior were not checked. (source: supplied StakingRewardsLite.sol source only; static read, no runtime execution)
UNKNOWN: Math correctness, authorization/permission design, and economic attack vectors were not assessed because they are outside this control-flow/shape specialist angle. (source: step 4 specialist scope: reentrancy, loops that do not end, external calls, and order in which things happen)
