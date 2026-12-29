# Economics Findings

## findings

OBSERVATION: `setTicketPrice(uint256 p)` is `external` with no access-control check, so any caller can change `ticketPrice`. (source: supplied Solidity source, lines 20-22)
INFERENCE: A price change can alter both future purchase costs and later refund amounts calculated from `ticketPrice`, changing what users pay or receive. (source: supplied Solidity source, lines 20-22 and 38)
OBSERVATION: `buyTickets(uint256 n)` requires `msg.value >= n * ticketPrice` but does not refund or account for excess `msg.value`. (source: supplied Solidity source, lines 25-31)
INFERENCE: A buyer who overpays retains no automatic recovery of the excess from this contract, so the excess value can remain in contract balance. (source: supplied Solidity source, lines 25-31)
OBSERVATION: `processRefunds` computes `amt = tickets[who] * ticketPrice` using the current `ticketPrice`, not a recorded purchase price. (source: supplied Solidity source, lines 34-42)
INFERENCE: If `ticketPrice` changes after purchase, a queued refund may pay an amount different from the user's original payment. (source: supplied Solidity source, lines 20-22 and 34-42)
OBSERVATION: `withdrawProceeds(address payable to)` sends `address(this).balance` to `to` after only checking `msg.sender == curator`. (source: supplied Solidity source, lines 50-54)
INFERENCE: The curator can withdraw the entire contract balance, including value that may be needed for queued refunds, because no reserve or refund-liability accounting is visible. (source: supplied Solidity source, lines 44-54)
OBSERVATION: `curator` is set once in the constructor and `withdrawProceeds` relies solely on that single key. (source: supplied Solidity source, lines 15-17 and 50-51)
INFERENCE: Loss or compromise of the curator key can enable withdrawal of all contract value without an additional governance control visible in the source. (source: supplied Solidity source, lines 15-17 and 50-54)

## limits

UNKNOWN: Whether overpayment is intended to be retained as a donation or tip could not be established from the supplied source. (source: supplied Solidity source, lines 25-31; no external specification provided)
UNKNOWN: Whether the curator is trusted, multisig-backed, or subject to off-chain controls could not be established from the supplied source. (source: supplied Solidity source, lines 15-17 and 50-54; no deployment or governance documentation provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
