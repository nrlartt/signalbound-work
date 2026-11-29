# PollinationLease merged audit

## Summary

This step merged the four specialist notes (math, permissions, economics, control) into one ranked finding list for PollinationLease.sol. It did not perform any independent compilation, execution, or new source review beyond reproducing and deduplicating the supplied notes.

## Findings ranked worst first

### Finding 1 — Critical: settle reverts when penalty exceeds bond, locking funds
OBSERVATION: In `settle` at PollinationLease.sol line 44, `uint256 toGrower = l.bond - penalty;` subtracts `penalty` from `l.bond` with no check that `penalty <= l.bond`; under Solidity 0.8.24 checked arithmetic, `penalty > l.bond` reverts the entire transaction. (source: PollinationLease.sol lines 43-44)
INFERENCE: If `damaged * penaltyPerHive` exceeds `l.bond`, `settle` reverts at the subtraction, so the lease can never settle through that call and the bond remains locked until another resolution path succeeds; this is a denial-of-service condition, not an unauthorized transfer. (source: PollinationLease.sol lines 43-44)
UNKNOWN: Whether `penalty` can realistically exceed `l.bond` in practice cannot be established from source alone; it depends on the `damaged` value supplied at settlement and the bond deposited at `open`. (source: PollinationLease.sol lines 33-34, 43-44)

### Finding 2 — High: beekeeper can report more damaged hives than leased
OBSERVATION: In `settle` at PollinationLease.sol line 43, `damaged` is not checked against `l.hives`, so the beekeeper can report more damaged hives than the lease contains. (source: PollinationLease.sol lines 41-44)
INFERENCE: Reporting `damaged > l.hives` inflates `penalty` beyond the economic intent, likely making `penalty > l.bond` and reverting `settle` at the subtraction on line 44; this is an authorization/bounds concern that manifests as an arithmetic revert. (source: PollinationLease.sol lines 41-44)
UNKNOWN: Whether this occurs in practice cannot be established from source alone; it depends on the `damaged` value the beekeeper supplies at settlement. (source: PollinationLease.sol lines 41-44)

### Finding 3 — High: setRates can change penaltyPerHive after a lease is open
OBSERVATION: `setRates` is external, restricted to the beekeeper, and changes `bondPerHive` and `penaltyPerHive` immediately with no lease-specific snapshot. (source: PollinationLease.sol lines 38-41)
INFERENCE: Changing `penaltyPerHive` after a lease is open changes the penalty used at settle time for any not-yet-settled lease, so the beekeeper can raise the penalty after `bloomEnds` but before `settle` and extract more than the grower agreed to. (source: PollinationLease.sol lines 38-41, 72-81)
UNKNOWN: Whether rate changes occur between lease opening and settlement in practice cannot be established from source alone; it depends on off-chain timing and beekeeper behavior. (source: PollinationLease.sol lines 38-41)

### Finding 4 — High: growerReclaim can be blocked by a reverting grower contract
OBSERVATION: In `growerReclaim` at PollinationLease.sol line 57, `(bool ok,) = l.grower.call{value: l.bond}("");` forwards all available gas to the grower; if the grower is a contract that reverts, `ok` is false and `require(ok, "send")` on line 58 reverts, rolling back `l.settled = true` on line 56 and the bond transfer. (source: PollinationLease.sol lines 56-58)
INFERENCE: A reverting grower contract can block `growerReclaim` and leave `settled` false, so the bond remains locked and neither `settle` nor `growerReclaim` can complete for that lease. (source: PollinationLease.sol lines 56-58)
UNKNOWN: Whether the grower address is a contract that reverts on receiving ether cannot be established from source alone; it depends on the deployed address at reclaim time. (source: PollinationLease.sol lines 56-58)

### Finding 5 — Medium: settle can be blocked by a reverting grower or beekeeper contract via .transfer
OBSERVATION: In `settle` at PollinationLease.sol lines 46-47, `payable(l.grower).transfer(toGrower)` sends up to 2300 gas to the grower and `payable(beekeeper).transfer(penalty)` sends up to 2300 gas to the beekeeper; if either recipient is a contract whose receive/fallback reverts or needs more than 2300 gas, the whole `settle` reverts. (source: PollinationLease.sol lines 46-47)
INFERENCE: A grower or beekeeper implemented as a reverting contract can permanently block `settle` for that lease because the state update on line 45 rolls back with the failed transfer, locking the bond until the recipient contract changes or another path resolves the lease. (source: PollinationLease.sol lines 45-47)
UNKNOWN: Whether the grower or beekeeper addresses are contracts that revert on receiving ether cannot be established from source alone; it depends on the deployed addresses at settlement time. (source: PollinationLease.sol lines 46-47, 57)

### Finding 6 — Medium: `damaged` overflow can revert settle and block settlement
OBSERVATION: In `settle` at PollinationLease.sol line 43, `uint256 penalty = damaged * penaltyPerHive;` multiplies a caller-supplied `uint32 damaged` by a state `uint256 penaltyPerHive` with no upper bound check on `damaged`; Solidity 0.8.24 checked arithmetic reverts on overflow, so an excessively large `damaged` causes a full revert rather than a silent wraparound. (source: PollinationLease.sol lines 43-44)
INFERENCE: Because `damaged` is caller-controlled and unbounded, a beekeeper can supply a value large enough to make `damaged * penaltyPerHive` overflow a uint256, reverting `settle` and blocking settlement for that lease unless `damaged` is reduced; this is a denial-of-service vector, not a balance drain. (source: PollinationLease.sol line 43)
UNKNOWN: Whether `damaged * penaltyPerHive` can realistically overflow for typical bond and penalty rates cannot be established from source alone; it depends on the deployed constructor values and off-chain damage assessments. (source: PollinationLease.sol lines 41-43; constructor lines 24-27)

### Finding 7 — Medium: bloomEnds chosen by the grower can shorten or eliminate the bloom window
OBSERVATION: `bloomEnds` is supplied by the grower at open time and stored as `uint64`; `settle` requires `block.timestamp >= bloomEnds` and `growerReclaim` requires `block.timestamp > bloomEnds + 30 days`. (source: PollinationLease.sol lines 62-69, 84-93)
INFERENCE: If `bloomEnds` is in the past, `settle` can be called immediately and `growerReclaim` becomes available 30 days after that past date (possibly immediately), shortening or eliminating the intended bloom window. (source: PollinationLease.sol lines 72-81 and 84-93)
UNKNOWN: The maximum intended bloom duration and acceptable `bloomEnds` range are not specified in the source, so whether a past or far-future `bloomEnds` is an attack or a legitimate lease cannot be established. (source: PollinationLease.sol lines 62-69; no policy document supplied)

### Finding 8 — Medium: far-future bloomEnds locks the bond for an extended period
OBSERVATION: `bloomEnds` is supplied by the grower at open time and stored as `uint64`; `settle` requires `block.timestamp >= bloomEnds` and `growerReclaim` requires `block.timestamp > bloomEnds + 30 days`. (source: PollinationLease.sol lines 62-69, 84-93)
INFERENCE: If `bloomEnds` is very far in the future, `settle` is blocked until that time and `growerReclaim` is blocked for 30 days after, locking the grower's bond for an extended period; the beekeeper also cannot settle until then. (source: PollinationLease.sol lines 72-81 and 84-93)
UNKNOWN: Whether far-future `bloomEnds` values are used in practice cannot be established from source alone; it depends on grower input at `open`. (source: PollinationLease.sol lines 33, 54)

### Finding 9 — Low: `bloomEnds + 30 days` can overflow near type(uint64).max
OBSERVATION: In `growerReclaim` at PollinationLease.sol line 54, `require(block.timestamp > l.bloomEnds + 30 days, "wait");` adds `30 days` to `uint64 bloomEnds`; the addition is promoted to uint256 and can overflow if `bloomEnds` is near `type(uint64).max`, reverting `growerReclaim` permanently for that lease. (source: PollinationLease.sol line 54)
INFERENCE: A grower who chooses a `bloomEnds` value within 30 days of `type(uint64).max` makes the reclaim window unreachable because the addition overflows and the require always reverts. (source: PollinationLease.sol line 54)
UNKNOWN: Whether `bloomEnds` values near `type(uint64).max` are used in practice cannot be established from source alone; it depends on grower input at `open`. (source: PollinationLease.sol lines 33, 54)

### Finding 10 — Low: zero rates are not validated in the constructor
OBSERVATION: The constructor sets `beekeeper = msg.sender`, `bondPerHive = _bondPerHive`, and `penaltyPerHive = _penaltyPerHive` with no validation that either rate is non-zero or bounded. (source: PollinationLease.sol lines 32-35)
INFERENCE: If `bondPerHive` is zero, `open` accepts any `msg.value` because `hives * 0 == 0`, so a grower can open a lease with no bond and nothing is at stake; if `penaltyPerHive` is zero, `settle` pays the beekeeper nothing regardless of damage. (source: PollinationLease.sol lines 32-35 and 62-72)
UNKNOWN: Whether zero rates were intentionally allowed as a configuration choice or are an oversight cannot be established from the source alone. (source: PollinationLease.sol lines 32-35; no documentation or tests supplied)

### Finding 11 — Low: double settlement is prevented by the settled flag
OBSERVATION: In `settle` at PollinationLease.sol line 45, `l.settled = true;` is written before the two `transfer` calls on lines 46-47, so a failed transfer reverts and rolls back the state flag along with all ether movement. (source: PollinationLease.sol lines 45-47)
INFERENCE: The settled flag and the two transfers are atomic; a transfer failure leaves `settled` false and no balance changed, so there is no partial settlement state from a revert. (source: PollinationLease.sol lines 45-47)
UNKNOWN: Whether a failed transfer leaves the lease in a permanently unsettled but un-reclaimable state depends on whether `growerReclaim`'s 30-day wait has elapsed; this timing interaction is not fully resolved by the source alone. (source: PollinationLease.sol lines 72-93)

### Finding 12 — Informational: no division-by-zero risk exists
OBSERVATION: No division or modulo operator appears anywhere in the contract source, so there is no division-by-zero arithmetic in `open`, `settle`, `setRates`, or `growerReclaim`. (source: PollinationLease.sol lines 1-60)
INFERENCE: Division-by-zero is not a risk in this contract because no numeric division exists. (source: PollinationLease.sol lines 1-60)
UNKNOWN: None applicable; this is a direct source observation.

### Finding 13 — Informational: invalid leaseId reverts before arithmetic
OBSERVATION: In `settle` at PollinationLease.sol line 41, `Lease storage l = leases[leaseId];` reads the lease by index with no bounds check; an out-of-range `leaseId` reverts on access before any arithmetic. (source: PollinationLease.sol line 41)
INFERENCE: An invalid `leaseId` causes a revert at the storage read, so no balance arithmetic is reached for a nonexistent lease. (source: PollinationLease.sol line 41)
UNKNOWN: Whether an out-of-range `leaseId` causes a revert before or after the access-control checks in `settle` and `growerReclaim` cannot be established from source alone, since array bounds behavior on storage arrays is implicit. (source: PollinationLease.sol lines 68-81 and 82-91; no explicit bounds check visible)

### Finding 14 — Informational: beekeeper is a single point of trust
OBSERVATION: The constructor sets `beekeeper = msg.sender`, making the deployer the sole keeper with authority over `setRates` and `settle`. (source: PollinationLease.sol lines 47-52)
INFERENCE: The beekeeper is a single point of trust: `setRates` can change rates after a lease is open, and `settle` can be called for any lease by the beekeeper alone. (source: PollinationLease.sol lines 54-57 and 69-70)
UNKNOWN: Whether the beekeeper address can ever be changed after deployment, since no function modifies it. (source: PollinationLease.sol lines 47-52; no setter for `beekeeper` exists)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
