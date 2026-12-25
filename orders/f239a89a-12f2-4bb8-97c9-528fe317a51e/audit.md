# BoreholeLeaseRouter Audit

## Findings (worst first)

1. OBSERVATION: `royaltyBps` is initialized to `500` with comment `// 5%`, while royalty is computed as `(cost * royaltyBps) / 1000` in `leaseWell` and `extendLease`. (source: BoreholeLeaseRouter.sol lines 6, 38, 50)
INFERENCE: With `royaltyBps = 500`, the formula yields 50% of `cost`, not the intended 5% under a 10000-basis-point convention. (source: BoreholeLeaseRouter.sol lines 6, 38, 50)
Why it matters: lease and extension payments accrue royalties at ten times the stated rate, distorting economic accounting.

2. OBSERVATION: `reassignWellOwner` sets `w.owner = nextOwner` without transferring, clearing, or otherwise handling `w.accruedRoyalties`. (source: BoreholeLeaseRouter.sol lines 53-57)
OBSERVATION: `withdrawRoyalties` lets `msg.sender == w.owner` withdraw all `w.accruedRoyalties` and then clears it. (source: BoreholeLeaseRouter.sol lines 59-66)
INFERENCE: After reassignment, the new owner can withdraw royalties accrued before reassignment, while the prior owner has no withdrawal path for those accrued royalties. (source: BoreholeLeaseRouter.sol lines 53-66)
Why it matters: accrued royalty entitlement can be redirected by the board role.

3. OBSERVATION: `extendLease` assigns `w.leaseEndsAt = uint64(block.timestamp) + extraDays * 1 days`. (source: BoreholeLeaseRouter.sol line 49)
INFERENCE: This resets expiry from the current block timestamp rather than extending the existing `leaseEndsAt`, so an extension can shorten or overwrite a future lease term. (source: BoreholeLeaseRouter.sol lines 14, 49)
Why it matters: lessees may lose paid lease time or receive inconsistent expiry accounting.

4. OBSERVATION: `leaseWell` requires `msg.value >= cost` but does not compute or transfer any refund of `msg.value - cost`. (source: BoreholeLeaseRouter.sol lines 37-41)
INFERENCE: Excess wei above `cost` remains in the contract balance and is not reflected in `accruedRoyalties`. (source: BoreholeLeaseRouter.sol lines 37-41, 57-65)
Why it matters: overpaying callers may lose excess funds unless an external process refunds them.

5. OBSERVATION: `registerWell` and `reassignWellOwner` accept an `owner` address parameter without rejecting `address(0)`. (source: BoreholeLeaseRouter.sol lines 22-25, 53-57)
INFERENCE: If a well owner is set to the zero address, no externally owned account can satisfy owner-only checks in `setDailyRate` or `withdrawRoyalties`. (source: BoreholeLeaseRouter.sol lines 22-30, 53-66)
Why it matters: owner-gated rate changes and royalty withdrawals can become inaccessible.

6. OBSERVATION: `gridBoard` is set once in the constructor to `msg.sender`, and no function transfers, accepts, renounces, or rotates the board role. (source: BoreholeLeaseRouter.sol lines 5, 18-20)
INFERENCE: Loss or compromise of the board key cannot be mitigated by an on-chain governance handoff mechanism. (source: BoreholeLeaseRouter.sol lines 5, 18-25, 53-57)
Why it matters: privileged registration and reassignment remain permanently bound to the constructor-set address.

## What could not be checked
OBSERVATION: No reviewed runtime proof matches the supplied source. (source: supplied brief semantic evidence policy)
UNKNOWN: Whether any external refund, accounting, governance, or operational process compensates overpayments, protects accrued royalties during reassignment, or prevents zero-address assignment could not be established from the supplied source. (source: supplied BoreholeLeaseRouter source only; no external contracts, tests, deployment context, or specification supplied)
UNKNOWN: Whether arithmetic paths can be driven to overflow, truncation, or inconsistent accounting in a deployed environment cannot be established from static source review alone. (source: BoreholeLeaseRouter.sol lines 36-50; no execution, deployment, or reviewed proof record)
UNKNOWN: Whether the external call target can reenter through another function or another well is not established by this source-only review. (source: supplied BoreholeLeaseRouter source; no runtime trace or proof record provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
