# PeljesacSaltBondPool — Permissions / Access-Control Findings

## Findings

### 1. Unguarded `setWarden` allows any caller to seize the sole privileged role (Critical)
OBSERVATION: `setWarden` at lines 17-19 is declared `external` and assigns `warden = nextWarden` with no access-control check (no `require(msg.sender == warden, ...)` or equivalent). (source: PeljesacSaltBondPool.sol, lines 17-19)
OBSERVATION: The constructor sets `warden = msg.sender` at line 13, establishing `warden` as the only privileged role in the contract. (source: PeljesacSaltBondPool.sol, lines 5, 12-14)
OBSERVATION: `freezeSaltern` at lines 45-48 is the only function that enforces an access-control check, requiring `msg.sender == warden` before setting `paused = true`. (source: PeljesacSaltBondPool.sol, lines 45-48)
OBSERVATION: No other function in the supplied contract reads or restricts on `warden` besides `freezeSaltern`. (source: PeljesacSaltBondPool.sol, lines 1-49)
INFERENCE: Because `setWarden` is callable by any address, any externally owned account or contract can overwrite `warden` and thereby gain the ability to satisfy the `freezeSaltern` gate; this is a source-observed access-control failure. The downstream effect on funds or liveness depends on transaction ordering and on functions outside this permission angle. (source: PeljesacSaltBondPool.sol, lines 17-19, 45-48)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 2. Single-step warden handover with no zero-address validation (High)
OBSERVATION: `setWarden` accepts any `address nextWarden` and performs a direct assignment with no zero-address validation and no acceptance/confirmation step by `nextWarden`. (source: PeljesacSaltBondPool.sol, lines 17-19)
INFERENCE: A single-step, unchecked handover permits assignment to `address(0)` or to an unintended/uncontrolled address; if `warden` becomes `address(0)` or an address with no available signer, the `require(msg.sender == warden, "only warden")` check in `freezeSaltern` cannot be satisfied by an authorized operator, permanently removing the intended administrative pause capability. This is a source-observed design risk, not a demonstrated runtime incident. (source: PeljesacSaltBondPool.sol, lines 17-19, 45-48)

### 3. No role separation or administrative recovery path for the pause authority (Medium, permissions scope)
OBSERVATION: The contract defines a single role (`warden`) and a single privileged state-changing action (`freezeSaltern`); there is no separate role for unpausing, no multi-party control, and no ownership transfer acceptance mechanism. (source: PeljesacSaltBondPool.sol, lines 5, 12-14, 17-19, 45-48)
INFERENCE: Concentration of all administrative authority in one hijackable, single-step role increases the permission blast radius of finding 1; whether the missing unpause mechanism constitutes an operational deadlock is a liveness concern outside this permissions angle. (source: PeljesacSaltBondPool.sol, lines 5, 17-19, 45-48)

### 4. Public user functions are not role-restricted (Informational / no defect from this angle)
OBSERVATION: `mintBonds` (lines 22-30) and `redeemBonds` (lines 33-42) are `external` (and `mintBonds` is `payable`) with no role-based access restriction; they enforce non-role conditions (`!paused`, value/amount checks, lock-time check). (source: PeljesacSaltBondPool.sol, lines 22-30, 33-42)
INFERENCE: `mintBonds` and `redeemBonds` appear intended as public entry points for depositing ETH and redeeming one's own bond balance; absence of role restriction on these paths is not an authorization defect from the permissions angle. (source: PeljesacSaltBondPool.sol, lines 22-30, 33-42)

## Limits
OBSERVATION: This review was performed by reading the supplied Solidity source only; no compilation, execution, deployment, or runtime proof was performed. (source: supplied brief; PeljesacSaltBondPool.sol, lines 1-49)
OBSERVATION: No reviewed runtime proof matches the supplied source. (source: supplied brief evidence policy)
UNKNOWN: Whether `setWarden` is intended to be permissionless in the target deployment context (e.g., guarded by an external proxy/admin layer not shown) cannot be established from the supplied contract alone. (source: PeljesacSaltBondPool.sol, lines 1-49; no deployment/proxy context provided)
UNKNOWN: Accounting/share-math safety (including donation inflation, fee leakage, and payout arithmetic) was not assessed because it is outside the permissions angle. (source: PeljesacSaltBondPool.sol, lines 22-42; specialist boundary)
UNKNOWN: Liveness/lock-state behavior (including irreversible freeze, missing unpause, and `unlockAt`/`lockSeconds` overflow or extension) was not assessed because it is outside the permissions angle. (source: PeljesacSaltBondPool.sol, lines 22-30, 45-48; specialist boundary)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
