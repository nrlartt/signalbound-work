# CableVault merged audit

## Findings ranked worst first

### 1. Repeated execution of an approved proposal (critical)

OBSERVATION: `execute` never checks `p.executed` before the external call and sets `p.executed = true` only after the call returns. (source: CableVault.sol lines 77-83)

INFERENCE: A malicious `p.to` can reenter `execute` for the same `id`; every reentry passes `p.approvals >= threshold` and `block.timestamp >= p.readyAt` because `p.executed` remains false, repeating the `p.value` transfer until the vault balance is exhausted or the call reverts. (source: CableVault.sol lines 77-83)

FIX: Check `p.executed` at the start of `execute` and set it to true before the external call, using a non-reentrant ordering or ReentrancyGuard.

### 2. Single-warden approval threshold bypass (high)

OBSERVATION: `approve` never checks `approved[id][msg.sender]` before incrementing `p.approvals` and setting `approved[id][msg.sender] = true`. (source: CableVault.sol lines 59-66)

INFERENCE: One warden can call `approve` repeatedly for the same proposal and reach any threshold alone, defeating the multi-warden quorum and enabling finding 1 without collusion. (source: CableVault.sol lines 59-66)

FIX: Require `!approved[id][msg.sender]` before incrementing, and only set `readyAt` when the count first reaches the threshold.

### 3. Delay bypass via exact-equality `readyAt` (high)

OBSERVATION: `readyAt` is assigned only when `p.approvals == threshold` exactly, so repeated approvals that skip past the threshold, or a lowered threshold after approvals already exceed it, leave `readyAt` at 0. (source: CableVault.sol lines 63-64, 78-80)

INFERENCE: `block.timestamp >= 0` is always true, so the two-day delay is bypassed and proposals execute immediately. (source: CableVault.sol lines 63-64, 78-80)

FIX: Set `readyAt` when `p.approvals >= threshold` and `p.readyAt == 0`, and ignore further approvals after execution.

### 4. Unbounded `setThreshold` by any single warden (high)

OBSERVATION: `setThreshold` requires only `isWarden[msg.sender]` and assigns `threshold = next` with no upper bound. (source: CableVault.sol lines 93-96)

INFERENCE: One warden can set `threshold` to 0, making every proposal immediately executable, or above the warden count, making execution impossible. (source: CableVault.sol lines 93-96, 77-80)

FIX: Restrict `setThreshold` to a governance role or require `next > 0 && next <= wardens.length` with active-warden accounting.

### 5. Stale approvals and array entries after removal (medium)

OBSERVATION: `removeWarden` sets `isWarden[who] = false` but leaves `who` in the `wardens` array, and `approve` never removes earlier `approved[id][msg.sender]` entries or decrements `p.approvals`. (source: CableVault.sol lines 59-66, 83-86)

INFERENCE: A removed warden's prior approvals still count toward `p.approvals`, so removal does not retract voting power on existing proposals, and `wardenCount()` overstates the active set. (source: CableVault.sol lines 59-66, 83-86)

FIX: Remove the address from the `wardens` array on removal and exclude removed wardens' approvals from the count.

### 6. Arbitrary external call including the vault itself (medium)

OBSERVATION: `execute` performs `(bool ok, ) = p.to.call{value: p.value}(p.data)` with no restriction on `p.to` or `p.data`. (source: CableVault.sol line 80)

INFERENCE: An approved proposal can target `address(this)` and call `addWarden`, or any other contract, giving the vault's funds and governance to arbitrary code. (source: CableVault.sol line 80, lines 88-91)

FIX: Restrict `p.to` to an allowlist or disallow `address(this)` as a target.

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

UNKNOWN: The actual initial warden set, threshold, deployed balances, and whether `addWarden` is ever invoked internally could not be established from static source alone. (source: CableVault.sol full text; no deployment record or call graph supplied)

## What this step did not do

This step only generated audit.md; it did not produce the other three specialist notes.