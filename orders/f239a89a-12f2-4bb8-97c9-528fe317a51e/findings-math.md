# Math Findings

## findings

OBSERVATION: `royaltyBps` is initialized to `500` with comment `// 5%`, and royalty is computed as `(cost * royaltyBps) / 1000` in `leaseWell` and `extendLease`. (source: BoreholeLeaseRouter.sol lines 6, 38, 50)
INFERENCE: With `royaltyBps = 500`, the formula `(cost * 500) / 1000` evaluates to `cost / 2` (50% of `cost`) by arithmetic; a 5% result under a 10000-basis-point convention would use denominator `10000`. (source: BoreholeLeaseRouter.sol lines 6, 38, 50)
OBSERVATION: `cost` is computed as `w.dailyRate * daysCount` in `leaseWell` and `w.dailyRate * extraDays` in `extendLease`, where `dailyRate` is `uint256` and day counts are `uint64`. (source: BoreholeLeaseRouter.sol lines 36, 47)
INFERENCE: These multiplications use Solidity 0.8 checked arithmetic and revert on overflow rather than wrapping; no manual overflow guard is present, and absence of a manual guard does not imply wrapping. (source: BoreholeLeaseRouter.sol lines 2, 36, 47)
OBSERVATION: `w.leaseEndsAt` is assigned `uint64(block.timestamp) + daysCount * 1 days` in `leaseWell` and `uint64(block.timestamp) + extraDays * 1 days` in `extendLease`. (source: BoreholeLeaseRouter.sol lines 40, 49)
INFERENCE: The day multiplication and addition occur before the value is stored into a `uint64` field; if the computed value exceeds `uint64` range, narrowing to `uint64` truncates the value (Solidity 0.8 does not add an implicit overflow check on narrowing casts). (source: BoreholeLeaseRouter.sol lines 14, 40, 49; pragma solidity ^0.8.24 at line 2)
OBSERVATION: Royalty uses integer division: `(cost * royaltyBps) / 1000`. (source: BoreholeLeaseRouter.sol lines 38, 50)
INFERENCE: Integer division discards any remainder, so `accruedRoyalties` increases by the truncated quotient rather than an exact fractional amount. (source: BoreholeLeaseRouter.sol lines 38, 50)
OBSERVATION: `leaseWell` requires `msg.value >= cost` but does not compute or transfer any refund of `msg.value - cost`; `extendLease` requires `msg.value == cost`. (source: BoreholeLeaseRouter.sol lines 37, 48)
INFERENCE: In `leaseWell`, any excess wei above `cost` remains in the contract balance and is not reflected in `accruedRoyalties` (which is increased only by the computed royalty). (source: BoreholeLeaseRouter.sol lines 37-41, 57-65)
OBSERVATION: The only division operations in the supplied source use the constant denominator `1000`. (source: BoreholeLeaseRouter.sol lines 38, 50)
OBSERVATION: No reviewed runtime proof record matching this supplied source was provided. (source: supplied brief and proof catalogue statement)
UNKNOWN: Whether any arithmetic path can be driven to overflow, truncation, or inconsistent accounting in a deployed environment cannot be established from static source review alone. (source: BoreholeLeaseRouter.sol lines 36-50; no execution, deployment, or reviewed proof record)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

OBSERVATION: This note covers only arithmetic, rounding, precision, division, casting, and value flow from inputs to balances visible in the supplied source. (source: supplied brief step 1; BoreholeLeaseRouter.sol lines 1-66)
UNKNOWN: Access control, governance handoff, leasing state/timing behavior, reentrancy, and full economic policy beyond arithmetic calculations were not assessed. (source: supplied brief step 1 scope; other specialist notes are assigned separately)
UNKNOWN: No code was compiled, executed, or deployed, so runtime behavior was not verified. (source: supplied source only; no execution environment)
