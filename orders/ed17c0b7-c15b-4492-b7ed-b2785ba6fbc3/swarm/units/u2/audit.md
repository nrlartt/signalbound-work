# Audit: WindmillGuildDues — Dues Refunds

## Scope
OBSERVATION: This review covers only `refundDues` in the supplied `WindmillGuildDues` contract, as requested for swarm unit 2. (source: supplied brief; WindmillGuildDues.sol lines 32-41)
OBSERVATION: `refundDues` reads `duesOf[msg.sender]`, computes `levy`, sends `amount - levy` to `msg.sender`, then updates `levyHeld`, `refunded`, and `duesPool`. (source: WindmillGuildDues.sol lines 32-41)
UNKNOWN: Guild administration and `payMiller` accounting were not reviewed in this unit. (source: supplied brief unit split; WindmillGuildDues.sol lines 16-23 and 43-47 not analyzed)

## Findings (ranked worst first)

### Finding 1 — Critical: Reentrancy in `refundDues` before state updates
OBSERVATION: `refundDues` performs `(bool ok, ) = payable(msg.sender).call{value: amount - levy}("")` before setting `refunded[msg.sender] = true`, clearing `duesOf[msg.sender]`, or decrementing `duesPool`. (source: WindmillGuildDues.sol lines 36-41)
INFERENCE: A malicious member contract can reenter `refundDues` during the refund callback while `refunded[msg.sender]` is still false and `duesOf[msg.sender]` is unchanged, causing repeated refund payouts if the contract holds sufficient balance. (source: WindmillGuildDues.sol lines 33-41)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
Recommendation: Apply checks-effects-interactions: set `refunded[msg.sender] = true`, set `duesOf[msg.sender] = 0`, update `duesPool` and `levyHeld`, then perform the external call; alternatively add a reentrancy guard.

### Finding 2 — High: Accounting updates occur after external transfer
OBSERVATION: `duesPool -= amount` and `levyHeld += levy` are executed only after the external call succeeds. (source: WindmillGuildDues.sol lines 38-41)
INFERENCE: During reentrancy, multiple calls can observe the same pre-update `duesPool` and `duesOf` values, so later `duesPool -= amount` operations may underflow or leave `duesPool` inconsistent with recorded member dues and contract balance. (source: WindmillGuildDues.sol lines 33-41)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
Recommendation: Update all accounting state before transferring value, and validate that `duesPool` remains consistent with `duesOf` and contract balance.

### Finding 3 — Low: Zero-dues refund can mark a member refunded
OBSERVATION: `refundDues` does not require `amount > 0` before sending `amount - levy` and setting `refunded[msg.sender] = true`. (source: WindmillGuildDues.sol lines 33-41)
INFERENCE: An address with no recorded dues can call `refundDues`, receive zero value, and set its `refunded` flag true; `payDues` later resets that flag, so the practical impact is limited state manipulation rather than fund loss. (source: WindmillGuildDues.sol lines 25-30, 32-41)
UNKNOWN: Whether this state manipulation has any downstream impact in the full association workflow is not established. (source: supplied source only; no broader workflow or specification provided)
Recommendation: Add `require(amount > 0, "no dues")` before processing a refund.

## What Could Not Be Checked
UNKNOWN: No compilation, execution, deployment, or test was performed; this audit is a source-only review. (source: supplied WindmillGuildDues.sol; no runtime environment or tool output available)
UNKNOWN: No reviewed runtime proof record matching this source was provided. (source: supplied brief evidence policy; no proof catalogue entries supplied)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
