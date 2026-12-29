# Audit: SalarBrineRoyaltyVault

## Scope
OBSERVATION: Reviewed the supplied Solidity source for `SalarBrineRoyaltyVault` (pragma ^0.8.24) as provided in the brief; no other files were supplied. (source: brief source excerpt, lines 1-45)
UNKNOWN: No deployment address, tests, compiler run, execution trace, or reviewed runtime proof record were provided. (source: brief text; no artifacts beyond the pasted source)
UNKNOWN: No reviewed runtime proof matches the supplied source. (source: supplied source and limited proof catalogue)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## Findings (worst first)

### 1. Steward rotation has inverted access control (High)
OBSERVATION: `rotateSteward` requires `msg.sender != steward` and then sets `steward = next` with no other access control (lines 16-19). (source: brief source, lines 16-19)
INFERENCE: Any address other than the current steward can set `steward`, while the current steward cannot rotate; this is a likely access-control defect that could enable unauthorized share configuration. (source: OBSERVATION from lines 16-19 and steward-gated `setCooperativeShare` at lines 26-30)
UNKNOWN: Whether this behavior was intended or a deployment risk cannot be established without project requirements. (source: supplied source only; no specification)

### 2. Claim payout uses live balance with no accounting (High)
OBSERVATION: `claimRoyalty` computes payout as `(address(this).balance * s) / 10_000` and sends it via `msg.sender.call{value: payout}("")` (lines 36-37), but it does not update `claimable`, `cooperativeShares`, `totalShares`, or any claimed marker (lines 33-39). (source: brief source, lines 8, 33-39)
OBSERVATION: `depositRoyalty` accepts ETH only when `msg.value > 0` and records no per-deposit accounting (lines 21-23). (source: brief source, lines 21-23)
INFERENCE: A caller with a nonzero share may receive repeated payouts based on the contract's current balance; because the external call occurs before any state change, a reentrant claim path is a hypothesis, but complete fund-loss impact depends on balances, share values, and execution order. (source: OBSERVATION from lines 33-39)
UNKNOWN: Actual fund-loss impact is not established; no reviewed proof record or execution trace was provided. (source: supplied source and limited proof catalogue; no independent PoC)

### 3. Share assignment lacks total cap and can revert on underflow (Medium)
OBSERVATION: `setCooperativeShare` computes `totalShares = totalShares - cooperativeShares[coop] + bps` and stores `bps` under a steward-only check (lines 26-30); no check enforces `bps <= 10_000` or `totalShares <= 10_000`. (source: brief source, lines 26-30)
INFERENCE: The steward can over-allocate shares so combined payout calculations exceed the intended basis-point denominator; additionally, Solidity 0.8 checked arithmetic may revert the update if `totalShares < cooperativeShares[coop]`, blocking that assignment path. (source: OBSERVATION from lines 26-30 and pragma ^0.8.24 at line 2)
UNKNOWN: Whether share totals are managed off-chain or by a trusted steward process is not established. (source: supplied source only; no operational specification)

### 4. Packed batch key is collision-prone for dynamic arrays (Low)
OBSERVATION: `batchKey` returns `keccak256(abi.encodePacked(coops, amounts))` over two dynamic address/uint256 arrays (lines 42-44). (source: brief source, lines 42-44)
INFERENCE: Different `(coops, amounts)` inputs can produce identical packed encodings, so a batch identifier derived this way may collide if used for authorization or deduplication. (source: OBSERVATION from lines 42-44)
UNKNOWN: `batchKey` is not referenced elsewhere in the supplied contract, so external usage and impact cannot be established. (source: supplied source, lines 1-45)

## What could not be checked
UNKNOWN: No compilation, tests, deployment, or runtime verification were performed; this is a source-only review. (source: review method; no execution artifacts)
UNKNOWN: Off-chain requirements, intended steward/claim semantics, and production deployment context were not provided. (source: brief text only)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
