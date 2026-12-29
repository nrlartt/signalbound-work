# Audit: LanternSlideHire — Slide Return and Reentrancy

## Scope
OBSERVATION: This review covers only the Slide Return and Reentrancy angle named in the brief, centered on `returnSlide`. (source: supplied brief and supplied source `LanternSlideHire.sol`)
OBSERVATION: The supplied source is a single Solidity ^0.8.24 contract named `LanternSlideHire`. (source: supplied source `LanternSlideHire.sol`, lines 1-4)
OBSERVATION: No reviewed runtime proof record was provided for this source. (source: task evidence policy stating no reviewed runtime proof matches the supplied source)

## Findings (ranked)

### 1. External refund before state update creates reentrancy window (highest)
OBSERVATION: `returnSlide` checks `msg.sender == projectionistOf[slideId]` and `!returned[slideId]`, then reads `amt = slideDeposit[slideId]`. (source: supplied source `LanternSlideHire.sol`, lines 27-32)
OBSERVATION: `returnSlide` computes `fee = (amt / 10000) * hireFeeBps` and performs `payable(msg.sender).call{value: amt - fee}("")` before `feeChest += fee` and `returned[slideId] = true`. (source: supplied source `LanternSlideHire.sol`, lines 33-37)
OBSERVATION: No reentrancy guard or state update occurs before the external call in `returnSlide`. (source: supplied source `LanternSlideHire.sol`, lines 27-37)
INFERENCE: Because `returned[slideId]` remains false during the external call, a contract caller could re-enter `returnSlide` and pass the `!returned[slideId]` check; this is a source-observed reentrancy hypothesis only. (source: supplied source `LanternSlideHire.sol`, lines 28-37)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 2. Checked arithmetic and call failure limit completion of reentrant/refund paths
OBSERVATION: `returnSlide` computes `amt - fee` and performs the external call under Solidity ^0.8.24 checked arithmetic, then requires `ok`. (source: supplied source `LanternSlideHire.sol`, lines 2, 34-36)
OBSERVATION: `feeChest += fee` and `returned[slideId] = true` execute only after the external call succeeds. (source: supplied source `LanternSlideHire.sol`, lines 35-37)
INFERENCE: A reentrant or normal path that causes checked-subtraction underflow, insufficient payable value availability, or a failed call would revert that path; ordering alone does not establish a completed repeated refund. (source: supplied source `LanternSlideHire.sol`, lines 2, 34-37)
UNKNOWN: Whether any specific caller code, contract balance, or call sequence would complete or revert could not be established. (source: supplied source only; no caller code, balance state, or execution trace provided)

## What could not be checked
UNKNOWN: No compilation, execution, deployment, or test was performed. (source: this review was a static reading of the supplied source `LanternSlideHire.sol` only)
UNKNOWN: Whether `projectionistOf[slideId]` can be a contract capable of re-entry could not be established. (source: supplied source `LanternSlideHire.sol`, lines 26-35; no deployment/caller context provided)
UNKNOWN: Keepership/fee-setting behavior and deposit/chest accounting (including `hireSlide` replacement, locked returned slides, and fee truncation) were not reviewed in this unit except where `returnSlide` reads `slideDeposit`, `hireFeeBps`, and `feeChest`. (source: brief scope assignment for this step; supplied source `LanternSlideHire.sol`)
UNKNOWN: No reviewed runtime proof record was available to confirm or refute the reentrancy hypothesis. (source: task evidence policy stating no reviewed runtime proof matches the supplied source)
