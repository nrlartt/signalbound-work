# Math findings

## findings

OBSERVATION: In `settle` at PollinationLease.sol line 43, `uint256 penalty = damaged * penaltyPerHive;` multiplies a caller-supplied `uint32 damaged` by a state `uint256 penaltyPerHive` with no upper bound check on `damaged`; Solidity 0.8.24 checked arithmetic reverts on overflow, so an excessively large `damaged` causes a full revert rather than a silent wraparound. (source: PollinationLease.sol lines 43-44)

INFERENCE: Because `damaged` is caller-controlled and unbounded, a beekeeper can supply a value large enough to make `damaged * penaltyPerHive` overflow a uint256, reverting `settle` and blocking settlement for that lease unless `damaged` is reduced; this is a denial-of-service vector, not a balance drain. (source: PollinationLease.sol line 43)

OBSERVATION: In `settle` at PollinationLease.sol line 44, `uint256 toGrower = l.bond - penalty;` subtracts the computed penalty from the stored bond with no check that `penalty <= l.bond`; under Solidity 0.8.24 checked arithmetic, `penalty > l.bond` reverts the entire transaction. (source: PollinationLease.sol lines 43-44)

INFERENCE: If `damaged * penaltyPerHive` exceeds `l.bond`, `settle` reverts at the subtraction, so the lease can never settle through that call and the bond remains locked until another resolution path succeeds; this is a denial-of-service condition, not an unauthorized transfer. (source: PollinationLease.sol lines 43-44)

OBSERVATION: In `settle` at PollinationLease.sol line 44, `toGrower = l.bond - penalty` can equal zero when `damaged * penaltyPerHive == l.bond`, meaning the grower receives nothing and the beekeeper receives the full penalty via `transfer` on line 46. (source: PollinationLease.sol lines 44-46)

INFERENCE: A zero `toGrower` is arithmetically valid and does not revert; it simply allocates the entire bond to the beekeeper as penalty, which matches the penalty semantics when damage fully consumes the bond. (source: PollinationLease.sol lines 44-46)

OBSERVATION: In `open` at PollinationLease.sol line 33, `require(msg.value == hives * bondPerHive, "bond");` multiplies caller-controlled `uint32 hives` by state `uint256 bondPerHive`; under checked arithmetic an overflow reverts, and any mismatch reverts, so the bond stored in `l.bond` always equals the exact ether sent. (source: PollinationLease.sol lines 32-34)

INFERENCE: `l.bond` is arithmetically bound to `msg.value` at lease creation and cannot later diverge from the ether actually deposited, because `open` requires exact equality and no function modifies `l.bond` after creation. (source: PollinationLease.sol lines 32-34, 43-44)

OBSERVATION: In `settle` at PollinationLease.sol line 45, `l.settled = true;` is written before the two `transfer` calls on lines 46-47, so a failed transfer reverts and rolls back the state flag along with all ether movement. (source: PollinationLease.sol lines 45-47)

INFERENCE: The settled flag and the two transfers are atomic; a transfer failure leaves `settled` false and no balance changed, so there is no partial settlement state from a revert. (source: PollinationLease.sol lines 45-47)

OBSERVATION: In `settle` at PollinationLease.sol lines 46-47, `payable(l.grower).transfer(toGrower)` sends up to 2300 gas to the grower and `payable(beekeeper).transfer(penalty)` sends up to 2300 gas to the beekeeper; if either recipient is a contract whose receive/fallback reverts or needs more than 2300 gas, the whole `settle` reverts. (source: PollinationLease.sol lines 46-47)

INFERENCE: A grower or beekeeper implemented as a reverting contract can permanently block `settle` for that lease because the state update on line 45 rolls back with the failed transfer, locking the bond until the recipient contract changes or another path resolves the lease. (source: PollinationLease.sol lines 45-47)

OBSERVATION: In `growerReclaim` at PollinationLease.sol line 57, `(bool ok,) = l.grower.call{value: l.bond}("");` forwards all available gas to the grower; if the grower is a contract that reverts, `ok` is false and `require(ok, "send")` on line 58 reverts, rolling back `l.settled = true` on line 56 and the bond transfer. (source: PollinationLease.sol lines 56-58)

INFERENCE: A reverting grower contract can block `growerReclaim` and leave `settled` false, so the bond remains locked and neither `settle` nor `growerReclaim` can complete for that lease. (source: PollinationLease.sol lines 56-58)

OBSERVATION: In `settle` at PollinationLease.sol line 43, `damaged` is a `uint32` parameter and `penaltyPerHive` is `uint256`; the product is computed in uint256, so there is no narrowing truncation of `damaged` before the multiplication. (source: PollinationLease.sol lines 41-43)

INFERENCE: The full 32-bit range of `damaged` participates in the multiplication, so the overflow boundary is at `2**256 / penaltyPerHive`, not at a smaller `uint32` limit. (source: PollinationLease.sol line 43)

OBSERVATION: In `open` at PollinationLease.sol line 33, `hives * bondPerHive` can overflow uint256 for extremely large `hives` and `bondPerHive`, causing `open` to revert before any bond is recorded. (source: PollinationLease.sol line 33)

INFERENCE: Overflow in the bond check prevents lease creation rather than creating an underfunded or overfunded lease; no bond state is written on a reverted `open`. (source: PollinationLease.sol lines 32-35)

OBSERVATION: In `growerReclaim` at PollinationLease.sol line 54, `require(block.timestamp > l.bloomEnds + 30 days, "wait");` adds `30 days` to `uint64 bloomEnds`; the addition is promoted to uint256 and can overflow if `bloomEnds` is near `type(uint64).max`, reverting `growerReclaim` permanently for that lease. (source: PollinationLease.sol line 54)

INFERENCE: A grower who chooses a `bloomEnds` value within 30 days of `type(uint64).max` makes the reclaim window unreachable because the addition overflows and the require always reverts. (source: PollinationLease.sol line 54)

OBSERVATION: No division or modulo operator appears anywhere in the contract source, so there is no division-by-zero arithmetic in `open`, `settle`, `setRates`, or `growerReclaim`. (source: PollinationLease.sol lines 1-60)

INFERENCE: Division-by-zero is not a risk in this contract because no numeric division exists. (source: PollinationLease.sol lines 1-60)

OBSERVATION: In `settle` at PollinationLease.sol line 43, `damaged` is not checked against `l.hives`, so the beekeeper can report more damaged hives than the lease contains. (source: PollinationLease.sol lines 41-44)

INFERENCE: Reporting `damaged > l.hives` inflates `penalty` beyond the economic intent, likely making `penalty > l.bond` and reverting `settle` at the subtraction on line 44; this is an authorization/bounds concern that manifests as an arithmetic revert. (source: PollinationLease.sol lines 41-44)

OBSERVATION: In `settle` at PollinationLease.sol line 41, `Lease storage l = leases[leaseId];` reads the lease by index with no bounds check; an out-of-range `leaseId` reverts on access before any arithmetic. (source: PollinationLease.sol line 41)

INFERENCE: An invalid `leaseId` causes a revert at the storage read, so no balance arithmetic is reached for a nonexistent lease. (source: PollinationLease.sol line 41)

OBSERVATION: In `settle` at PollinationLease.sol line 42, `require(msg.sender == beekeeper, "keeper");` restricts settlement to the beekeeper, so only the beekeeper can trigger the penalty arithmetic and transfers. (source: PollinationLease.sol line 42)

INFERENCE: The grower cannot unilaterally invoke `settle` to manipulate `toGrower` or `penalty`; the arithmetic path is gated by the beekeeper role. (source: PollinationLease.sol line 42)

OBSERVATION: In `settle` at PollinationLease.sol line 43, `penalty` is computed before `l.settled` is set on line 45, and there is no re-entrancy guard; however, the two `transfer` calls on lines 46-47 forward only 2300 gas, which limits reentrancy into this contract but does not eliminate it entirely if a recipient contract can call back within that gas. (source: PollinationLease.sol lines 43-47)

INFERENCE: Reentrancy through `transfer` is constrained by the 2300 gas stipend, but because `l.settled` is already true before the transfers, a reentrant call to `settle` on the same lease would fail the `!l.settled` check implicitly? No—`settle` does not check `!l.settled`, so a reentrant `settle` on the same lease would recompute penalties and attempt transfers again, but the first transfer already moved funds and the second may revert on balance insufficiency; this is a call-ordering concern beyond pure arithmetic. (source: PollinationLease.sol lines 41-47)

UNKNOWN: Whether `damaged * penaltyPerHive` can realistically overflow for typical bond and penalty rates cannot be established from source alone; it depends on the deployed constructor values and off-chain damage assessments. (source: PollinationLease.sol lines 41-43; constructor lines 24-27)

UNKNOWN: Whether `l.bond` can be less than `damaged * penaltyPerHive` in practice cannot be established from source alone; it depends on the `damaged` value supplied at settlement and the bond deposited at `open`. (source: PollinationLease.sol lines 33-34, 43-44)

UNKNOWN: Whether the grower or beekeeper addresses are contracts that revert on receiving ether cannot be established from source alone; it depends on the deployed addresses at settlement time. (source: PollinationLease.sol lines 46-47, 57)

UNKNOWN: Whether `bloomEnds` values near `type(uint64).max` are used in practice cannot be established from source alone; it depends on grower input at `open`. (source: PollinationLease.sol lines 33, 54)

UNKNOWN: Whether a reentrant call into `settle` from a recipient contract within 2300 gas can meaningfully alter balances or state cannot be established from source alone; it depends on the recipient contract code and gas costs. (source: PollinationLease.sol lines 45-47)

## limits

This angle covers only arithmetic: rounding, precision, division by zero, and the flow of numbers from inputs to balances. It does not cover authorization beyond what is needed to read arithmetic guards, reentrancy beyond the gas-stipend observation, race conditions between `settle` and `growerReclaim`, double-settle semantics beyond the `settled` flag, rate-change effects after a lease is open, or bloom-end timestamp choices beyond the `bloomEnds + 30 days` overflow observation. Those belong to other specialist angles. (source: PollinationLease.sol lines 1-60; paid brief scope for this step)