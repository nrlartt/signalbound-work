# Audit: WindmillGuildDues — Payments and Accounting

## Scope
OBSERVATION: This review covers `payMiller` and `duesPool` consistency in the supplied `WindmillGuildDues` contract. (source: supplied brief; WindmillGuildDues.sol lines 43-47)
OBSERVATION: `payDues` increments both `duesOf[msg.sender]` and `duesPool` by `msg.value`. (source: WindmillGuildDues.sol lines 25-30)
OBSERVATION: `refundDues` decrements `duesPool` by `amount` but does not clear or reduce `duesOf[msg.sender]`. (source: WindmillGuildDues.sol lines 32-41)
OBSERVATION: `payMiller` decrements `duesPool` by `amount` and transfers `amount` to `miller`, but does not update any `duesOf` entry. (source: WindmillGuildDues.sol lines 43-47)
UNKNOWN: Guild administration and refund reentrancy were reviewed by other units and are not re-audited here. (source: supplied brief unit split; WindmillGuildDues.sol lines 16-23 and 32-41 not analyzed in this unit)

## Findings (ranked worst first)

### Finding 1 — Medium: `duesPool` can diverge from recorded member dues
OBSERVATION: `duesOf` is never decremented by `refundDues` or `payMiller`, while `duesPool` is decremented by both. (source: WindmillGuildDues.sol lines 32-47)
INFERENCE: After a refund or miller payment, `duesPool` can be lower than the sum of `duesOf` values, so `duesPool` no longer represents the dues still recorded for members. (source: WindmillGuildDues.sol lines 25-47)
UNKNOWN: Whether the association relies on `duesOf` as an authoritative per-member ledger after refunds or payments is not established. (source: supplied source only; no specification or workflow provided)
Recommendation: Define and enforce an invariant between `duesPool` and `duesOf`, such as clearing or reducing `duesOf` when dues leave the pool.

### Finding 2 — Medium: `payMiller` has no explicit amount bound before transfer
OBSERVATION: `payMiller` checks only `msg.sender == guildMaster`, then calls `miller.transfer(amount)` and executes `duesPool -= amount`. (source: WindmillGuildDues.sol lines 43-47)
INFERENCE: If `amount` exceeds `duesPool`, the subtraction reverts under Solidity 0.8 checked arithmetic; if `amount` is within `duesPool` but exceeds the contract balance, `transfer` reverts. (source: WindmillGuildDues.sol lines 43-47; Solidity 0.8 checked arithmetic)
UNKNOWN: Whether `duesPool` is intended to be the sole spendable balance, or whether levy-held funds may also be spent, is not established. (source: supplied source only; no specification provided)
Recommendation: Add explicit checks such as `amount > 0`, `amount <= duesPool`, and `amount <= address(this).balance` before transferring.

### Finding 3 — Low: `miller.transfer` can fail for contract recipients
OBSERVATION: `payMiller` uses `miller.transfer(amount)`, which forwards a fixed gas stipend. (source: WindmillGuildDues.sol line 45)
INFERENCE: A miller implemented as a contract whose receive or fallback logic requires more than the transfer stipend can cause `payMiller` to revert, blocking that payment path. (source: WindmillGuildDues.sol line 45)
UNKNOWN: Whether millers are expected to be EOAs or contracts with simple receive functions is not established. (source: supplied source only; no specification provided)
Recommendation: Consider using a pull-payment pattern or a low-level call with documented gas and failure handling if contract millers are expected.

## What Could Not Be Checked
UNKNOWN: No compilation, execution, deployment, or test was performed; this audit is a source-only review. (source: supplied WindmillGuildDues.sol; no runtime environment or tool output available)
UNKNOWN: No reviewed runtime proof record matching this source was provided. (source: supplied brief evidence policy; no proof catalogue entries supplied)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
