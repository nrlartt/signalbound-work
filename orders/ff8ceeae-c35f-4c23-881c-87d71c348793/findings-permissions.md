# findings-permissions.md

# findings-permissions.md

## summary

I read the CableVault source for every access control, every role, and every path that skips one, and recorded each permission finding with its file and line, why it matters, and what this angle could not check. This step did not produce the merged and ranked audit.md report.

## findings

OBSERVATION: The constructor sets `isWarden[initial[i]] = true` for every entry in `initial` without rejecting duplicate addresses, so duplicate wardens can be accepted at deployment. (source: CableVault.sol lines 43-46)

INFERENCE: Duplicate wardens inflate `wardens.length` while `isWarden` stays a single boolean, so the warden count and the effective voting power can diverge. (source: CableVault.sol lines 43-46 and 68-70)

OBSERVATION: The constructor assigns `threshold = _threshold` without requiring that it is greater than zero or not greater than the number of initial wardens. (source: CableVault.sol lines 47-48)

INFERENCE: A zero threshold lets any proposal reach `p.approvals == threshold` on the first approval, and a threshold above the warden count can never be satisfied, so both extremes break the intended gating. (source: CableVault.sol lines 47-48 and 60-64)

OBSERVATION: `propose` requires `isWarden[msg.sender]` before creating a proposal. (source: CableVault.sol lines 53-57)

INFERENCE: Only wardens can propose; there is no permission path that skips this check for proposal creation. (source: CableVault.sol lines 53-57)

OBSERVATION: `approve` requires `isWarden[msg.sender]` but never checks `approved[id][msg.sender]` before incrementing `p.approvals` and setting `approved[id][msg.sender] = true`. (source: CableVault.sol lines 59-66)

INFERENCE: A single warden can call `approve` repeatedly for the same proposal and reach any threshold alone, so one warden can satisfy the approval count without other wardens. (source: CableVault.sol lines 59-66)

OBSERVATION: `approve` sets `p.readyAt = block.timestamp + DELAY` only when `p.approvals == threshold` exactly. (source: CableVault.sol lines 63-64)

INFERENCE: If approvals skip past the threshold (for example by repeated approvals from one warden) or the threshold is lowered after approvals already exceed it, `readyAt` stays 0 and the delay requirement `block.timestamp >= p.readyAt` is satisfied immediately. (source: CableVault.sol lines 63-64 and 78-79)

OBSERVATION: `approve` does not prevent a warden who has already been removed (via `removeWarden`) from having their earlier approval remain recorded in `approved[id][msg.sender]` and counted in `p.approvals`. (source: CableVault.sol lines 59-66 and 83-86)

INFERENCE: Approvals by a removed warden continue to count toward the threshold, so removal does not retract that warden's voting power on existing proposals. (source: CableVault.sol lines 59-66 and 83-86)

OBSERVATION: `execute` requires `p.approvals >= threshold` and `block.timestamp >= p.readyAt`, then performs `(bool ok, ) = p.to.call{value: p.value}(p.data)` and only afterwards sets `p.executed = true`. (source: CableVault.sol lines 77-81)

INFERENCE: Because `executed` is never checked before the call and is set only after the call, the same proposal can be executed repeatedly as long as approvals and the delay condition still hold. (source: CableVault.sol lines 77-81)

OBSERVATION: `execute` makes an arbitrary call to `p.to` with `p.value` and `p.data`, with no restriction on the target address or the call data. (source: CableVault.sol line 80)

INFERENCE: Any warden who can get a proposal approved can direct the vault to call any contract, including the vault itself, with arbitrary calldata. (source: CableVault.sol line 80)

OBSERVATION: `execute` requires `ok` from the external call, so a reverting target reverts the whole execution and no state change persists for that call. (source: CableVault.sol lines 80-81)

INFERENCE: A reverting call blocks that execution attempt but does not block other proposals or prevent re-execution of the same proposal once the revert condition is cleared. (source: CableVault.sol lines 80-81)

OBSERVATION: `addWarden` requires `msg.sender == address(this)` and then pushes `who` onto `wardens` and sets `isWarden[who] = true`. (source: CableVault.sol lines 88-91)

INFERENCE: Only the vault contract itself can add wardens through this function; no external account can call it directly. (source: CableVault.sol lines 88-91)

OBSERVATION: `removeWarden` requires `msg.sender == address(this)` and sets `isWarden[who] = false` without removing `who` from the `wardens` array. (source: CableVault.sol lines 83-86)

INFERENCE: `removeWarden` leaves the address in the `wardens` array, so `wardens.length` and `wardenCount()` overstate the active warden set even after removal. (source: CableVault.sol lines 83-86)

OBSERVATION: `setThreshold` requires `isWarden[msg.sender]` and assigns `threshold = next` with no upper bound. (source: CableVault.sol lines 93-96)

INFERENCE: Any single warden can call `setThreshold` to 0 or to a value above the warden count, breaking the intended quorum. (source: CableVault.sol lines 93-96)

OBSERVATION: `wardenCount` returns `wardens.length` and is a public view function with no access restriction. (source: CableVault.sol lines 98-100)

INFERENCE: Anyone can read the warden count, but this is read-only state exposure and does not by itself change permissions. (source: CableVault.sol lines 98-100)

OBSERVATION: `receive() external payable {}` exists and accepts Ether with no access control. (source: CableVault.sol line 51)

INFERENCE: Anyone can send Ether to the vault, which increases the balance available to proposals but does not itself authorize spending. (source: CableVault.sol line 51)

## limits

UNKNOWN: Whether `addWarden` is ever invoked by the vault in any fallback, receive, or other internal path could not be established from this angle, because no such internal caller appears in the supplied source and no call graph or deployment trace was provided. (source: CableVault.sol lines 1-100; no internal caller of addWarden visible)

UNKNOWN: Whether any proposal in practice targets the vault's own address to call `addWarden` could not be established, because no proposals or deployment state were supplied. (source: CableVault.sol lines 1-100; no proposal data or deployment trace provided)

UNKNOWN: The actual initial warden set, threshold, and deployed balances could not be established, because only the source contract was supplied without deployment parameters or state. (source: CableVault.sol lines 43-48; no deployment record provided)
