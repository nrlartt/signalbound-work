# Math findings

## findings

OBSERVATION: The contract contains no division operators in the supplied source. (source: supplied source, lines 1-55)
OBSERVATION: `buyTickets` computes `n * ticketPrice` in `require(msg.value >= n * ticketPrice, "underpaid")`. (source: supplied source, line 28)
OBSERVATION: `processRefunds` computes `tickets[who] * ticketPrice` as `amt`. (source: supplied source, line 38)
OBSERVATION: Solidity `^0.8.24` checked arithmetic applies to these multiplications unless explicitly unchecked. (source: supplied source, line 2)
INFERENCE: A sufficiently large `n` or `tickets[who]` can make `n * ticketPrice` or `tickets[who] * ticketPrice` overflow and revert under checked arithmetic, rather than wrap. (source: supplied source, lines 28 and 38)
OBSERVATION: `ticketPrice` is mutable and defaults to `0.01 ether`. (source: supplied source, lines 6 and 20-22)
OBSERVATION: `processRefunds` derives `amt` from the current `ticketPrice`, not from a stored purchase price. (source: supplied source, lines 36-39)
INFERENCE: If `ticketPrice` changes between purchase and refund, the refund amount changes proportionally to the current price and the stored ticket count. (source: supplied source, lines 6, 20-22, 28, 36-39)
OBSERVATION: `buyTickets` does not refund `msg.value - n * ticketPrice`. (source: supplied source, lines 25-31)
INFERENCE: The excess payment remains in the contract balance and is not represented by any per-buyer accounting field. (source: supplied source, lines 5-13 and 25-31)
OBSERVATION: `withdrawProceeds` transfers `address(this).balance` without subtracting queued refund liabilities. (source: supplied source, lines 50-54)
INFERENCE: The arithmetic relationship between contract balance and queued refund obligations is not enforced in `withdrawProceeds`. (source: supplied source, lines 34-47 and 50-54)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

UNKNOWN: Whether any overflow scenario is reachable with realistic inputs and gas limits could not be established from the supplied source alone. (source: supplied source, lines 25-42; no execution or gas analysis performed)
UNKNOWN: Whether `ticketPrice` can be set to zero and whether that creates a meaningful economic issue could not be established as an arithmetic-only finding. (source: supplied source, lines 20-22; access-control review is outside this angle)
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploitability or safety claim is made. (source: supplied source and limited proof catalogue)