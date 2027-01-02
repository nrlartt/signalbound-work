# findings-control

## findings

OBSERVATION: In `withdraw`, the contract computes `payout` and may call `strategy.withdraw(payout - address(this).balance)` at line 39, then performs `(bool ok,) = msg.sender.call{value: payout}("")` at line 41, and only then updates `shares[msg.sender] -= shareAmount` at line 43 and `totalShares -= shareAmount` at line 44. (source: YieldRouterVault.sol, lines 35-45)

INFERENCE: The `withdraw` ordering means external calls to `strategy` and `msg.sender` occur before share accounting is updated, which is a control-flow defensive concern for reentrant entry paths; call-before-update alone is not proof of a drain. (source: YieldRouterVault.sol, lines 39-44)

OBSERVATION: In `harvest`, the contract computes `fee` and performs `(bool ok,) = payable(manager).call{value: fee}("")` at line 52 before setting `lastReportedAssets = current` at line 54. (source: YieldRouterVault.sol, lines 47-56)

INFERENCE: The `harvest` ordering means an external call to `manager` occurs before `lastReportedAssets` is updated, which is a control-flow defensive concern if `manager` can reenter. (source: YieldRouterVault.sol, lines 52-54)

OBSERVATION: In `deposit`, the contract calls `totalAssets()` at line 29, and `totalAssets()` performs the external view call `strategy.totalManaged()` at line 24, before minting/updating `shares[msg.sender]` at line 31 and `totalShares` at line 32. (source: YieldRouterVault.sol, lines 23-33)

OBSERVATION: External calls visible in the supplied source are `strategy.totalManaged()` at line 24, `strategy.withdraw(...)` at line 39, `msg.sender.call{value: payout}("")` at line 41, and `payable(manager).call{value: fee}("")` at line 52. (source: YieldRouterVault.sol, lines 24, 39, 41, 52)

OBSERVATION: No reentrancy guard, mutex, or `nonReentrant` modifier is present in the supplied contract. (source: supplied YieldRouterVault.sol, lines 10-63)

OBSERVATION: No loops (`for`, `while`, `do`) are present in the supplied contract. (source: supplied YieldRouterVault.sol, lines 10-63)

OBSERVATION: `migrateStrategy` sets `strategy = IStrategy(nextStrategy)` at line 59 with no external call and no internal ordering beyond the assignment. (source: YieldRouterVault.sol, lines 58-60)

OBSERVATION: The contract declares `pragma solidity ^0.8.24;` at line 2 and contains no `unchecked` block in the supplied source. (source: YieldRouterVault.sol, lines 2, 10-63)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

UNKNOWN: No reviewed runtime proof record was provided for this source, so no source-bound exploit trace can be cited from this angle. (source: supplied source and limited proof catalogue)

UNKNOWN: Actual reentrancy reachability depends on runtime recipient/manager/strategy behavior and deployment state, which were not available for static review. (source: supplied YieldRouterVault.sol only)

UNKNOWN: Gas/termination behavior of external strategy or recipient code cannot be established from this contract alone. (source: YieldRouterVault.sol, lines 24, 39, 41, 52)

UNKNOWN: Cross-function interleavings beyond the visible call ordering were not exhaustively modeled. (source: supplied YieldRouterVault.sol only; no executable trace)
