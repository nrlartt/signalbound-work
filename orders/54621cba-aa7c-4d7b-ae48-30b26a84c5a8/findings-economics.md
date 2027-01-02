# Economics Findings — MarginVaultLite

## Findings

### 1. Unrestricted oracle replacement can redirect all value calculations
OBSERVATION: `setOracle` is `external` and assigns `oracle = IPriceOracle(nextOracle)` with no caller restriction. (source: MarginVaultLite.sol, lines 54-56)
OBSERVATION: `borrowUsd` uses `oracle.latestPrice()` to compute `maxBorrow` and gates borrowing. (source: MarginVaultLite.sol, lines 27-29)
OBSERVATION: `withdrawCollateral` uses `oracle.latestPrice()` to compute post-withdrawal `maxBorrow` and enforce health. (source: MarginVaultLite.sol, lines 38-40)
OBSERVATION: `liquidate` uses `oracle.latestPrice()` to determine whether a user is liquidatable and to compute `seizeEth`. (source: MarginVaultLite.sol, lines 44-47)
INFERENCE: Because the oracle price is the sole input for collateral valuation and liquidation sizing, any actor who can change the oracle can change who appears borrow-eligible or liquidatable and how much ETH a liquidation seizes, creating a direct economic loss risk for depositors/liquidated users. (source: MarginVaultLite.sol, lines 27-29, 38-40, 44-47, 54-56)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 2. Liquidation seizes ETH to caller without collecting repayment value
OBSERVATION: `liquidate` takes `user` and `repayUsd`, checks health using oracle price, computes `seizeEth`, decreases `debtUsd[user]` and `collateralEth[user]`, then sends `seizeEth` to `msg.sender` via `call{value: seizeEth}`. (source: MarginVaultLite.sol, lines 43-52)
OBSERVATION: No function in the contract receives USD, a debt token, or any other repayment asset from the liquidator; `liquidate` is not payable and has no ERC20 transfer-in. (source: MarginVaultLite.sol, lines 43-52; full contract lines 1-57)
INFERENCE: A caller can reduce a target's recorded debt and receive the target's collateral ETH without providing on-chain repayment value, which is a direct economic extraction path against collateral holders when the liquidation condition is satisfied. (source: MarginVaultLite.sol, lines 43-52)
UNKNOWN: Whether off-chain settlement or an external repayment mechanism is intended to compensate for this missing on-chain repayment cannot be established from the supplied source. (source: MarginVaultLite.sol, lines 1-57; no external integration/spec provided)

### 3. Borrowing records debt but transfers no value to borrower
OBSERVATION: `borrowUsd` computes `maxBorrow`, requires `debtUsd[msg.sender] + usdAmount <= maxBorrow`, then increments `debtUsd[msg.sender]` by `usdAmount`. (source: MarginVaultLite.sol, lines 26-31)
OBSERVATION: `borrowUsd` contains no ETH transfer, token transfer, or return of funds to `msg.sender`. (source: MarginVaultLite.sol, lines 26-31)
INFERENCE: A user who calls `borrowUsd` takes on recorded debt without receiving an on-chain asset from this contract, which can cause economic loss (debt burden/reduced withdrawable capacity) with no corresponding receipt. (source: MarginVaultLite.sol, lines 26-31, 38-40)
UNKNOWN: Whether debt accounting is meant to be settled by an off-chain or separate-contract USD transfer cannot be established from the supplied source. (source: MarginVaultLite.sol, lines 1-57; no external integration/spec provided)

### 4. Oracle price of zero breaks liquidation math and distorts solvency
OBSERVATION: `maxBorrow` is computed as `(collateralEth[...] * price * collateralFactorBps) / 10000` in borrow, withdraw, and liquidate. (source: MarginVaultLite.sol, lines 28, 39, 45)
OBSERVATION: `liquidate` computes `seizeEth` as `(repayUsd * (10000 + liquidationBonusBps)) / (price * 10000)`, which divides by `price`. (source: MarginVaultLite.sol, line 47)
INFERENCE: If `latestPrice()` returns zero, borrow/withdraw health limits collapse to zero and liquidation seizure calculation reverts on division by zero, causing denial of normal economic operations and blocking liquidation-based recovery at that price. (source: MarginVaultLite.sol, lines 28, 39, 45, 47)
UNKNOWN: The oracle's price bounds, decimals, staleness behavior, and failure modes cannot be established because `IPriceOracle` is only an interface in the supplied source. (source: MarginVaultLite.sol, lines 4-6; no oracle implementation provided)

### 5. Withdraw health check depends on mutable oracle at withdrawal time
OBSERVATION: `withdrawCollateral` sends ETH to `msg.sender` before updating `collateralEth` and before the final oracle-based health check. (source: MarginVaultLite.sol, lines 33-41)
OBSERVATION: The final health check re-reads `oracle.latestPrice()` and reverts with `"health fail"` if `debtUsd[msg.sender]` exceeds the recomputed `maxBorrow`. (source: MarginVaultLite.sol, lines 38-40)
INFERENCE: A user attempting a withdrawal can lose gas and fail to withdraw if the oracle price moves (or is changed) between their expectation and execution, even when their previously recorded collateral was sufficient; the economic effect is availability/solvency-gating risk, not an observed ETH drain from this ordering alone. (source: MarginVaultLite.sol, lines 33-41, 54-56)
UNKNOWN: Whether the call-before-state-update ordering enables reentrancy-driven economic extraction cannot be established from this economics-only review without a trace through reentrant entry points and final balances. (source: MarginVaultLite.sol, lines 33-41; no independent PoC)

## Limits
OBSERVATION: This review covered only the supplied `MarginVaultLite.sol` source and the paid brief; no other files, tests, deployment scripts, or oracle implementations were provided. (source: supplied brief; MarginVaultLite.sol, lines 1-57)
UNKNOWN: Actual deployed oracle address, oracle decimals/units, admin key management, and any off-chain USD settlement process were not available for verification. (source: supplied brief; MarginVaultLite.sol, lines 4-6, 16-19, 54-56)
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploitation or safety claim is asserted as proven. (source: supplied brief semantic evidence policy)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
OBSERVATION: This note reports only the economics/money-flow angle and does not provide a full permissions, math, or reentrancy audit. (source: step 3 brief: "Read the code for the money: who can take what, when, and what a user loses when the logic is wrong.")
