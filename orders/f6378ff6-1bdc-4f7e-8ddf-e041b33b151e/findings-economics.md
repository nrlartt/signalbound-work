## summary
Reviewed YieldRouterVault.sol from the economics/money angle and produced findings-economics.md with source-tagged observations, inferences, and required unknowns on fee accounting, strategy migration value impact, rounding, and payout/liquidity constraints. This step did not audit permissions, reentrancy/control-flow, or math edge cases beyond their direct money impact, did not provide a merged ranked audit.md, and did not execute or prove any exploit.

## files
- path: findings-economics.md
  content: |
    # findings-economics

    ## findings

    ### 1. Harvest fee accounting can charge against asset changes not separated from deposits or withdrawals
    OBSERVATION: `harvest()` computes `current = totalAssets()` where `totalAssets()` is `address(this).balance + strategy.totalManaged()`, computes `gain = current - lastReportedAssets`, computes `fee = (gain * performanceFeeBps) / 10000`, sends `fee` to `manager`, and sets `lastReportedAssets = current`. (source: YieldRouterVault.sol lines 13, 23-25, 47-56)
    OBSERVATION: `deposit()` increases vault-held ETH and increases `shares[msg.sender]` and `totalShares`, but it does not update `lastReportedAssets`. (source: YieldRouterVault.sol lines 27-34)
    OBSERVATION: `withdraw()` reduces `shares[msg.sender]` and `totalShares` after paying out assets, but it does not update `lastReportedAssets`. (source: YieldRouterVault.sol lines 36-45)
    INFERENCE: Because asset balance changes from deposits and withdrawals are not reconciled into `lastReportedAssets`, a later `harvest()` may treat some balance increase as `gain` and transfer a fee to `manager` from vault ETH. (source: YieldRouterVault.sol lines 23-25, 27-34, 36-45, 47-56)
    UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

    ### 2. Strategy migration can disconnect reported assets from previously managed funds
    OBSERVATION: `migrateStrategy(address nextStrategy)` assigns `strategy = IStrategy(nextStrategy)` with no withdrawal from the old strategy and no update to `lastReportedAssets`. (source: YieldRouterVault.sol lines 58-60)
    OBSERVATION: `totalAssets()` uses the current `strategy.totalManaged()` value only. (source: YieldRouterVault.sol lines 23-25)
    INFERENCE: After migration, assets left in the old strategy are no longer included in `totalAssets()`, which can reduce the asset base used for withdrawals and future fee calculations until separately recovered by an unshown path. (source: YieldRouterVault.sol lines 23-25, 36-45, 47-56, 58-60)
    UNKNOWN: Whether assets left in an old strategy are recoverable is not established. (source: YieldRouterVault.sol lines 58-60; no external strategy implementation or migration procedure provided)

    ### 3. Deposit rounding can record zero shares for a non-zero ETH deposit
    OBSERVATION: `deposit()` requires `msg.value > 0` and mints `minted = totalShares == 0 ? msg.value : (msg.value * totalShares) / assetsBefore` using Solidity 0.8.24 integer division; it does not require `minted > 0`. (source: YieldRouterVault.sol lines 2, 27-34)
    INFERENCE: When `msg.value * totalShares` is less than `assetsBefore`, the computed `minted` is zero, so the deposit adds ETH to vault assets without adding shares for the depositor. (source: YieldRouterVault.sol lines 23-25, 27-34)
    UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

    ### 4. Withdrawal and harvest payouts depend on integer rounding and available liquid ETH
    OBSERVATION: `withdraw()` computes `payout = (shareAmount * totalAssets()) / totalShares` with integer division, sends `payout` via `call`, then decreases `shares[msg.sender]` and `totalShares`. (source: YieldRouterVault.sol lines 36-45)
    OBSERVATION: If vault ETH balance is below `payout`, `withdraw()` calls `strategy.withdraw(payout - address(this).balance)`. (source: YieldRouterVault.sol lines 38-40)
    OBSERVATION: `harvest()` pays `fee` from the vault with `payable(manager).call{value: fee}("")` and reverts on failure. (source: YieldRouterVault.sol lines 52-54)
    INFERENCE: Withdrawal payouts can be rounded down by integer division, leaving residual value for remaining shareholders, and both withdrawals and harvest fee payments depend on sufficient liquid ETH being available at the time of the external call. (source: YieldRouterVault.sol lines 36-45, 47-56)
    UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

    ## limits
    UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
    UNKNOWN: No strategy implementation, deployment state, transaction ordering, or reviewed runtime proof was provided, so actual user loss amounts, manager fee receipts, and asset recoverability could not be quantified. (source: supplied YieldRouterVault.sol only; no reviewed runtime proof matches the supplied source)
    OBSERVATION: This note covers only the money/economics angle from the supplied source and does not provide a merged panel ranking or fixes outside this angle. (source: task brief; supplied YieldRouterVault.sol)
