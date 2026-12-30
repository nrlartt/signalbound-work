# audit.md

## Scope
OBSERVATION: Reviewed only the supplied `SemaphoreTowerFund` source for the line-management angle: `setLineDirector` and `setAdminBps`. (source: supplied Solidity source)
OBSERVATION: No tests, deployment configuration, or reviewed proof record were supplied. (source: task brief and supplied source only)

## Findings

### 1. Unrestricted lineDirector replacement
Severity: High

OBSERVATION: `setLineDirector(address lead)` assigns `lineDirector = lead;` without any `require(msg.sender == lineDirector, ...)`. (source: supplied source, `setLineDirector`, lines 16-18)
INFERENCE: Any caller can become `lineDirector`, then call `setAdminBps` and `fundProjects`. (source: OBSERVATION above plus supplied source, `setAdminBps` lines 20-23 and `fundProjects` lines 40-46)
INFERENCE: This breaks the intended single-director control boundary and can let an attacker redirect fee policy or project payouts. (source: OBSERVATION above)
Recommended fix: Require `msg.sender == lineDirector` before changing `lineDirector`; consider a two-step handover to avoid accidental lockout.

### 2. Unbounded `adminBps`
Severity: Medium

OBSERVATION: `setAdminBps(uint256 bps)` only checks `msg.sender == lineDirector`; it does not bound `bps`. (source: supplied source, `setAdminBps`, lines 20-23)
OBSERVATION: `reclaim` computes `uint256 fee = (amount * adminBps) / 10000;` and later executes `amount - fee`. (source: supplied source, `reclaim`, lines 31-38)
INFERENCE: If `adminBps > 10000`, `fee` can exceed `amount`, so `amount - fee` underflows and the Solidity 0.8 checked subtraction reverts the reclaim. (source: OBSERVATION above)
INFERENCE: A director-controlled or attacker-controlled fee setting can therefore make contributor reclaims fail. (source: finding 1 and OBSERVATION above)
Recommended fix: Enforce `bps <= 10000` (and optionally a lower maximum such as 1000) in `setAdminBps`.

## What could not be checked
UNKNOWN: Whether any off-chain governance, multisig, or deployment-time initialization constrains `lineDirector` changes; the supplied source contains no such mechanism. (source: supplied source only)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
