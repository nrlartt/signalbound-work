# Economic & Royalty Accounting Findings

## findings

OBSERVATION: `royaltyBps` is initialized to `500` with a comment stating `// 5%`. (source: supplied BoreholeLeaseRouter source, line 6)
OBSERVATION: `leaseWell` computes `uint256 royalty = (cost * royaltyBps) / 1000;`. (source: supplied BoreholeLeaseRouter source, line 38)
OBSERVATION: `extendLease` computes `w.accruedRoyalties += (cost * royaltyBps) / 1000;`. (source: supplied BoreholeLeaseRouter source, line 50)
INFERENCE: With `royaltyBps = 500`, division by `1000` yields 50% of `cost`, not the intended 5%. (source: supplied BoreholeLeaseRouter source, lines 6, 38, 50)
OBSERVATION: `leaseWell` requires `msg.value >= cost` but does not refund or account for any excess payment. (source: supplied BoreholeLeaseRouter source, lines 37-41)
INFERENCE: A caller paying more than `cost` in `leaseWell` can lose the excess unless another mechanism outside this contract refunds it. (source: supplied BoreholeLeaseRouter source, lines 37-41)
OBSERVATION: `reassignWellOwner` sets `w.owner = nextOwner` without transferring, clearing, or otherwise handling `w.accruedRoyalties`. (source: supplied BoreholeLeaseRouter source, lines 53-57)
OBSERVATION: `withdrawRoyalties` allows `msg.sender == w.owner` to withdraw all `w.accruedRoyalties` and then sets it to zero. (source: supplied BoreholeLeaseRouter source, lines 59-66)
INFERENCE: After ownership reassignment, the new owner can withdraw royalties accrued before reassignment, while the prior owner has no withdrawal path for those accrued royalties. (source: supplied BoreholeLeaseRouter source, lines 53-66)
UNKNOWN: Whether any external refund, accounting, or governance process compensates overpayments or protects accrued royalties during reassignment could not be established from the supplied source. (source: supplied BoreholeLeaseRouter source only; no external contracts, tests, or deployment context supplied)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

OBSERVATION: This note is limited to the supplied BoreholeLeaseRouter source and does not include compilation, deployment, runtime execution, or external contract behavior. (source: supplied source only)
UNKNOWN: Whether the intended royalty denominator is 10000, whether overpayments are refunded elsewhere, and whether reassignment is intended to transfer accrued royalties could not be established from the supplied source. (source: supplied BoreholeLeaseRouter source only; no specification or external context supplied)
