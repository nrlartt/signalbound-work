# YieldRouterVault.sol audit

## Findings ranked worst first

### 1. Unrestricted strategy migration
OBSERVATION: `migrateStrategy(address nextStrategy)` assigns `strategy = IStrategy(nextStrategy)` with no caller check or validation. (source: YieldRouterVault.sol lines 59-61)
INFERENCE: Any caller can replace the strategy used by `totalAssets()` and `withdraw()`, disconnecting previously managed assets from reported vault assets. (source: YieldRouterVault.sol lines 23-25, 37-44, 59-61)
UNKNOWN: Whether unrestricted migration is intended could not be established. (source: supplied source only; no specification or deployment context)

### 2. Harvest fee can be charged on non-yield balance changes
OBSERVATION: `harvest()` computes `gain = current - lastReportedAssets` from `totalAssets()`, sends `fee` to `manager`, and sets `lastReportedAssets = current`; deposits and withdrawals do not update `lastReportedAssets`. (source: YieldRouterVault.sol lines 23-25, 27-34, 36-45, 47-56)
INFERENCE: A later harvest may treat deposit- or migration-related asset increases as gain and transfer vault ETH to `manager`. (source: YieldRouterVault.sol lines 23-25, 27-34, 36-45, 47-56)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 3. Call-before-update ordering in withdraw and harvest
OBSERVATION: `withdraw()` calls `strategy.withdraw(...)` and `msg.sender.call{value: payout}` before updating `shares` and `totalShares`; `harvest()` calls `manager` before updating `lastReportedAssets`. (source: YieldRouterVault.sol lines 39-44, 52-54)
INFERENCE: External calls precede state updates, creating a defensive reentrancy concern if recipients or strategy can reenter. (source: YieldRouterVault.sol lines 39-44, 52-54)
UNKNOWN: Actual reentrancy reachability depends on runtime recipient, manager, and strategy behavior not available. (source: supplied YieldRouterVault.sol only)

### 4. Zero-share deposit for nonzero ETH
OBSERVATION: `deposit()` requires `msg.value > 0` but does not require `minted > 0`; minting uses integer division. (source: YieldRouterVault.sol lines 27-34)
INFERENCE: When `msg.value * totalShares < assetsBefore`, `minted` is zero, so ETH is added without shares for the depositor. (source: YieldRouterVault.sol lines 23-25, 27-34)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 5. Division by zero paths
OBSERVATION: `deposit()` divides by `assetsBefore` when `totalShares != 0`; `withdraw()` divides by `totalShares` after only checking `shares[msg.sender] >= shareAmount`. (source: YieldRouterVault.sol lines 29-30, 36-37)
INFERENCE: If `assetsBefore == 0` with nonzero shares, or `totalShares == 0` with `shareAmount == 0`, checked division reverts under Solidity 0.8.24. (source: YieldRouterVault.sol lines 2, 23-25, 29-30, 36-37)
UNKNOWN: Whether these states are reachable in deployment could not be established. (source: supplied source only; no deployment or runtime trace)

### 6. Rounding and liquidity dependence
OBSERVATION: `withdraw()` and `harvest()` use integer division and external ETH transfers; `withdraw()` may call `strategy.withdraw(...)` to raise liquidity. (source: YieldRouterVault.sol lines 36-45, 47-56)
INFERENCE: Payouts can round down and depend on sufficient liquid ETH at call time. (source: YieldRouterVault.sol lines 36-45, 47-56)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## Could not check
OBSERVATION: No reviewed runtime proof matches the supplied source. (source: supplied brief and recorded checks)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Strategy implementation, deployment state, governance, and intended trust model could not be checked. (source: supplied YieldRouterVault.sol only)