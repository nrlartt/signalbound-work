# Audit: LanternSlideHire — Keepership and Fee Settings

## Scope
OBSERVATION: This review covers only the Keepership and Fee Settings angle named in the brief: `passKeepership` and `setHireFeeBps`. (source: supplied brief and supplied source `LanternSlideHire.sol`)
OBSERVATION: The supplied source is a single Solidity ^0.8.24 contract named `LanternSlideHire`. (source: supplied source, lines 1-4)
UNKNOWN: No reviewed runtime proof record was provided for this source. (source: task evidence policy stating no reviewed runtime proof matches the supplied source)

## Findings (ranked)

### 1. Unrestricted keepership transfer (highest)
OBSERVATION: `passKeepership(address nextKeeper)` is `external` and assigns `lanternKeeper = nextKeeper` with no `msg.sender` check, modifier, or zero-address check. (source: supplied source, lines 17-19)
OBSERVATION: `lanternKeeper` is the role checked by `setHireFeeBps` and `emptyFeeChest` via `require(msg.sender == lanternKeeper, "only keeper")`. (source: supplied source, lines 7, 21-24, 40-46)
INFERENCE: The source allows any caller to change `lanternKeeper`, which would change who can call keeper-gated functions; this is a source-observed access-control hypothesis, not a verified takeover. (source: supplied source, lines 17-19, 21-24, 40-46)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 2. No upper bound on hire fee basis points
OBSERVATION: `setHireFeeBps(uint256 nextBps)` only requires `msg.sender == lanternKeeper` and sets `hireFeeBps = nextBps` with no maximum bound. (source: supplied source, lines 21-24)
OBSERVATION: `returnSlide` computes `uint256 fee = (amt / 10000) * hireFeeBps;` and then executes `payable(msg.sender).call{value: amt - fee}("")`. (source: supplied source, lines 31-36)
INFERENCE: When `hireFeeBps > 10000` and `amt > 0`, the computed `fee` can exceed `amt`, making `amt - fee` a checked-arithmetic revert under Solidity 0.8; this is a source-observed revert hypothesis for `returnSlide`, not a verified fund-loss proof. (source: supplied source, lines 2, 31-36)
INFERENCE: A fee value of exactly `10000` would make `fee == amt` when `amt` is divisible by 10000, leaving a zero refund; this is a boundary observation from the same formula. (source: supplied source, lines 34-36)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## What could not be checked
UNKNOWN: Whether deployment, governance, or off-chain procedures restrict who may call `passKeepership` or what `nextBps` values are acceptable could not be established. (source: supplied source only; no deployment, governance, or specification documents provided)
UNKNOWN: Whether `lanternKeeper` is intended to be an EOA, multisig, or governed contract could not be established. (source: supplied source only; constructor sets `lanternKeeper = msg.sender` at line 13-15 but no deployment context was provided)
UNKNOWN: The brief's other angles (reentrancy in `returnSlide`, deposit/chest accounting, `hireSlide` replacement behavior, locked returned slides, division-before-multiplication truncation) were not reviewed in this unit. (source: brief scope assignment for this step; only Keepership and Fee Settings reviewed)
UNKNOWN: No compilation, execution, deployment, or test was performed. (source: this review was a static reading of the supplied source only)
