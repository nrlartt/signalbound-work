# Audit: LanternSlideHire — Deposit and Chest Accounting

## Scope
OBSERVATION: This review covers only the Deposit and Chest Accounting angle: `hireSlide` deposit/projectionist handling, returned-slide deposit behavior, and hire-fee calculation. (source: supplied brief; supplied source `LanternSlideHire.sol`)
OBSERVATION: The supplied source is one Solidity ^0.8.24 contract, `LanternSlideHire`. (source: supplied source `LanternSlideHire.sol`, lines 1-4)
OBSERVATION: No reviewed runtime proof record was provided for this source. (source: task evidence policy stating no reviewed runtime proof matches the supplied source)

## Findings (ranked)

### 1. `hireSlide` accumulates deposit and replaces projectionist (highest)
OBSERVATION: `hireSlide` requires `msg.value > 0 && projectionist != address(0)`, then executes `slideDeposit[slideId] += msg.value` and `projectionistOf[slideId] = projectionist`. (source: supplied source `LanternSlideHire.sol`, lines 23-27)
OBSERVATION: `hireSlide` has no check for existing deposit, existing projectionist, or `returned[slideId]`. (source: supplied source `LanternSlideHire.sol`, lines 23-27)
OBSERVATION: `returnSlide` authorizes refund by `msg.sender == projectionistOf[slideId]` and uses `slideDeposit[slideId]` as the refund base. (source: supplied source `LanternSlideHire.sol`, lines 28-34)
INFERENCE: A later `hireSlide` call can change which address satisfies `returnSlide`'s projectionist check and can increase the stored deposit base; this is a source-observed accounting/authorization mismatch hypothesis. (source: supplied source `LanternSlideHire.sol`, lines 23-34)
UNKNOWN: Whether projectionist replacement or deposit accumulation is intended behavior could not be established. (source: supplied source `LanternSlideHire.sol`, lines 23-27; no specification provided)

### 2. Returned-slide deposits remain stored and non-refundable by `returnSlide`
OBSERVATION: `returnSlide` reads `amt = slideDeposit[slideId]`, sends `amt - fee`, adds `fee` to `feeChest`, and sets `returned[slideId] = true`; it does not set `slideDeposit[slideId]` to zero. (source: supplied source `LanternSlideHire.sol`, lines 31-37)
OBSERVATION: `returnSlide` reverts when `returned[slideId]` is true. (source: supplied source `LanternSlideHire.sol`, line 29)
OBSERVATION: `hireSlide` can still execute `slideDeposit[slideId] += msg.value` after return because it does not check `returned[slideId]`. (source: supplied source `LanternSlideHire.sol`, lines 23-27)
INFERENCE: After return, the stored deposit value remains in contract state and later `hireSlide` additions increase it, but `returnSlide` provides no path to refund that stored amount again. (source: supplied source `LanternSlideHire.sol`, lines 23-37)
UNKNOWN: Whether deposits should be cleared, blocked after return, or handled by another mechanism could not be established. (source: supplied source `LanternSlideHire.sol`, lines 23-45; no specification provided)

### 3. Fee calculation truncates before basis-point multiplication
OBSERVATION: `returnSlide` computes `uint256 fee = (amt / 10000) * hireFeeBps;`. (source: supplied source `LanternSlideHire.sol`, line 33)
OBSERVATION: Solidity uint256 division truncates toward zero. (source: Solidity ^0.8.24 uint256 arithmetic semantics; supplied source `LanternSlideHire.sol`, lines 2, 33)
INFERENCE: When `amt < 10000` or `amt` is not divisible by 10000, integer truncation makes the computed fee smaller than `(amt * hireFeeBps) / 10000` would produce. (source: supplied source `LanternSlideHire.sol`, line 33)
UNKNOWN: The intended rounding rule and expected `hireFeeBps` range were not established in this unit. (source: supplied source `LanternSlideHire.sol`, lines 10, 18-21, 33; keepership/fee settings out of scope)

## What could not be checked
UNKNOWN: No compilation, execution, deployment, or test was performed. (source: this review was a static reading of supplied source `LanternSlideHire.sol` only)
UNKNOWN: Keepership and fee-setting behavior (`passKeepership`, `setHireFeeBps`) was not reviewed in this unit. (source: brief scope assignment for this step; supplied source `LanternSlideHire.sol`)
UNKNOWN: Slide return reentrancy/completion behavior was not reviewed in this unit except where `returnSlide` reads `slideDeposit`, `hireFeeBps`, and `feeChest`. (source: brief scope assignment for this step; supplied source `LanternSlideHire.sol`)
UNKNOWN: No reviewed runtime proof record was available to confirm or refute exploitability. (source: task evidence policy stating no reviewed runtime proof matches the supplied source)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

No reviewed runtime proof matches the supplied source. Do not assert exploitation or safety; report source observations and unresolved hypotheses.
