# Permissions findings

## findings

OBSERVATION: `migrateStrategy(address nextStrategy)` is declared `external` on lines 59-61 and assigns `strategy = IStrategy(nextStrategy)` with no `require`, no role check, and no `msg.sender` comparison. (source: YieldRouterVault.sol, lines 59-61)
INFERENCE: From the supplied source, the strategy-migration path has no access control restricting callers; any caller can invoke it to change the `strategy` state variable used by `totalAssets()` and `withdraw()`. (source: YieldRouterVault.sol, lines 13-14, 25-27, 37-44, 59-61)
UNKNOWN: Whether unrestricted strategy migration is intended by the design could not be established. (source: supplied source only; no specification, tests, or deployment context provided)

OBSERVATION: `harvest()` is declared `external` on lines 48-57 with no caller restriction; when `current > lastReportedAssets` it computes `fee = (gain * performanceFeeBps) / 10000` and executes `payable(manager).call{value: fee}("")`. (source: YieldRouterVault.sol, lines 48-57)
INFERENCE: From the supplied source, the harvest path is not role-gated; any caller can trigger the fee-calculation and transfer-to-`manager` code path when the gain condition holds, while the recipient is fixed to the stored `manager` address. (source: YieldRouterVault.sol, lines 13, 48-57)
UNKNOWN: Whether permissionless harvest triggering is intended could not be established. (source: supplied source only; no specification, tests, or deployment context provided)

OBSERVATION: `manager` is set only in the constructor as `msg.sender` on lines 20-23, and no function in the contract assigns a new value to `manager`. (source: YieldRouterVault.sol, lines 13, 20-23)
INFERENCE: From the supplied source, there is no manager-rotation, renouncement, or authorization-transfer path; manager authority/recipient identity is fixed after construction. (source: YieldRouterVault.sol, lines 13, 20-23, 54)
UNKNOWN: Whether immutable manager ownership is intended could not be established. (source: supplied source only; no specification, tests, or deployment context provided)

OBSERVATION: `performanceFeeBps` is initialized to `1000` on line 15 and is publicly readable, but no function in the contract updates `performanceFeeBps`. (source: YieldRouterVault.sol, lines 15, 48-57)
INFERENCE: From the supplied source, there is no authorized or unauthorized runtime path to change the performance fee rate; the value remains the constructor-time/default value. (source: YieldRouterVault.sol, lines 15, 52-53)
UNKNOWN: Whether a fixed performance fee rate is intended could not be established. (source: supplied source only; no specification, tests, or deployment context provided)

OBSERVATION: `deposit()` (lines 29-35) and `withdraw(uint256 shareAmount)` (lines 37-46) are `external` functions with no role-based access control; `deposit()` requires `msg.value > 0`, and `withdraw()` requires `shares[msg.sender] >= shareAmount`. (source: YieldRouterVault.sol, lines 29-46)
INFERENCE: From the supplied source, deposit and withdrawal entry points are publicly callable but are constrained by caller-supplied ETH and caller-owned share balance rather than by a privileged role; this is an access pattern tied to the caller's own position. (source: YieldRouterVault.sol, lines 29-46)
UNKNOWN: Whether additional access restrictions (such as allowlists, pause controls, or role gates) were intended for deposits or withdrawals could not be established. (source: supplied source only; no specification, tests, or deployment context provided)

OBSERVATION: The contract declares `receive() external payable {}` on line 63 with no access control. (source: YieldRouterVault.sol, line 63)
INFERENCE: From the supplied source, any account or contract can send ETH directly to the contract via the receive path, which changes `address(this).balance` without minting shares. (source: YieldRouterVault.sol, lines 25-27, 63)
UNKNOWN: Whether unrestricted direct ETH receipt is intended could not be established. (source: supplied source only; no specification, tests, or deployment context provided)

## limits

UNKNOWN: No reviewed runtime proof matches the supplied source, so this note makes no exploitation or safety claim from runtime evidence. (source: supplied brief; no reviewed runtime proof provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: The presence or absence of off-chain governance, proxy-admin controls, deployment-time controls, or external strategy access controls could not be checked. (source: supplied source only; no deployment, proxy, governance, or strategy source artifacts provided)
UNKNOWN: Math/correctness, reentrancy/flow behavior, and economic attack vectors were not assessed because this note covers only the permissions angle. (source: step objective and supplied brief)
UNKNOWN: The intended trust model for `manager`, depositors, and strategy operators could not be established. (source: supplied source only; no specification or design documentation provided)
