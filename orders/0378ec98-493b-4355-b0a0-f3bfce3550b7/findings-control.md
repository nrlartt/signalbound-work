# Control-Flow Shape Findings (HeliumQuotaPool)

## Findings

### 1. External call to caller-controlled address in withdrawQuota
OBSERVATION: `withdrawQuota` checks notice expiry and balance at lines 30-31, computes `ethOut` at line 32, updates `unitsOf[msg.sender]`, `totalUnits`, and `totalDeposits` at lines 33-35, then performs an external call `payable(msg.sender).call{value: ethOut}("")` at line 36 and requires success at line 37. (source: HeliumQuotaPool.sol lines 29-38)
OBSERVATION: The contract declares `pragma solidity ^0.8.24` and contains no `unchecked` blocks in the supplied source. (source: HeliumQuotaPool.sol lines 2, 17-55)
INFERENCE: The withdraw path follows checks-effects-interactions ordering for the tracked accounting state before transferring ETH, but it still hands execution control to `msg.sender` at line 36 and the contract has no reentrancy guard, creating a reentrancy surface during the external call. (source: HeliumQuotaPool.sol lines 29-38)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 2. External call to logistics officer in deductLeakage
OBSERVATION: `deductLeakage` checks `msg.sender == logisticsOfficer` at line 47, decreases `totalDeposits` at line 48, then performs an external call `payable(logisticsOfficer).call{value: weiLoss}("")` at line 49 and requires success at line 50. (source: HeliumQuotaPool.sol lines 46-51)
INFERENCE: Accounting state is reduced before the external call, but control is transferred to `logisticsOfficer` at line 49; if that address is a contract, code execution can occur during this call. (source: HeliumQuotaPool.sol lines 47-50)
UNKNOWN: Whether `logisticsOfficer` can be a contract address that reenters this contract was not established from the supplied source or brief. (source: HeliumQuotaPool.sol lines 5, 13-15, 46-51; supplied brief only)

### 3. No loops or unbounded iteration
OBSERVATION: The supplied contract contains no `for`, `while`, or `do` loops and no recursive internal function calls; each function performs fixed-step scalar/mapping operations. (source: HeliumQuotaPool.sol lines 1-56)
INFERENCE: No non-terminating loop or unbounded-iteration control-flow shape is visible in the supplied source. (source: HeliumQuotaPool.sol lines 1-56)

### 4. External ETH entry point mutates accounting state
OBSERVATION: `receive()` is `external payable` and increases `totalDeposits` by `msg.value` at line 54 without making an external call. (source: HeliumQuotaPool.sol lines 53-55)
OBSERVATION: `depositQuota()` is `external payable`, requires `msg.value > 0` at line 18, computes units at line 19, updates `unitsOf`, `totalUnits`, and `totalDeposits` at lines 20-22, and makes no external call. (source: HeliumQuotaPool.sol lines 17-23)
INFERENCE: ETH can enter through both `depositQuota()` and `receive()`, and both mutate shared deposit accounting in fixed-step control flow without external calls. (source: HeliumQuotaPool.sol lines 17-23, 53-55)

## Limits
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploit or drain was proven or disproven by execution. (source: supplied source and limited proof catalogue; no independent PoC)
UNKNOWN: Reentrancy reachability across all public/external entry points (`depositQuota`, `requestRelease`, `withdrawQuota`, `transferUnits`, `deductLeakage`, `receive`) was not exhaustively traced with an executable proof. (source: HeliumQuotaPool.sol lines 17-55; no independent PoC)
UNKNOWN: Compiler/runtime behavior beyond the supplied Solidity 0.8.24 source (optimizer settings, deployment bytecode, and deployed officer address type) could not be checked from this angle. (source: supplied brief and HeliumQuotaPool.sol lines 1-56 only)
