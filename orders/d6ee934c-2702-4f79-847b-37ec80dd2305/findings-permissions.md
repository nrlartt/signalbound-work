# Findings: Permissions (FrescoPitchAuction)

## Findings

### 1. `handOver` allows any caller to replace the curator (critical)
OBSERVATION: `handOver(address next)` is declared `external` and assigns `curator = next` with no caller check, role check, or authorization guard. (source: FrescoPitchAuction.sol, lines 32-34)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 2. `setRoyalty` is curator-gated but has no parameter bounds
OBSERVATION: `setRoyalty(uint256 percent)` requires `msg.sender == curator` and then sets `royaltyShare = percent` with no upper or lower bound check. (source: FrescoPitchAuction.sol, lines 36-39)
OBSERVATION: The `curator` role that gates `setRoyalty` is the same role that can be reassigned without authorization via `handOver`. (source: FrescoPitchAuction.sol, lines 32-34; lines 36-39)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 3. `finish` is permissionless and can be triggered by any caller
OBSERVATION: `finish()` is declared `external` with no caller/role check; it only requires `!finished && block.timestamp > biddingEnds`. (source: FrescoPitchAuction.sol, lines 41-43)
OBSERVATION: When called, `finish` computes `royal` and `keeperCut`, sends `best - royal - keeperCut` to `payable(curator)`, mutates `refundable` entries for all bidders, and credits `refundable[leader] += royal`. (source: FrescoPitchAuction.sol, lines 44-51)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 4. `offer` is permissionless by design surface
OBSERVATION: `offer()` is declared `external payable` with no caller/role restriction; access is limited only by time (`block.timestamp <= biddingEnds`) and bid amount (`msg.value > best`). (source: FrescoPitchAuction.sol, lines 19-21)
OBSERVATION: `offer` updates auction state (`leader`, `best`, `refundable`, `joined`, `bidders`, `biddingEnds`) for any caller meeting those conditions. (source: FrescoPitchAuction.sol, lines 22-29)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 5. `takeBack` is self-authorized withdrawal
OBSERVATION: `takeBack()` is declared `external` with no role check and uses `refundable[msg.sender]` as the amount, sends it to `msg.sender`, then sets `refundable[msg.sender] = 0`. (source: FrescoPitchAuction.sol, lines 54-59)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 6. Role and initialization surface
OBSERVATION: The constructor sets `curator = msg.sender` and `biddingEnds = block.timestamp + secondsOpen` with no access restriction beyond normal deployment. (source: FrescoPitchAuction.sol, lines 14-17)
OBSERVATION: The contract defines one explicit privileged role (`curator`) and no ownership framework, role-admin mechanism, pause mechanism, or two-step role transfer. (source: FrescoPitchAuction.sol, lines 5, 14-17, 32-39)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## Limits
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploitation or safety claim is made from executed evidence. (source: task semantic evidence policy; supplied brief)
UNKNOWN: The intended authorization model (who should be allowed to call `handOver`, `finish`, or `setRoyalty`; whether curator handoff should be restricted or two-step) cannot be established from code alone. (source: FrescoPitchAuction.sol, full contract; no specification/comments provided)
UNKNOWN: Off-chain operational controls (deployment key management, governance, monitoring, or admin procedures) that might constrain misuse of permissionless paths could not be checked. (source: supplied source only; no deployment/operations materials provided)
UNKNOWN: Arithmetic/solvency impacts of permissionless or misauthorized state changes (e.g., royalty/keeperCut calculations, division by zero, refund accounting) were not assessed because they belong to math/economics/control-flow angles. (source: step scope: permissions only; FrescoPitchAuction.sol, lines 41-52, 54-59)
