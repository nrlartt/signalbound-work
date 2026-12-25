# Findings — Governance & Access Control Angle

## Scope
OBSERVATION: This note reviews only authorization, roles, and access-control paths in the supplied BoreholeLeaseRouter contract; it does not assess royalty math, timing/expiry behavior, or economic exploitability. (source: supplied brief; BoreholeLeaseRouter.sol lines 1-67)
OBSERVATION: No reviewed runtime proof matches the supplied source. (source: supplied brief semantic evidence policy)

## Findings

### 1. Board can reassign well ownership and redirect accrued royalty withdrawal (High)
OBSERVATION: `reassignWellOwner` allows any caller where `msg.sender == gridBoard` to set `w.owner` to an arbitrary `nextOwner` for any `wellId`, with no zero-address check, no current-owner consent, and no settlement/clearing of `accruedRoyalties`. (source: BoreholeLeaseRouter.sol lines 53-57)
OBSERVATION: `withdrawRoyalties` authorizes withdrawal solely by `msg.sender == w.owner` and transfers the stored `accruedRoyalties` to `msg.sender`, then clears the balance. (source: BoreholeLeaseRouter.sol lines 59-66)
INFERENCE: The board role has an unconstrained power to change the address entitled to withdraw already-accrued royalties, creating a governance trust/concentration risk for well owners and lessees. (source: BoreholeLeaseRouter.sol lines 53-57; 59-66)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 2. No governance handoff, rotation, or two-step board transfer (High)
OBSERVATION: `gridBoard` is set once in the constructor to `msg.sender` and there is no function to transfer, accept, renounce, or rotate the board role. (source: BoreholeLeaseRouter.sol lines 5; 18-20)
OBSERVATION: `registerWell` and `reassignWellOwner` are the only functions gated by `only board`. (source: BoreholeLeaseRouter.sol lines 22-25; 53-57)
INFERENCE: Loss, compromise, or undesired permanence of the board key cannot be mitigated by an on-chain governance handoff mechanism, and privileged operations become permanently bound to the constructor-set address. (source: BoreholeLeaseRouter.sol lines 5; 18-20; 22-25; 53-57)
UNKNOWN: Whether off-chain operational controls exist for the board key is not established. (source: supplied source only; no deployment/operations documentation provided)

### 3. Board-only well registration is unconstrained and can overwrite existing well state (Medium)
OBSERVATION: `registerWell` is board-gated but performs no check for an existing well, no zero-address check for `owner`, and no validation of `dailyRate`; it unconditionally assigns a new `Well(owner, address(0), 0, dailyRate, 0)`. (source: BoreholeLeaseRouter.sol lines 22-25)
INFERENCE: A board-authorized call can overwrite an existing well record, replacing the owner and resetting `lessee`, `leaseEndsAt`, and `accruedRoyalties`, which can disrupt entitlements and access to previously accrued royalties. (source: BoreholeLeaseRouter.sol lines 22-25; 59-66)
UNKNOWN: Whether overwriting an existing well is an intended administrative capability is not established. (source: supplied source only; no specification provided)

### 4. Zero-owner state can make owner-gated functions unreachable (Medium)
OBSERVATION: `registerWell` and `reassignWellOwner` accept an `owner` address parameter without rejecting `address(0)`. (source: BoreholeLeaseRouter.sol lines 22-25; 53-57)
OBSERVATION: `setDailyRate` requires `msg.sender == wells[wellId].owner` and `withdrawRoyalties` requires `msg.sender == w.owner`. (source: BoreholeLeaseRouter.sol lines 27-30; 59-66)
INFERENCE: If a well owner is set to the zero address, no externally owned account can satisfy the owner-only checks, making owner-gated rate changes and royalty withdrawals inaccessible through these functions. (source: BoreholeLeaseRouter.sol lines 22-25; 27-30; 53-57; 59-66)
UNKNOWN: Whether any deployment or operational process prevents zero-address owner assignment is not established. (source: supplied source only; no deployment scripts or governance process provided)

### 5. Permissionless and role-gated paths (access map) (Informational)
OBSERVATION: `leaseWell` is externally callable by any address and has no role check; it requires an existing non-zero owner, no active lease, and sufficient payment. (source: BoreholeLeaseRouter.sol lines 32-42)
OBSERVATION: `extendLease` is restricted to the current lessee by `require(msg.sender == w.lessee && extraDays > 0, "not lessee")` and requires exact payment. (source: BoreholeLeaseRouter.sol lines 44-51)
OBSERVATION: `setDailyRate` is restricted to the recorded well owner by `require(msg.sender == wells[wellId].owner, "only owner")`. (source: BoreholeLeaseRouter.sol lines 27-30)
INFERENCE: The contract's effective roles are a single immutable board (privileged registration/reassignment) and per-well owner/lessee principals (operational controls), while leasing entry is permissionless by design. (source: BoreholeLeaseRouter.sol lines 5; 18-20; 22-57)
UNKNOWN: Whether additional intended roles (e.g., pauser, operator, governance multisig constraints) exist outside this contract is not established. (source: supplied source only; no external contracts or specifications provided)

## Limits
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: No on-chain deployment state, constructor arguments history, or admin key management was reviewed, so actual board identity and operational controls could not be established. (source: supplied source only)
UNKNOWN: Economic/royalty accounting correctness, timing/expiry behavior, reentrancy runtime behavior, and compiler/deployment settings were not assessed because they are outside this access-control angle. (source: supplied brief step scope; BoreholeLeaseRouter.sol lines 1-67)
UNKNOWN: No independent proof-of-concept or runtime execution was performed. (source: supplied brief semantic evidence policy; no reviewed runtime proof provided)
