# Arithmetic Precision and Fee Bounds Audit

## Scope
OBSERVATION: This review covers only arithmetic precision and fee bounds in the supplied `LagoonGateBond` contract, specifically `releaseGate` fee calculation and `setMaintenanceFeeBps` input handling. (source: supplied brief and LagoonGateBond.sol lines 1-45)
OBSERVATION: No reviewed runtime proof record was supplied for this source. (source: delivery brief evidence policy)

## Findings (ranked worst first)

### 1. Division-before-multiplication fee truncation in `releaseGate` (LagoonGateBond.sol lines 32-34)
OBSERVATION: `releaseGate` computes `uint256 fee = (amt / 10000) * maintenanceFeeBps;` before subtracting `fee` from `amt` for the payout. (source: LagoonGateBond.sol lines 32-34)
INFERENCE: Because integer division truncates before multiplication, the calculated fee can be lower than a proportional fee for amounts not divisible by 10000, causing fee undercollection and a correspondingly larger payout; for small amounts the fee may truncate to zero. (source: LagoonGateBond.sol lines 32-34)
UNKNOWN: Whether this causes a material accounting discrepancy depends on expected fee semantics and deployment usage, which were not supplied. (source: supplied source only; no specification or tests)

### 2. Uncapped `maintenanceFeeBps` can make `releaseGate` revert (LagoonGateBond.sol lines 18-21, 32-34)
OBSERVATION: `setMaintenanceFeeBps` accepts any `uint256 nextBps` and stores it without an upper bound. (source: LagoonGateBond.sol lines 18-21)
OBSERVATION: `releaseGate` performs `amt - fee` in Solidity 0.8 checked arithmetic after computing `fee = (amt / 10000) * maintenanceFeeBps`. (source: LagoonGateBond.sol lines 32-34)
INFERENCE: If `maintenanceFeeBps` is set high enough that `fee` exceeds `amt`, the subtraction reverts and `releaseGate` becomes unusable for that gate until the fee parameter is changed; this is a denial-of-service hypothesis, not a reviewed proof of loss. (source: LagoonGateBond.sol lines 18-21, 32-34)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## What I could not check
UNKNOWN: I could not verify intended fee precision, acceptable fee range, or off-chain accounting requirements because only the Solidity source was provided. (source: supplied brief; no specification or deployment artifacts)
UNKNOWN: I could not verify compiler/runtime behavior, actual exploit traces, or on-chain state interactions because no execution environment or reviewed proof record was provided. (source: supplied brief evidence policy; no tests/logs/traces)
UNKNOWN: I did not audit access control, privilege escalation, reentrancy, or payout state-machine behavior, as those are assigned to other swarm units. (source: supplied brief task split)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
