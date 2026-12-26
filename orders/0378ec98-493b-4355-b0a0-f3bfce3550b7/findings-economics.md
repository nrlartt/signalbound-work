# Economics Findings

## Findings

### 1. Donation-driven share inflation and first-depositor rounding loss (highest severity)

OBSERVATION: `depositQuota()` mints units as `msg.value` when `totalUnits == 0` and as `(msg.value * totalUnits) / totalDeposits` otherwise, then increases the caller's units, `totalUnits`, and `totalDeposits` (source: HeliumQuotaPool.sol lines 17-23).
OBSERVATION: `receive()` accepts plain ETH and increases `totalDeposits` by `msg.value` without minting units and without changing `totalUnits` (source: HeliumQuotaPool.sol lines 53-55).
OBSERVATION: `withdrawQuota(u)` computes `ethOut = (u * totalDeposits) / totalUnits`, reduces `unitsOf[msg.sender]`, `totalUnits`, and `totalDeposits` by the withdrawn amounts, then sends `ethOut` to the caller via a low-level call (source: HeliumQuotaPool.sol lines 29-38).
INFERENCE: Because `receive()` can raise `totalDeposits` while `totalUnits` remains unchanged, a state is reachable from source arithmetic where a small first deposit establishes 1:1 units and a subsequent direct ETH donation makes `totalDeposits` much larger than `totalUnits`, causing a later depositor's minted units `(msg.value * totalUnits) / totalDeposits` to round down to zero while their deposited wei is still added to `totalDeposits` (source: HeliumQuotaPool.sol lines 17-23, 53-55).
INFERENCE: Solidity 0.8.24 checked arithmetic constrains this path: `msg.value * totalUnits` in minting and `u * totalDeposits` in withdrawal revert on overflow, and `totalDeposits -= ethOut` reverts on underflow, so any concrete outcome depends on amounts, ordering, and sufficient contract ETH balance (source: HeliumQuotaPool.sol lines 2, 19, 32, 35).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 2. Socialized loss when officer leakage deduction reduces deposits without burning units

OBSERVATION: `deductLeakage(uint256 weiLoss)` requires `msg.sender == logisticsOfficer`, subtracts `weiLoss` from `totalDeposits`, and sends `weiLoss` ETH to `logisticsOfficer` without changing `totalUnits` or any `unitsOf` entry (source: HeliumQuotaPool.sol lines 46-51).
OBSERVATION: The withdrawal rate is computed from global accounting as `ethOut = (u * totalDeposits) / totalUnits` (source: HeliumQuotaPool.sol lines 7, 32).
INFERENCE: When `deductLeakage` lowers `totalDeposits` while `totalUnits` remains constant, every existing unit holder's redeemable ETH per unit decreases, meaning the deducted loss is socialized across all depositors rather than isolated to a specific account (source: HeliumQuotaPool.sol lines 7, 10, 32, 46-51).
INFERENCE: A depositor can lose redeemable ETH value without taking any action if the officer invokes `deductLeakage`; the supplied source places no on-chain cap, timelock, or unit-burn proportionality rule on that deduction, and a `weiLoss` larger than `totalDeposits` would revert under Solidity 0.8 checked subtraction (source: HeliumQuotaPool.sol lines 2, 46-51).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 3. Rounding-to-zero mint or withdrawal causes silent value loss

OBSERVATION: Unit minting uses integer division `(msg.value * totalUnits) / totalDeposits` and ETH redemption uses integer division `(u * totalDeposits) / totalUnits` (source: HeliumQuotaPool.sol lines 19, 32).
OBSERVATION: `depositQuota()` requires `msg.value > 0` but does not require the computed `u` to be non-zero, and it still adds the deposited wei to `totalDeposits` when `u == 0` (source: HeliumQuotaPool.sol lines 18-22).
OBSERVATION: `withdrawQuota()` requires `u > 0` and sufficient unit balance but does not require the computed `ethOut` to be non-zero before subtracting units and `totalDeposits` (source: HeliumQuotaPool.sol lines 31-35).
INFERENCE: A deposit that mints zero units leaves the depositor with no claim while increasing the pool accounting for existing unit holders, and a withdrawal with zero `ethOut` burns the caller's units for no ETH transfer value; both outcomes are source-observable value-loss cases caused by rounding (source: HeliumQuotaPool.sol lines 18-23, 31-35).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## Limits

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: No executable trace, test, deployment, or on-chain state was reviewed to confirm whether the donation-inflation sequence is economically practical for specific amounts or gas conditions. (source: supplied source only; no reviewed runtime proof, no test execution)
UNKNOWN: Actual ETH balance invariants (for example whether `totalDeposits` can diverge from contract balance through other value-transfer paths beyond the shown functions) were not independently verified beyond the visible accounting mutations. (source: HeliumQuotaPool.sol lines 17-23, 35, 48-49, 53-55; no runtime balance inspection)
UNKNOWN: The operational intent and off-chain controls around `logisticsOfficer` leakage deductions (expected frequency, authorization process, or compensating accounting) could not be established from source. (source: HeliumQuotaPool.sol lines 5, 13-15, 46-51; no external specification provided)
