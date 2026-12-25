# Control-Flow and Reentrancy Findings

## findings

OBSERVATION: withdrawRoyalties sets w.accruedRoyalties to 0 before calling payable(msg.sender).call{value: amt}(""). (source: supplied BoreholeLeaseRouter source, withdrawRoyalties function)
INFERENCE: The external call in withdrawRoyalties occurs after the accrued royalty balance is cleared, so a same-well reentrant call cannot withdraw the same accrued amount again. (source: supplied BoreholeLeaseRouter source, withdrawRoyalties function)
OBSERVATION: withdrawRoyalties requires ok from the external call, so a failed transfer reverts the transaction and restores the cleared balance. (source: supplied BoreholeLeaseRouter source, withdrawRoyalties function)
OBSERVATION: No for, while, or do-while loops appear in the supplied contract. (source: supplied BoreholeLeaseRouter source)
OBSERVATION: The only external call in the supplied contract is the payable call in withdrawRoyalties. (source: supplied BoreholeLeaseRouter source)
OBSERVATION: leaseWell checks w.owner != address(0) and daysCount > 0, then checks block.timestamp >= w.leaseEndsAt, then computes cost and royalty, then updates w.lessee, w.leaseEndsAt, and w.accruedRoyalties. (source: supplied BoreholeLeaseRouter source, leaseWell function)
OBSERVATION: extendLease checks msg.sender == w.lessee and extraDays > 0, computes cost, requires msg.value == cost, then updates w.leaseEndsAt and w.accruedRoyalties. (source: supplied BoreholeLeaseRouter source, extendLease function)
INFERENCE: From the control-flow angle, no unbounded loop or call-before-update reentrancy path is visible in the supplied source. (source: supplied BoreholeLeaseRouter source)

## limits

UNKNOWN: Whether the external call target can reenter through another function or another well is not established by this source-only review. (source: supplied BoreholeLeaseRouter source; no runtime trace or proof record provided)
UNKNOWN: Gas behavior, compiler optimizations, and deployment-specific call outcomes were not checked. (source: supplied source only; no compilation or execution performed)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)