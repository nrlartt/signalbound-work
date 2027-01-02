# PrizePoolRaffle.sol Security Review

## Scope
OBSERVATION: Reviewed only the supplied Solidity 0.8.24 contract `PrizePoolRaffle.sol`; no other files, deployment artifacts, or tests were provided. (source: user brief containing PrizePoolRaffle.sol)
UNKNOWN: Compiler settings, deployed bytecode, operator identity/behavior, chain configuration, and external integrations were not available. (source: brief contained only PrizePoolRaffle.sol source)

## Findings (worst first)

OBSERVATION: Finding 1 (High) — Predictable winner selection in `PrizePoolRaffle.sol` line 24 computes `idx` from `keccak256(abi.encodePacked(block.timestamp, block.prevrandao, entrants.length)) % entrants.length`. (source: PrizePoolRaffle.sol, line 24)
INFERENCE: These inputs are observable and can be influenceable around block inclusion, so the selection is not a robust randomness source for a value-bearing raffle; this matters because winner choice may be biased. (source: PrizePoolRaffle.sol, line 24)
UNKNOWN: Practical bias or manipulation feasibility for a specific deployment/chain is not established. (source: supplied source only; no chain, validator, mempool, or runtime data)

OBSERVATION: Finding 2 (High) — In `drawWinner()`, external ETH transfers occur to `winner` at line 28 and to `operator` at line 30 before `delete entrants` at line 32; `enter()` only checks `closed` and payment at lines 16-18. (source: PrizePoolRaffle.sol, lines 16-18, 28-32)
INFERENCE: This call-before-state-clear ordering is a reentrancy-sensitive pattern because recipient callbacks execute before entrant state is reset; this matters because state/flow assumptions during payout may be violated. (source: PrizePoolRaffle.sol, lines 16-18, 28-32)
UNKNOWN: Whether this pattern causes harmful state change in a concrete execution is not established. (source: supplied source and limited proof catalogue; no reviewed proof record or independent PoC)

OBSERVATION: Finding 3 (Medium) — `closed` is declared at line 9 and checked in `enter()` at line 16, but no function sets `closed` to `true`. (source: PrizePoolRaffle.sol, lines 9, 16, 21-39)
INFERENCE: The contract lacks an explicit lifecycle stop, so entries and draws can continue after a draw unless controlled off-chain; this matters for operational control and expected raffle finality. (source: PrizePoolRaffle.sol, lines 9, 16-18, 21-33)

OBSERVATION: Finding 4 (Medium) — `setFeeBps` assigns `feeBps = newBps` with no upper bound at line 37; `drawWinner()` computes `fee = (total * feeBps) / 10000` and pays `total - fee` at lines 27-28. (source: PrizePoolRaffle.sol, lines 27-28, 35-38)
INFERENCE: If `newBps > 10000`, Solidity 0.8 checked subtraction for `total - fee` would revert the payout transaction, blocking that draw payout path; this matters for availability/administrative misuse. (source: PrizePoolRaffle.sol, lines 27-28, 35-38; Solidity 0.8 checked arithmetic behavior)

OBSERVATION: Finding 5 (Low) — `enter()` requires `msg.value >= ticketPrice` and pushes one entrant without refunding excess at lines 17-18. (source: PrizePoolRaffle.sol, lines 17-18)
INFERENCE: Overpaid ETH remains in the contract balance and is included in later payout accounting; this matters because users may lose unintended excess funds. (source: PrizePoolRaffle.sol, lines 17-18, 26-30)

## What could not be checked
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploit, drain, theft, wraparound, or reentrancy impact is asserted as established. (source: semantic evidence policy; supplied source only)
UNKNOWN: No compilation, testing, deployment, symbolic execution, or on-chain verification was performed. (source: read-only source review constraint)
