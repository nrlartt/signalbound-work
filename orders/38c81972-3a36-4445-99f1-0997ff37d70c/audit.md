# RelayStake merged audit

## Summary

This step merged the four specialist notes (math, permissions, economics, control) into one ranked report and did not re-execute any angle or add new source-bound proof records.

## Findings, ranked worst first

### 1. Critical — wardenSlash unilateral slash, no cause, no cap, proceeds to warden

OBSERVATION: `wardenSlash` at RelayStake.sol lines 55-59 requires only `msg.sender == warden`, takes any `op` and any `amount`, subtracts `amount` from `ops[op].stake` at line 51, and sends `amount` to `payable(warden)` at line 52. (source: RelayStake.sol lines 55-59)

OBSERVATION: `warden` is assigned once in the constructor at line 19 and never reassigned, so the role is unchangeable after deployment. (source: RelayStake.sol lines 14, 19)

INFERENCE: The warden can remove up to an operator's entire stake instantly, with no unbond delay, no evidence, and no cap beyond the checked subtraction, and keeps the proceeds. (source: RelayStake.sol lines 55-59)

INFERENCE: If the deployer key is lost or compromised, the role cannot be rotated, making the authority permanent. (source: RelayStake.sol lines 14, 19, 55-59)

Fix: add warden rotation or multisig control, require a slashing cause or evidence, cap the amount, and route proceeds to a treasury or burn address instead of the warden.

### 2. High — challenge halves any stake with no real proof check and instant payout

OBSERVATION: `challenge` at RelayStake.sol lines 42-45 is external with no role check, gates only on `!used[msgHash]` and `proof.length > 0`, then cuts `ops[op].stake / 2` at line 44 and transfers it to `msg.sender` at line 45. (source: RelayStake.sol lines 42-45)

OBSERVATION: `msgHash` is caller-supplied and never bound to `op`; `proof` is never read beyond its length. (source: RelayStake.sol lines 42-49)

INFERENCE: Any address can challenge any operator with a fresh hash and a non-empty byte string, receive half the stake instantly, and skip the 7-day unbond delay. An operator can self-challenge from a second address. (source: RelayStake.sol lines 42-45)

Fix: bind `msgHash` to `op`, reject `msg.sender == op`, verify real evidence, and pay rewards through a delay or to a treasury.

### 3. High — withdraw underflow reverts and locks funds after challenge or slash during pending unbond

OBSERVATION: `requestUnbond` at lines 25-28 sets `o.unbondAmount` and `o.unbondAt`; `withdraw` at lines 33-37 requires `block.timestamp >= o.unbondAt`, zeroes `o.unbondAmount`, then executes `o.stake -= a` at line 34 before `payable(msg.sender).transfer(a)` at line 37. (source: RelayStake.sol lines 25-28, 33-37)

OBSERVATION: `challenge` at line 44 and `wardenSlash` at line 51 can reduce `ops[op].stake` below a recorded `unbondAmount`. (source: RelayStake.sol lines 44, 51)

INFERENCE: If a challenge or slash occurs after `requestUnbond` but before `withdraw`, `o.stake -= a` underflows under Solidity 0.8.24 checked arithmetic and the whole transaction reverts, locking the unbonded withdrawal until more stake is added. (source: RelayStake.sol lines 27, 34, 44, 51)

Fix: re-validate `o.stake >= a` inside `withdraw` or proportionally reduce the pending unbond on slash/challenge.

### 4. Medium — requestUnbond overwrites a pending request and restarts the delay

OBSERVATION: `requestUnbond` at lines 25-28 assigns `o.unbondAmount = amount` and `o.unbondAt = block.timestamp + DELAY` without checking whether a request is already pending or adding to the existing amount. (source: RelayStake.sol lines 25-28)

INFERENCE: An operator can shrink a pending unbond to a tiny amount and restart the 7-day clock repeatedly, delaying final withdrawal while `isActive` still reports the operator as active. (source: RelayStake.sol lines 25-28, 38-39)

Fix: disallow a new request while one is pending, or require the new amount to exceed the existing one.

### 5. Medium — isActive ignores pending unbonds

OBSERVATION: `isActive` at lines 38-39 returns `ops[op].stake >= MIN_STAKE` and does not consider `unbondAmount` or `unbondAt`. (source: RelayStake.sol lines 38-39)

INFERENCE: An operator whose entire stake is locked in a pending unbond can still appear active to off-chain monitors. (source: RelayStake.sol lines 17, 38-39)

Fix: subtract `unbondAmount` from the active check or treat pending unbonds as inactive.

### 6. Low — MIN_STAKE never enforced

OBSERVATION: `MIN_STAKE = 1 ether` is declared at line 17, but `stake` at line 20 accepts any `msg.value` and no function reverts when `stake` falls below `MIN_STAKE` after a challenge, slash, or partial unbond. (source: RelayStake.sol lines 17, 20, 38-39)

INFERENCE: The economic floor represented by `MIN_STAKE` is not enforced anywhere; `isActive` only reads it. (source: RelayStake.sol lines 17, 20, 38-39)

Fix: require `msg.value >= MIN_STAKE` in `stake` and enforce the floor after reductions.

### 7. Low — no economic invariant between contract ETH and sum of stakes

OBSERVATION: No function reads `address(this).balance` or compares it to the sum of all `ops[op].stake` values. (source: RelayStake.sol full contract)

INFERENCE: Challenges and slashes can create a permanent mismatch between recorded liabilities and actual ETH held, but the divergence cannot be measured from the source. (source: RelayStake.sol lines 20, 34, 37, 44, 45, 51, 52)

Fix: add an invariant view function and reconcile on slash and challenge.

### 8. Low — no events for state changes

OBSERVATION: The contract emits no events for stake, unbond, withdraw, challenge, or slash. (source: RelayStake.sol lines 17-59)

INFERENCE: Off-chain monitors cannot observe economic state changes. (source: RelayStake.sol lines 17-59)

Fix: emit `Staked`, `UnbondRequested`, `Withdrawn`, `Challenged`, and `Slashed` events.

## What could not be checked

UNKNOWN: Whether the sum of all `ops[op].stake` values stays equal to the contract's actual ETH balance after challenges and slashes, because no function reads `address(this).balance` and no transaction traces were supplied. (source: RelayStake.sol full contract; no balance-tracking function present)

UNKNOWN: Whether `transfer` to a contract operator, challenger, or warden reverts and rolls back the transaction, because no recipient bytecode or fallback behavior was supplied. (source: RelayStake.sol lines 37, 45, 52; no recipient contracts supplied)

UNKNOWN: Whether `msg.sender` in `challenge` or `wardenSlash` can re-enter `RelayStake` within the 2300 gas `transfer` stipend, because no recipient bytecode was supplied. (source: RelayStake.sol lines 45, 52; Solidity 0.8.24 transfer semantics)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
