# findings-permissions.md

## findings

OBSERVATION: `deductLeakage(uint256 weiLoss)` is callable only by `logisticsOfficer` and directly sends `weiLoss` ETH to `logisticsOfficer` while reducing `totalDeposits` by the same amount. (source: supplied contract, `deductLeakage` function)

OBSERVATION: `deductLeakage` has no cap, allowance, accounting check, or second authorization before transferring ETH to `logisticsOfficer`. (source: supplied contract, `deductLeakage` function)

INFERENCE: A compromised or malicious `logisticsOfficer` can reduce pool accounting and withdraw arbitrary ETH up to the contract balance without an independent approval or limit. (source: supplied contract, `deductLeakage` function)

OBSERVATION: `logisticsOfficer` is set only in the constructor to `msg.sender`; no function changes it. (source: supplied contract, constructor)

INFERENCE: There is no two-step or delayed transfer mechanism for `logisticsOfficer`, and no on-chain path to rotate the role if the original deployer key is compromised. (source: supplied contract, constructor and absence of officer-transfer function)

OBSERVATION: `receive()` increases `totalDeposits` without minting units or updating `totalUnits`. (source: supplied contract, `receive` function)

INFERENCE: ETH sent through `receive()` can increase accounting backing without corresponding unit claims, which may affect custody and redemption accounting. (source: supplied contract, `receive` function and `depositQuota` function)

## limits

UNKNOWN: Whether `logisticsOfficer` is an EOA, multisig, or contract, and whether off-chain controls constrain `deductLeakage`, could not be established from the supplied source. (source: supplied contract only; no deployment or governance context provided)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
