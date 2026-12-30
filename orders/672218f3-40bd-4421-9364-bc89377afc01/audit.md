# Audit: TerracePoolShares

OBSERVATION: The reviewed artifact is the Solidity source `TerracePoolShares` (pragma 0.8.24) as pasted in the brief; no deployment address, tests, or runtime artifacts were provided. (source: supplied brief source block, lines 1-59)
OBSERVATION: The contract tracks ETH backing in `reserve` and share supply in `outstanding`, prices buys/redemptions with `sharePrice`, and restricts `proposeSteward`/`reprice`/`sweepSurplus` to `steward`. (source: TerracePoolShares.sol lines 5-9,15-58)

## Findings (ranked worst first)

OBSERVATION: Finding 1 (High) - Steward repricing can misdirect reserve to steward (TerracePoolShares.sol lines 45-48,50-58). `reprice` accepts any `newPrice` with no minimum/timelock, and `sweepSurplus` computes `backing = outstanding * sharePrice` then sends `reserve - backing` to `steward`. (source: TerracePoolShares.sol lines 45-48,52-57)
INFERENCE: A steward-controlled price drop (including to 0) makes reported backing smaller than held reserve, creating sweepable "surplus" and reducing/zeroing redeemable value for shareholders; this is a fund-misdirection/lock risk contingent on steward action or key compromise. (source: TerracePoolShares.sol lines 26,45-48,52-57)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: Finding 2 (High) - Repricing can make redemptions insolvent and lock users (TerracePoolShares.sol lines 26-31,45-48). `redeem` pays `n * sharePrice` from contract balance and decreases tracked `reserve`, while `reprice` can raise price after buys occurred at a lower price. (source: TerracePoolShares.sol lines 16-19,26-31,45-48)
INFERENCE: If price is raised above the effective backed rate, total payout obligations can exceed ETH held; later `redeem` calls would revert when `call` cannot send the requested value or when tracked accounting underflows, leaving some shareholders unable to exit fully. (source: TerracePoolShares.sol lines 26-31; Solidity 0.8.24 checked arithmetic at lines 29-31)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: Finding 3 (Medium) - `redeem` violates checks-effects-interactions (TerracePoolShares.sol lines 23-31). It performs external `call` at line 27 before decreasing `shares`, `outstanding`, and `reserve` at lines 29-31. (source: TerracePoolShares.sol lines 23-31)
INFERENCE: A reentrant redeem attempt would see unchanged `shares` but, after nested returns, the Solidity 0.8.24 checked subtractions on `shares`/`outstanding`/`reserve` would underflow and revert the whole transaction when redemptions exceed available state; this limits but does not by itself prove a drain. (source: TerracePoolShares.sol lines 24,27-31; pragma 0.8.24 line 2)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: Finding 4 (Low) - New buys reset cooldown for the full balance (TerracePoolShares.sol lines 15-21,23-25). `buy` sets `lastBuy[msg.sender] = block.timestamp` for the buyer address, and `redeem` requires `block.timestamp >= lastBuy[msg.sender] + 1 days`. (source: TerracePoolShares.sol lines 20,25)
INFERENCE: A user buying again delays redemption of previously purchased shares for 1 more day, which can temporarily lock user funds by design/implementation choice. (source: TerracePoolShares.sol lines 20,25)
UNKNOWN: Whether this cooldown reset is intentional product behavior is not established. (source: supplied brief; no specification)

OBSERVATION: Finding 5 (Low) - Stewardship handoff can be bricked by zero/incorrect address (TerracePoolShares.sol lines 34-43). `proposeSteward` accepts any address and `acceptSteward` requires `msg.sender == pendingSteward`. (source: TerracePoolShares.sol lines 34-43)
INFERENCE: Proposing `address(0)` or an inaccessible address would prevent acceptance and leave stewardship unchanged until a correct steward proposal is made; this is an availability/admin-risk, not a direct fund drain. (source: TerracePoolShares.sol lines 36,40-42)
UNKNOWN: No operational key-management requirements were provided to judge acceptability of this admin risk. (source: supplied brief; no governance specification)

OBSERVATION: What was not checked: no compilation, tests, deployment verification, gas analysis, or on-chain state review were performed. (source: this review process; supplied source only)
UNKNOWN: Absence of other vulnerabilities (e.g., integration/ERC20 assumptions, front-end assumptions, or deployment-specific misuse) is not established. (source: supplied source only; no tests, deployment, or broader system context)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
