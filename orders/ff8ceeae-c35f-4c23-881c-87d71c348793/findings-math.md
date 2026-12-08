# Math findings

## findings

OBSERVATION: The constructor takes `uint256 _threshold` and assigns it directly to `threshold` with no check that it is nonzero or bounded by the warden count. (source: CableVault.sol constructor, lines 42-47)

INFERENCE: A threshold of 0 means `p.approvals == threshold` is true at proposal creation only if approvals were initialized to 0, but since `approve` increments from 0 to 1, `readyAt` is never set by the `==` comparison; however `p.approvals >= threshold` in `execute` is true immediately, so any proposal can execute without delay once `readyAt` is nonzero — but `readyAt` remains 0, so `block.timestamp >= 0` is always true, allowing immediate execution with zero approvals effectively. (source: CableVault.sol lines 42-47, 66-70, 78-84)

OBSERVATION: `approve` increments `p.approvals` with `+= 1` using checked Solidity 0.8 arithmetic; if `p.approvals` is at `type(uint256).max`, the increment reverts. (source: CableVault.sol line 68)

INFERENCE: No realistic overflow path exists because approvals are incremented by one per warden per proposal and there is no mechanism to reset or mass-increment approvals, so the checked arithmetic cannot be practically overflowed. (source: CableVault.sol line 68; Solidity 0.8 checked arithmetic)

OBSERVATION: `execute` transfers `p.value` via `p.to.call{value: p.value}(p.data)` with no check that `p.value <= address(this).balance`. (source: CableVault.sol line 81)

INFERENCE: If `p.value` exceeds the contract balance, the call reverts and the entire `execute` transaction reverts because `require(ok, "call")` follows; this is a denial-of-service for that proposal, not a drain. (source: CableVault.sol lines 81-82)

OBSERVATION: `execute` makes an external call before setting `p.executed = true`, and never checks `p.executed` beforehand. (source: CableVault.sol lines 80-83)

INFERENCE: A reentrant call from `p.to` back into `execute` with the same `id` would pass the checks again because `p.executed` is still false, potentially repeating the transfer; however the value transfer itself reduces the balance, so repetition is bounded by available funds and reverts once insufficient. (source: CableVault.sol lines 80-83)

OBSERVATION: `readyAt` is assigned only when `p.approvals == threshold` exactly (line 70), using `block.timestamp + DELAY` where `DELAY = 2 days`. (source: CableVault.sol lines 69-70)

INFERENCE: If `threshold` is lowered after approvals have already reached or passed the old threshold, `readyAt` may remain 0 because the exact-equality comparison no longer triggers; `block.timestamp >= 0` is always true, so the delay is bypassed. (source: CableVault.sol lines 69-70, 78-80)

OBSERVATION: Division operations do not appear in the contract; there is no division by zero risk from visible arithmetic. (source: CableVault.sol full text)

UNKNOWN: Whether any off-chain or upstream system feeds values into `threshold`, `value`, or proposal data that could introduce unexpected magnitudes, because only the contract source is visible. (source: CableVault.sol full text; no external interfaces visible)

UNKNOWN: The exact block.timestamp values and threshold at deployment are unknown, so whether `readyAt` is ever 0 in practice cannot be determined from source alone. (source: CableVault.sol lines 42-47, 69-70)

## limits

OBSERVATION: This angle covers only arithmetic, rounding, precision, division by zero, and value flow from input to balance; it does not cover authorization, access control, or governance logic. (source: step objective and angle definition)

UNKNOWN: The runtime values of `threshold`, `wardens.length`, and `address(this).balance` at any point cannot be established from static source reading alone. (source: CableVault.sol full text; no execution trace available)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## summary

I reviewed CableVault.sol for arithmetic, rounding, precision, division by zero, and value flow from input to balance, checking the constructor threshold assignment, the approvals increment, the readyAt delay computation, the execute value transfer, and the absence of division operations. This step did not produce the merged and ranked audit.md report or the other three specialist notes.
