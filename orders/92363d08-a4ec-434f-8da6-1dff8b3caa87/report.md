# SalternHarvestEscrow Audit

## Scope

OBSERVATION: The reviewed artifact is the single Solidity contract `SalternHarvestEscrow` supplied in the brief; no other files were provided. (source: supplied brief Solidity excerpt)
OBSERVATION: The contract declares `pragma solidity ^0.8.24` and stores `masterSaltier`, `brineDeposits`, `nonces`, and `totalVaultBalance`. (source: SalternHarvestEscrow.sol supplied brief, lines 2, 5-8)
UNKNOWN: No deployment address, tests, compiler output, execution trace, or reviewed runtime proof record was supplied. (source: supplied brief only)

## Findings (ranked worst first)

### 1. Unrestricted delegatecall maintenance hook (SalternHarvestEscrow.sol, lines 21-24)
OBSERVATION: `executeMaintenance(address helper, bytes calldata data)` is `external` with no access control and executes `(bool ok, ) = helper.delegatecall(data); require(ok, "helper failed");`. (source: SalternHarvestEscrow.sol supplied brief, lines 21-24)
OBSERVATION: `masterSaltier` occupies contract storage and is set in the constructor; the contract also holds ETH via deposits. (source: SalternHarvestEscrow.sol supplied brief, lines 5, 10-12, 14-18)
INFERENCE: Because delegatecall runs callee code in this contract's storage/ETH context, a caller-controlled helper and calldata is a high-risk storage-control and ETH-handling hypothesis. (source: OBSERVATION lines 21-24; OBSERVATION lines 5, 10-12, 14-18)
UNKNOWN: No reviewed source-bound proof record shows a complete end-to-end exploit path for this specific source. (source: supplied brief; no reviewed runtime proof record)

### 2. Unchecked depositor accounting in fastWithdraw (SalternHarvestEscrow.sol, lines 27-34)
OBSERVATION: `fastWithdraw(uint256 amount)` subtracts `brineDeposits[msg.sender] -= amount` inside an `unchecked` block. (source: SalternHarvestEscrow.sol supplied brief, lines 28-30)
OBSERVATION: It then sends ETH with `msg.sender.call{value: amount}("")` and afterward executes `totalVaultBalance -= amount` outside `unchecked`. (source: SalternHarvestEscrow.sol supplied brief, lines 31-33)
INFERENCE: The unchecked subtraction bypasses Solidity 0.8 underflow checks for the depositor mapping, creating an accounting-inconsistency hypothesis. (source: OBSERVATION lines 28-30; OBSERVATION line 2)
INFERENCE: The post-call `totalVaultBalance -= amount` remains checked in Solidity 0.8, so an underflow there would revert the entire call and roll back state and the ETH transfer. (source: OBSERVATION line 33; OBSERVATION line 2)
UNKNOWN: No reviewed proof record demonstrates a complete withdrawal path that avoids the checked `totalVaultBalance` subtraction revert. (source: supplied brief; no reviewed runtime proof record)

### 3. Predictable bonus selection input (SalternHarvestEscrow.sol, lines 37-43)
OBSERVATION: `drawHarvestBonus(address[] calldata harvesters)` is restricted to `masterSaltier` and computes `idx` from `keccak256(abi.encodePacked(block.timestamp, block.prevrandao)) % harvesters.length`, then pays `address(this).balance / 10`. (source: SalternHarvestEscrow.sol supplied brief, lines 37-42)
OBSERVATION: The function does not check that `harvesters.length > 0`. (source: SalternHarvestEscrow.sol supplied brief, lines 37-40)
INFERENCE: Winner selection uses public block data rather than a secret commitment, making fairness/predictability a hypothesis dependent on environment. (source: OBSERVATION lines 39-40)
UNKNOWN: Practical predictability/manipulation on the intended chain and the operational impact of a zero-length harvester list are not established. (source: supplied brief; no deployment/runtime evidence)

## What Could Not Be Checked

OBSERVATION: Review was limited to static reading of the supplied source excerpt. (source: supplied brief)
UNKNOWN: Compiler behavior, deployment configuration, access-control expectations beyond code, and interaction with other contracts were not checked. (source: no compiler output, deployment data, or additional files supplied)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
