# findings-economics.md

# RelayStake — Economics Angle

## OBSERVATIONS

OBSERVATION: `stake()` accepts any `msg.value` with no minimum check against `MIN_STAKE` (line 1), so an operator can become "active" with 1 wei. (source: RelayStake.sol lines 26–28)

OBSERVATION: `requestUnbond()` overwrites `unbondAmount` and restarts `unbondAt` on every call, so a pending unbond can be reduced to a tiny amount and the delay restarted repeatedly. (source: RelayStake.sol lines 33–38)

OBSERVATION: `isActive()` returns true whenever `stake >= MIN_STAKE` even while an unbond request is pending and `unbondAmount` may equal the entire stake. (source: RelayStake.sol lines 40–42)

OBSERVATION: `withdraw()` zeroes `unbondAmount` before subtracting it from `stake` and transferring, so a slashing or challenge between those state changes can leave `stake` inconsistent with the recorded unbond. (source: RelayStake.sol lines 44–50)

OBSERVATION: `withdraw()` reverts with an underflow if `unbondAmount` is nonzero but `stake` has already been reduced below it by a challenge or slash. (source: RelayStake.sol lines 44–50)

OBSERVATION: `challenge()` cuts `ops[op].stake / 2` and transfers it to `msg.sender` with no proof validation beyond `proof.length > 0` and no cooldown or cause requirement. (source: RelayStake.sol lines 54–63)

OBSERVATION: `wardenSlash()` lets the warden remove any `amount` up to the full stake with no cause, no cap, and sends the proceeds to the warden. (source: RelayStake.sol lines 65–69)

OBSERVATION: `warden` is set only in the constructor and has no reassignment function, so it is unchangeable after deployment. (source: RelayStake.sol lines 20–23)

OBSERVATION: No function enforces `MIN_STAKE` after partial unbonding or after a challenge/slash, so an operator can remain "active" below the minimum. (source: RelayStake.sol lines 1, 26–28, 33–38, 54–63, 65–69)

OBSERVATION: No function compares total ETH held by the contract to the sum of all `ops[].stake`, so slashes and challenges can create a permanent mismatch between liabilities and recorded stakes. (source: RelayStake.sol lines 26–69)

OBSERVATION: No events are emitted for stake, unbond, withdraw, challenge, or slash, so off-chain monitors cannot observe economic state changes. (source: RelayStake.sol lines 26–69)

## INFERENCES

INFERENCE: An operator can self-challenge from a second address, halve its own stake, receive half instantly, and skip the 7-day unbonding delay because `challenge()` pays `msg.sender` immediately and requires only a non-empty proof. (source: observations at RelayStake.sol lines 54–63)

INFERENCE: Repeated `requestUnbond()` calls let an operator shrink a pending unbond to dust and restart the clock indefinitely, delaying final withdrawal while `isActive()` still reports the operator as active. (source: observations at RelayStake.sol lines 33–38, 40–42)

INFERENCE: A challenge or slash after `requestUnbond()` but before `withdraw()` can make `withdraw()` revert on underflow, locking the unbonded amount until state is realigned. (source: observations at RelayStake.sol lines 33–38, 44–50, 54–63, 65–69)

INFERENCE: The warden can slash an operator's entire stake with no cause and keep the proceeds, creating a unilateral extraction vector with no economic cap. (source: observations at RelayStake.sol lines 65–69)

INFERENCE: Because `MIN_STAKE` is never enforced on entry or after reductions, the economic floor it represents is not actually enforced anywhere in the contract. (source: observations at RelayStake.sol lines 1, 26–28, 33–38, 54–63, 65–69)

## LIMITS

UNKNOWN: Whether total contract ETH ever diverges from the sum of recorded stakes after challenges and slashes, because no function exposes or compares these two quantities. (source: RelayStake.sol lines 26–69; no balance-tracking or invariant function exists)

UNKNOWN: The exact economic loss to an operator from a self-challenge, because it depends on the operator's current stake at the time of the challenge and no trace was executed. (source: RelayStake.sol lines 54–63; no execution trace available)

UNKNOWN: Whether the warden's unchangeable status creates a practical economic risk, because it depends on off-chain key governance and no warden rotation function exists to evaluate. (source: RelayStake.sol lines 20–23; no rotation or renounce function present)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## FINDINGS (ranked worst first)

1. **Critical — Warden unilateral slash with no cause, no cap, proceeds to warden.** `wardenSlash()` at RelayStake.sol lines 65–69 lets `warden` remove any amount up to the full stake and keep it. Trace: `wardenSlash(op, amount)` → `ops[op].stake -= amount` → `payable(warden).transfer(amount)`. Fix: require a slashing cause, cap `amount` (e.g., at half stake), send proceeds to a treasury or burn address, and add a warden rotation function.

2. **High — Challenge halves any stake with no proof verification and instant payout.** `challenge()` at RelayStake.sol lines 54–63 requires only `proof.length > 0`, marks the hash used, cuts `ops[op].stake / 2`, and transfers it to `msg.sender`. Trace: `challenge(op, hash, proof)` → `used[hash] = true` → `cut = ops[op].stake / 2` → `ops[op].stake -= cut` → `payable(msg.sender).transfer(cut)`. Fix: verify the proof against on-chain evidence, add a cooldown or bond, and slash to a treasury rather than the challenger.

3. **High — `withdraw()` underflow reverts after challenge/slash during pending unbond.** `requestUnbond()` sets `unbondAmount` (lines 33–38); `withdraw()` at lines 44–50 subtracts it from `stake`. If a challenge or slash reduces `stake` below `unbondAmount` in between, `withdraw()` underflows and reverts, locking funds. Fix: re-validate `o.stake >= a` inside `withdraw()` or slash the pending unbond proportionally.

4. **Medium — `requestUnbond()` overwrites and restarts the unbond delay.** Lines 33–38 allow resetting `unbondAmount` and `unbondAt` on every call, letting an operator shrink a pending unbond and restart the 7-day clock repeatedly. Fix: disallow a new request while one is pending, or require the new amount to exceed the existing one.

5. **Medium — `isActive()` ignores pending unbonds.** Lines 40–42 return true based only on `stake >= MIN_STAKE` even when the entire stake is locked in a pending unbond. Fix: treat pending unbonded amounts as non-active or subtract `unbondAmount` from the active check.

6. **Low — `MIN_STAKE` never enforced.** Line 1 defines `MIN_STAKE = 1 ether` but `stake()` (lines 26–28) accepts any value and no post-reduction check exists. Fix: `require(msg.value >= MIN_STAKE)` in `stake()` and enforce the floor after challenges, slashes, and partial unbonds.

7. **Low — No economic invariant between contract ETH and sum of stakes.** No function compares `address(this).balance` to `sum(ops[].stake)` across the contract (lines 26–69). Fix: add an invariant view function and reconcile on slash/challenge.

8. **Low — No events for economic state changes.** Lines 26–69 emit no events for stake, unbond, withdraw, challenge, or slash. Fix: emit `Staked`, `UnbondRequested`, `Withdrawn`, `Challenged`, and `Slashed` events.
