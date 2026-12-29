# Permissions Findings

## findings

OBSERVATION: `curator` is the only role state variable and is assigned to `msg.sender` in the constructor. (source: supplied source, lines 5 and 15-17)
OBSERVATION: `setTicketPrice(uint256 p)` is `external` and contains no authorization check before assigning `ticketPrice = p`. (source: supplied source, lines 20-22)
INFERENCE: Any caller can change `ticketPrice`, so the curator role does not exclusively control pricing. (source: supplied source, lines 5, 20-22)
OBSERVATION: `withdrawProceeds(address payable to)` checks `msg.sender == curator` before transferring the contract balance. (source: supplied source, lines 50-53)
OBSERVATION: `buyTickets`, `requestRefund`, and `processRefunds` are `external` and have no role or caller restriction. (source: supplied source, lines 25-31, 44-47, 34-42)
INFERENCE: `processRefunds` can be invoked by any address, not only `curator`, although its effects depend on queue state and recipient behavior. (source: supplied source, lines 34-42)
UNKNOWN: Whether unrestricted `processRefunds` invocation is intended or a missing access-control defect could not be established from the supplied source alone. (source: supplied source, lines 34-42; no specification or tests provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

OBSERVATION: This note covers only access control, roles, and authorization paths visible in the supplied contract. (source: supplied source)
UNKNOWN: Runtime behavior, deployment configuration, and any off-chain authorization assumptions could not be checked from the supplied source. (source: supplied source only; no deployment or test artifacts provided)
