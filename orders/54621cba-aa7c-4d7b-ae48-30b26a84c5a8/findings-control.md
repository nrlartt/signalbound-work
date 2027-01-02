# Control Flow Findings

## Findings

### 1. Withdraw performs external ETH transfer before collateral decrement and final health check
OBSERVATION: `withdrawCollateral` checks `collateralEth[msg.sender] >= ethAmount` at line 34, performs an external call `(bool ok,) = msg.sender.call{value: ethAmount}("")` at line 35, requires success at line 36, decrements `collateralEth[msg.sender]` at line 37, reads `oracle.latestPrice()` at line 38, computes `maxBorrow` at line 39, and requires `debtUsd[msg.sender] <= maxBorrow` at line 40. (source: MarginVaultLite.sol, lines 33-41)
INFERENCE: The external ETH transfer at line 35 occurs before the collateral decrement at line 37 and before the final health check at lines 38-40, so a contract caller's fallback/receive could reenter contract functions while storage still reflects pre-decrement collateral; this is a call-before-update ordering concern from the control-flow angle. (source: MarginVaultLite.sol, lines 34-40)
OBSERVATION: The contract uses `pragma solidity ^0.8.24` at line 2, and the subtraction `collateralEth[msg.sender] -= ethAmount` at line 37 is not inside an `unchecked` block. (source: MarginVaultLite.sol, lines 2, 37)
INFERENCE: Because Solidity 0.8 arithmetic is checked by default, a reentrant path that causes the subtraction at line 37 to underflow would revert on unwind; this source observation constrains but does not establish runtime impact. (source: MarginVaultLite.sol, lines 2, 35-37)

### 2. Liquidation updates accounting before external ETH transfer
OBSERVATION: `liquidate` reads `oracle.latestPrice()` at line 44, computes `maxBorrow` at line 45, requires `debtUsd[user] > maxBorrow` at line 46, computes `seizeEth` at line 47, decrements `debtUsd[user]` at line 48, decrements `collateralEth[user]` at line 49, performs an external call `(bool ok,) = msg.sender.call{value: seizeEth}("")` at line 50, and requires success at line 51. (source: MarginVaultLite.sol, lines 43-52)
INFERENCE: The liquidation path updates debt and collateral at lines 48-49 before the external ETH transfer at line 50, so it does not show the same call-before-update ordering observed in `withdrawCollateral`. (source: MarginVaultLite.sol, lines 47-51)

### 3. External dependency and call points in control flow
OBSERVATION: `borrowUsd` makes an external view call to `oracle.latestPrice()` at line 27 before updating `debtUsd[msg.sender]` at line 30. (source: MarginVaultLite.sol, lines 26-31)
OBSERVATION: `withdrawCollateral` makes an external view call to `oracle.latestPrice()` at line 38 after the external ETH transfer at line 35 and after the collateral decrement at line 37. (source: MarginVaultLite.sol, lines 33-41)
OBSERVATION: `liquidate` makes an external view call to `oracle.latestPrice()` at line 44 before state updates at lines 48-49 and before the external ETH transfer at line 50. (source: MarginVaultLite.sol, lines 43-52)
OBSERVATION: `setOracle` assigns `oracle = IPriceOracle(nextOracle)` at line 55 with no source-visible access control check in the function body. (source: MarginVaultLite.sol, lines 54-56)
INFERENCE: The oracle is an external dependency used in borrow, withdraw, and liquidation control flow, and its address can be changed by `setOracle`; oracle behavior and authorization implications are external to this control-flow shape review and cannot be fully assessed here. (source: MarginVaultLite.sol, lines 4-6, 10, 27, 38, 44, 54-56)

### 4. No source-visible loops or recursion
OBSERVATION: The supplied contract contains no `for` loop, no `while` loop, and no self-call or recursive function pattern in the visible source. (source: MarginVaultLite.sol, lines 1-57)
INFERENCE: No source-visible unbounded loop exists in this contract. (source: MarginVaultLite.sol, lines 1-57)

## Limits
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Whether any concrete reentrant trace can reach an inconsistent state through the withdraw ordering at lines 33-41 is not established from source review alone. (source: MarginVaultLite.sol, lines 33-41; supplied source and limited proof catalogue; no independent PoC)
UNKNOWN: The runtime behavior of the external oracle contract behind `IPriceOracle.latestPrice()` (including revert behavior or returned values) cannot be established from the supplied source. (source: MarginVaultLite.sol, lines 4-6, 10, 27, 38, 44)
UNKNOWN: Authorization and economic/price-manipulation implications of `setOracle` and oracle use are outside this control-flow/reentrancy angle and were not assessed. (source: MarginVaultLite.sol, lines 27, 38, 44, 54-56)
