# Findings - Control Flow Shape

## Findings

OBSERVATION: `processRefunds` performs an external call inside a loop at `who.call{value: amt}("")` (line 40) within `for (uint256 i = 0; i < count && queueHead < queueTail; i++)` (line 35-42), and it requires success with `require(ok, "refund failed")` (line 41). (source: MirrorSeasonTicketPool.sol lines 35-42)
INFERENCE: Because the external call is made to an attacker-controlled or malfunctioning `who` address taken from the queue (line 36) and the whole transaction reverts on failure (line 41), a single recipient that reverts on receipt can block further progress of the queue at that entry; the revert propagates and rolls back the `queueHead++` and `tickets[who] = 0` effects for that iteration. (source: MirrorSeasonTicketPool.sol lines 36-42)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: In `processRefunds`, state updates `queueHead++` (line 37) and `tickets[who] = 0` (line 39) occur before the external call `who.call{value: amt}("")` (line 40), while `sold` is never decremented and `ticketPrice` is re-read at refund time (line 38); there is no reentrancy guard. (source: MirrorSeasonTicketPool.sol lines 34-43)
INFERENCE: The ordering reduces same-entry double-payment risk because the entry's head index and ticket balance are cleared before the external call, but the external call still transfers control to `who` mid-loop, allowing reentrant execution to observe partially-processed queue state (advanced `queueHead`, zeroed ticket balance for the current entry, unchanged `sold`). (source: MirrorSeasonTicketPool.sol lines 35-42)
UNKNOWN: Whether reentrancy through the `processRefunds` external call can produce a harmful state transition beyond the bounded source observation is not established. (source: MirrorSeasonTicketPool.sol lines 34-43; no reviewed runtime proof matches the supplied source)

OBSERVATION: `withdrawProceeds` performs an external call `(bool ok, ) = to.call{value: address(this).balance}("")` (line 53) after an access check (line 52) and requires success (line 54), with no state variable updated before or after the call. (source: MirrorSeasonTicketPool.sol lines 51-55)
INFERENCE: The function follows a check-then-interact pattern with no internal accounting state mutation; reentrant entry would still be constrained by the `msg.sender == curator` check (line 52), but the external call hands control to the `to` address chosen by the curator. (source: MirrorSeasonTicketPool.sol lines 51-55)
UNKNOWN: A concrete harmful reentrancy path through `withdrawProceeds` is not established from source alone. (source: MirrorSeasonTicketPool.sol lines 51-55; no reviewed runtime proof matches the supplied source)

OBSERVATION: `requestRefund` checks `tickets[msg.sender] > 0` (line 46), appends `msg.sender` to `refundQueue[queueTail++]` (line 47), and makes no external call and no change to `tickets[msg.sender]` or `sold`. (source: MirrorSeasonTicketPool.sol lines 45-48)
INFERENCE: The ordering (check-then-append with no ticket-state transition) means the same address can be enqueued again while its ticket balance remains nonzero, which affects later control flow in `processRefunds` when duplicate entries are processed. (source: MirrorSeasonTicketPool.sol lines 45-48, 35-42)

OBSERVATION: `buyTickets` performs checks (lines 26-28), then updates `tickets[msg.sender]` (line 29) and `sold` (line 30), and makes no external call; arithmetic is under Solidity 0.8.24 checked semantics (line 2). (source: MirrorSeasonTicketPool.sol lines 2, 25-31)
INFERENCE: From a control-flow shape perspective, `buyTickets` has no external-call reentrancy surface and uses checks-before-effects ordering. (source: MirrorSeasonTicketPool.sol lines 25-31)

OBSERVATION: The only loop in the contract is the `for` loop in `processRefunds` (line 35), which is bounded by the caller-supplied `count` and the `queueHead < queueTail` condition. (source: MirrorSeasonTicketPool.sol lines 35-42)
INFERENCE: The loop does not have an unbounded iteration condition by itself; termination per transaction is bounded by `count` and remaining queue length. (source: MirrorSeasonTicketPool.sol lines 35-42)

OBSERVATION: No reviewed runtime proof matches the supplied source. (source: supplied task brief: "No reviewed runtime proof matches the supplied source.")

## Limits

UNKNOWN: No on-chain deployment, compiler run, test execution, or runtime trace was performed; all findings are based on static reading of the supplied source only. (source: supplied task brief and MirrorSeasonTicketPool.sol)
UNKNOWN: Whether any reentrancy path is reachable and harmful under real deployment conditions (compiler settings, deployed balances, queue contents, curator identity) is not established. (source: MirrorSeasonTicketPool.sol lines 34-55; no reviewed runtime proof)
UNKNOWN: Gas behavior under large `count` values was not measured; the source shows a bounded loop but no empirical gas limit evidence was reviewed. (source: MirrorSeasonTicketPool.sol line 35; no execution evidence)
UNKNOWN: This note covers control-flow shape only (reentrancy, loops, external calls, ordering). Pricing/accounting correctness, refund-queue economics/duplicate-entry remediation, and treasury/governance authorization design are outside this angle and left to the designated specialists. (source: supplied task brief specialist assignments)
