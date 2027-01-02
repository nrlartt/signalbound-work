# Audit Report: MarginVaultLite.sol (Judge Merge)

OBSERVATION: This step reviewed the four specialist notes (findings-math.md, findings-permissions.md, findings-control.md, findings-economics.md) and the supplied MarginVaultLite.sol excerpt they cite; no code was compiled, run, deployed, or tested. (source: supplied brief; carried findings-math.md, findings-permissions.md, findings-control.md, findings-economics.md)
UNKNOWN: No reviewed runtime proof record was supplied for this source, so no exploit, drain, wraparound, or reentrancy impact is established. (source: supplied brief semantic evidence policy; carried notes report 0 source-bound reviewed records)

## Findings (ranked worst first)

### 1. Unrestricted oracle replacement — MarginVaultLite.sol lines 54-56, 27, 38, 44-47
OBSERVATION: `setOracle(address nextOracle)` is external and assigns `oracle = IPriceOracle(nextOracle)` with no caller check (lines 54-56), while `borrowUsd`/`withdrawCollateral`/`liquidate` use `oracle.latestPrice()` for valuation (lines 27, 38, 44-47); `admin` is stored (lines 9, 16-19) but never used for authorization. (source: MarginVaultLite.sol lines 9, 16-19, 27, 38, 44-47, 54-56; findings-permissions.md; findings-economics.md)
INFERENCE: Any caller can change the oracle address, so the oracle-selection permission boundary is not enforced in code. (source: MarginVaultLite.sol lines 54-56, 27, 38, 44)
INFERENCE: Defensive fix: restrict oracle updates to an authorized role, reject zero address, and add oracle sanity/staleness checks. (source: MarginVaultLite.sol lines 54-56; defensive recommendation)
UNKNOWN: Whether the oracle should be admin-restricted or governed by another mechanism cannot be established from the supplied source. (source: supplied Solidity source and brief; no specification or deployment configuration provided)

### 2. Liquidation seizes ETH without on-chain repayment — MarginVaultLite.sol lines 43-52
OBSERVATION: `liquidate` checks health (lines 44-46), computes `seizeEth` (line 47), subtracts `debtUsd[user]` and `collateralEth[user]` (lines 48-49), then sends `seizeEth` to `msg.sender` (lines 50-51) with no token/USD transfer-in and no payable repayment path. (source: MarginVaultLite.sol lines 43-52; findings-economics.md)
INFERENCE: A caller can reduce a target's recorded debt and receive the target's collateral ETH without providing on-chain repayment value, which is a money-flow defect hypothesis, not a proven drain. (source: MarginVaultLite.sol lines 43-52)
UNKNOWN: Whether off-chain settlement or an external repayment mechanism is intended cannot be established. (source: MarginVaultLite.sol lines 1-57; brief; no spec/integration)

### 3. Withdraw uses call-before-update ordering — MarginVaultLite.sol lines 33-41
OBSERVATION: `withdrawCollateral` checks balance (line 34), performs `msg.sender.call{value: ethAmount}` (line 35), requires success (line 36), then decrements collateral (line 37) and performs a final oracle health check (lines 38-40). (source: MarginVaultLite.sol lines 33-41; findings-control.md; findings-math.md)
INFERENCE: The external ETH transfer at line 35 occurs before the collateral decrement at line 37 and before the final health check at lines 38-40, so a contract caller's fallback/receive could reenter contract functions while storage still reflects pre-decrement collateral; this is a call-before-update ordering concern. (source: MarginVaultLite.sol lines 34-40)
INFERENCE: Because Solidity 0.8 arithmetic is checked by default, a reentrant path that causes the subtraction at line 37 to underflow would revert on unwind; this source observation constrains but does not establish runtime impact. (source: MarginVaultLite.sol lines 2, 35-37)
INFERENCE: Defensive fix: apply checks-effects-interactions (decrement/update health before external call) or add a reentrancy guard. (source: MarginVaultLite.sol lines 33-41; defensive recommendation)
UNKNOWN: Whether any concrete reentrant trace can reach an inconsistent state through the withdraw ordering at lines 33-41 is not established from source review alone. (source: MarginVaultLite.sol lines 33-41; supplied source and limited proof catalogue; no independent PoC)

### 4. Borrow records debt without delivering value — MarginVaultLite.sol lines 26-31
OBSERVATION: `borrowUsd` computes/checks `maxBorrow` (lines 27-29) then increments `debtUsd[msg.sender]` (line 30) with no ETH/token transfer to the caller. (source: MarginVaultLite.sol lines 26-31; findings-economics.md)
INFERENCE: A user who calls `borrowUsd` takes on recorded debt without receiving an on-chain asset from this contract, which can cause economic loss (debt burden/reduced withdrawable capacity) with no corresponding receipt. (source: MarginVaultLite.sol lines 26-31, 38-40)
UNKNOWN: Whether debt accounting is meant to be settled by an off-chain or separate-contract USD transfer cannot be established from the supplied source. (source: MarginVaultLite.sol lines 1-57; no external integration/spec provided)

### 5. Zero-price/units assumptions can revert or distort accounting — MarginVaultLite.sol lines 4-6, 27-30, 38-40, 44-49
OBSERVATION: `maxBorrow` uses `(collateralEth * price * collateralFactorBps) / 10000` (lines 28, 39, 45) and `liquidate` computes `seizeEth` dividing by `price * 10000` (line 47) with no zero-price guard and no explicit unit convention. (source: MarginVaultLite.sol lines 4-6, 27-30, 38-40, 44-49; findings-math.md; findings-economics.md)
INFERENCE: A zero price would revert liquidation at division and collapse borrow limits; unit/decimal mismatch would distort limits/seizure. Solidity 0.8 checked arithmetic reverts on underflow/overflow, not wraparound. (source: MarginVaultLite.sol lines 2, 28, 39, 45, 47-49)
UNKNOWN: Oracle decimals, bounds, staleness, and zero-price behavior cannot be established. (source: MarginVaultLite.sol lines 4-6; no oracle implementation/tests)

### 6. Unused admin role — MarginVaultLite.sol lines 9, 16-19
OBSERVATION: `admin` is declared (line 9) and assigned in constructor (lines 16-19) but never used in authorization checks. (source: MarginVaultLite.sol lines 9, 16-19, 21-56; findings-permissions.md)
INFERENCE: This is an incomplete access-control design signal, not a standalone exploit. (source: MarginVaultLite.sol lines 9, 16-19, 54-56)

## Limits
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Oracle implementation, price units/decimals, deployment config, intended repayment/role model, and runtime behavior were not available. (source: supplied brief; MarginVaultLite.sol lines 4-6, 16-19; no tests/spec/oracle code)
UNKNOWN: No independent reentrant trace was reproduced; conclusions are source-review hypotheses only. (source: carried notes; no execution environment)
