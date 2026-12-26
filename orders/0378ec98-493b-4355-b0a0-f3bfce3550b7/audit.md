# HeliumQuotaPool Audit

## Findings (worst first)

### 1. First-depositor donation inflation
OBSERVATION: `depositQuota()` mints `msg.value` units when `totalUnits == 0`, otherwise `(msg.value * totalUnits) / totalDeposits`, then increases caller units, `totalUnits`, and `totalDeposits`. (source: supplied contract, `depositQuota` function)
OBSERVATION: `receive()` increases `totalDeposits` by `msg.value` without minting units or changing `totalUnits`. (source: supplied contract, `receive` function)
INFERENCE: A small first deposit can establish 1:1 units, then a direct ETH donation can make `totalDeposits` much larger than `totalUnits`, causing a later depositor's minted units to round down to zero while their wei still increases pool accounting. (source: supplied contract, `depositQuota` and `receive` functions)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 2. Socialized loss from `deductLeakage`
OBSERVATION: `deductLeakage(uint256 weiLoss)` requires `msg.sender == logisticsOfficer`, subtracts `weiLoss` from `totalDeposits`, and sends `weiLoss` ETH to `logisticsOfficer` without changing `totalUnits` or any `unitsOf` entry. (source: supplied contract, `deductLeakage` function)
OBSERVATION: Withdrawal value is computed as `(u * totalDeposits) / totalUnits`. (source: supplied contract, `withdrawQuota` function)
INFERENCE: Reducing `totalDeposits` while `totalUnits` stays constant lowers redeemable ETH per unit for all unit holders, socializing the deducted loss. (source: supplied contract, `deductLeakage` and `withdrawQuota` functions)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 3. Unconstrained officer custody and no rotation path
OBSERVATION: `deductLeakage` has no cap, allowance, accounting check, or second authorization before transferring ETH to `logisticsOfficer`. (source: supplied contract, `deductLeakage` function)
OBSERVATION: `logisticsOfficer` is set only in the constructor to `msg.sender`; no function changes it. (source: supplied contract, constructor)
INFERENCE: A compromised or malicious officer can reduce pool accounting and withdraw arbitrary ETH up to the contract balance, and there is no on-chain path to rotate the role. (source: supplied contract, constructor and `deductLeakage` function)
UNKNOWN: Whether `logisticsOfficer` is an EOA, multisig, or contract, and whether off-chain controls constrain `deductLeakage`, could not be established from the supplied source. (source: supplied contract only; no deployment or governance context provided)

### 4. Rounding-to-zero value loss
OBSERVATION: `depositQuota()` requires `msg.value > 0` but does not require computed `u` to be non-zero, and still adds deposited wei to `totalDeposits` when `u == 0`. (source: supplied contract, `depositQuota` function)
OBSERVATION: `withdrawQuota()` requires `u > 0` but does not require computed `ethOut` to be non-zero before subtracting units and `totalDeposits`. (source: supplied contract, `withdrawQuota` function)
INFERENCE: A zero-unit deposit leaves the depositor with no claim while increasing pool accounting, and a zero-`ethOut` withdrawal burns units for no ETH transfer value. (source: supplied contract, `depositQuota` and `withdrawQuota` functions)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 5. Reentrancy surface during external calls
OBSERVATION: `withdrawQuota` updates `unitsOf[msg.sender]`, `totalUnits`, and `totalDeposits` before calling `payable(msg.sender).call{value: ethOut}("")`. (source: supplied contract, `withdrawQuota` function)
OBSERVATION: `deductLeakage` reduces `totalDeposits` before calling `payable(logisticsOfficer).call{value: weiLoss}("")`. (source: supplied contract, `deductLeakage` function)
INFERENCE: Both paths transfer control to an external address after accounting mutation and the contract has no reentrancy guard, creating a reentrancy surface. (source: supplied contract, `withdrawQuota` and `deductLeakage` functions)
UNKNOWN: Reentrancy reachability across all public/external entry points was not exhaustively traced with an executable proof. (source: supplied contract; no independent PoC)

## What could not be checked
OBSERVATION: The carried input included findings-permissions.md, findings-math.md, findings-economics.md, and findings-control.md, but no timing specialist note. (source: carried input file list)
UNKNOWN: Timing and notice-period claims, including bypass via `transferUnits` and uncleared `noticeEnds`, could not be verified from the supplied notes. (source: carried input file list; no timing note provided)
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploit, drain, wraparound, or reentrancy impact was proven or disproven by execution. (source: supplied source and limited proof catalogue; no independent PoC)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)