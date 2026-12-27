# Findings — Arithmetic / Number Travel

## Findings

### 1. First-mint share inflation via pre-existing ETH balance (mintBonds)
OBSERVATION: `mintBonds` computes `balBefore = address(this).balance - msg.value` and mints `minted = totalBonds == 0 ? msg.value : (msg.value * totalBonds) / balBefore`, then increases `bondBalance[msg.sender]` and `totalBonds` by `minted`. (source: PeljesacSaltBondPool.sol, lines 24-27)
OBSERVATION: When `totalBonds == 0`, the formula returns `msg.value` regardless of `balBefore`, so any ETH already held by the contract before that first mint is not represented in the minted bond amount. (source: PeljesacSaltBondPool.sol, lines 24-25)
OBSERVATION: When `totalBonds != 0`, the formula uses `balBefore` (the contract balance excluding the current deposit, including any previously present ETH) as the divisor for pricing new bonds. (source: PeljesacSaltBondPool.sol, lines 24-25)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 2. Redemption payout uses full contract balance and ignores `pendingFees` (redeemBonds)
OBSERVATION: `redeemBonds` computes `payout = (amt * address(this).balance) / totalBonds` and transfers `payout` to the caller, reducing `bondBalance` and `totalBonds` by `amt`. (source: PeljesacSaltBondPool.sol, lines 37-41)
OBSERVATION: The contract declares `pendingFees` as state but no supplied function reads or updates `pendingFees` in the payout calculation or elsewhere. (source: PeljesacSaltBondPool.sol, lines 7, 33-42)
UNKNOWN: Whether `pendingFees` is set by code outside the supplied source, or whether any fee-leak scenario is reachable in deployment, could not be established. (source: supplied PeljesacSaltBondPool.sol only; no external contracts or deployment context provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 3. Integer-division rounding in mint and redeem paths
OBSERVATION: Both `mintBonds` and `redeemBonds` use Solidity integer division (`/`) for `minted` and `payout` calculations. (source: PeljesacSaltBondPool.sol, lines 25, 37)
OBSERVATION: The contract uses Solidity `^0.8.24`, and the observed arithmetic operations are not inside an `unchecked` block. (source: PeljesacSaltBondPool.sol, lines 2, 24-29, 37-40)
UNKNOWN: A quantified worst-case rounding loss for realistic deployment parameters could not be established. (source: supplied source only; no tests, parameters, or runtime traces provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 4. Division-by-zero revert edges
OBSERVATION: `redeemBonds` divides by `totalBonds` at payout calculation with no explicit zero guard. (source: PeljesacSaltBondPool.sol, line 37)
OBSERVATION: `mintBonds` divides by `balBefore` only in the `totalBonds != 0` branch. (source: PeljesacSaltBondPool.sol, line 25)
OBSERVATION: Under Solidity 0.8.24 checked arithmetic, a zero divisor would revert the transaction rather than produce an invalid value. (source: PeljesacSaltBondPool.sol, lines 2, 25, 37)
UNKNOWN: Whether any state path can produce `totalBonds > 0` with zero backing ETH balance (causing mint division-by-zero) could not be established. (source: supplied source only; no state-transition proof or runtime trace)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 5. Checked uint64 timestamp/lock arithmetic
OBSERVATION: `mintBonds` stores `unlockAt[msg.sender] = uint64(block.timestamp) + lockSeconds`, where `lockSeconds` is a `uint64` input. (source: PeljesacSaltBondPool.sol, lines 22, 29)
OBSERVATION: The contract is compiled under Solidity `^0.8.24` and the addition/cast are not in an `unchecked` block. (source: PeljesacSaltBondPool.sol, lines 2, 29)
UNKNOWN: Whether extreme `lockSeconds` or future timestamp values can be supplied in a realistic deployment to trigger revert was not established. (source: supplied source only; no deployment parameters or execution environment)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## Limits
OBSERVATION: This review covered only arithmetic/number-travel behavior visible in the supplied `PeljesacSaltBondPool.sol` source (rounding, precision, division by zero, and input-to-balance value flow). (source: PeljesacSaltBondPool.sol, lines 1-49)
UNKNOWN: No compilation, execution, fuzzing, symbolic execution, or on-chain state inspection was performed. (source: task constraint; no runtime artifacts provided)
UNKNOWN: Access-control, pause-policy, reentrancy, and broader liveness impacts were not assessed except where arithmetic behavior was directly visible. (source: specialist angle boundary; PeljesacSaltBondPool.sol)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
