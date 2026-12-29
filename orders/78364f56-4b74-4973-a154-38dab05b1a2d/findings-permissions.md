# Permissions findings

## findings

OBSERVATION: `logShifts(address guide, uint256 n)` is `external` and contains no sender authorization check before mutating `listed`, `guides`, `shifts`, and `totalShifts`. (source: supplied source, lines 16-20)
INFERENCE: Any caller can add an arbitrary address as a guide and inflate that address's or any guide's recorded shifts, because no role or ownership check precedes the state writes. (source: supplied source, lines 16-20)
OBSERVATION: `setFee(uint256 pct)` is `external` and restricts execution with `require(msg.sender == manager, "manager")`. (source: supplied source, lines 22-25)
OBSERVATION: `settleAll()` is `external` and contains no sender authorization check before updating `owed`, `shifts`, and `totalShifts`. (source: supplied source, lines 33-40)
INFERENCE: Any caller can trigger settlement and alter owed balances, so settlement is not restricted to the manager or another privileged role. (source: supplied source, lines 33-40)
OBSERVATION: `tip()` and `cashOut()` are `external` with no role restriction; `cashOut()` only checks `owed[msg.sender] > 0` and pays `msg.sender`. (source: supplied source, lines 27-31 and 42-48)
INFERENCE: Public tipping and self-withdrawal of one's own recorded balance are expected access patterns and do not by themselves indicate missing authorization. (source: supplied source, lines 27-31 and 42-48)
OBSERVATION: `manager` is assigned only in the constructor and no function changes it. (source: supplied source, lines 14 and 5)
INFERENCE: There is no observed manager transfer or rotation path, so manager authority is fixed to the deployer unless another mechanism exists outside the supplied source. (source: supplied source, lines 5 and 14)

## limits

UNKNOWN: The intended authorization model for `logShifts` and `settleAll` is not stated in the supplied source, so whether unrestricted access is intended cannot be established. (source: supplied source, lines 16-20 and 33-40)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
