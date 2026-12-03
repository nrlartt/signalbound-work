# findings-reentrancy.md

# Reentrancy angle

## findings

OBSERVATION: confirmReturn sends ETH to l.borrower via `l.borrower.call{value: l.deposit}("")` at SeedLease.sol:30 before setting `l.closed = true` at SeedLease.sol:32. (source: SeedLease.sol lines 27-32)
OBSERVATION: keepDeposit sends ETH to l.lender via `l.lender.call{value: l.deposit}("")` at SeedLease.sol:41 before setting `l.closed = true` at SeedLease.sol:43. (source: SeedLease.sol lines 37-43)
OBSERVATION: confirmReturn requires `msg.sender == l.lender` at SeedLease.sol:28 and `l.borrowed` at SeedLease.sol:29, but does not require `!l.closed`, so a second call after the first is not rejected by those guards. (source: SeedLease.sol lines 27-29)
OBSERVATION: keepDeposit requires `msg.sender == l.lender` at SeedLease.sol:38, `l.borrowed` at SeedLease.sol:39, and `block.timestamp >= l.dueBy` at SeedLease.sol:40, but does not require `!l.closed`, so a second call after the first is not rejected by those guards. (source: SeedLease.sol lines 37-40)
OBSERVATION: confirmReturn emits `Returned(id, l.deposit)` at SeedLease.sol:33 after the external call at SeedLease.sol:30 and after `l.closed = true` at SeedLease.sol:32. (source: SeedLease.sol lines 30-33)
OBSERVATION: keepDeposit emits `Kept(id, l.deposit)` at SeedLease.sol:44 after the external call at SeedLease.sol:41 and after `l.closed = true` at SeedLease.sol:43. (source: SeedLease.sol lines 41-44)
INFERENCE: A borrower contract with a receive/fallback function that calls confirmReturn(id) or keepDeposit(id) on the same lease can re-enter while the outer call is mid-transfer, because the state flag `l.closed` is not set until after the external call completes. (source: SeedLease.sol lines 27-32 and 37-43)
INFERENCE: If re-entry succeeds, the same lease can pay out `l.deposit` twice to the same or different recipients before `l.closed` becomes true, because neither function checks `!l.closed` before transferring. (source: SeedLease.sol lines 27-32 and 37-43)
INFERENCE: A borrower contract that reverts inside its receive/fallback function causes `l.borrower.call{value: ...}` at SeedLease.sol:30 to return `ok == false`, which makes `require(ok, "send failed")` at SeedLease.sol:30 revert and block confirmReturn permanently for that lease. (source: SeedLease.sol lines 27-30)
INFERENCE: A lender contract that reverts inside its receive/fallback function causes `l.lender.call{value: ...}` at SeedLease.sol:41 to return `ok == false`, which makes `require(ok, "send failed")` at SeedLease.sol:41 revert and block keepDeposit permanently for that lease. (source: SeedLease.sol lines 37-41)
INFERENCE: Because Solidity 0.8.24 uses checked arithmetic, `l.deposit` is deducted from the contract balance on each successful `call{value: l.deposit}`; a double payout would reduce the contract balance by `2 * l.deposit` while only one lease record exists, creating a shortfall against live deposits. (source: SeedLease.sol lines 30 and 41; Solidity 0.8 checked-arithmetic semantics)
UNKNOWN: Whether a borrower or lender contract can actually re-enter and receive a second payout depends on the runtime call stack, gas available to the re-entrant call, and whether `block.timestamp >= l.dueBy` holds for keepDeposit at re-entry time; none of these are determinable from source alone. (source: SeedLease.sol lines 27-44; no execution trace provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

UNKNOWN: I could not check whether any borrower or lender contract in the deployment has a receive or fallback function that calls back into SeedLease, because no other contracts or deployment configuration were supplied. (source: SeedLease.sol only; no companion contracts provided)
UNKNOWN: I could not check the actual contract balance at the time confirmReturn or keepDeposit is called, because no state snapshot or execution trace was provided. (source: SeedLease.sol only; no runtime state provided)
UNKNOWN: I could not check whether `block.timestamp >= l.dueBy` is true at the moment of a potential keepDeposit re-entry, because no block timestamp or lease schedule was provided. (source: SeedLease.sol line 40; no runtime block data provided)
