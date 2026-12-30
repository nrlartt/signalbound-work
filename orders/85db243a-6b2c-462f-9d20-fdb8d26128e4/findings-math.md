# Math findings

## findings

OBSERVATION: `enter()` requires `msg.value == ticketPrice` and then updates state with `tickets.push(msg.sender); pot += msg.value;`, so the entered ticket value is recorded as the current `ticketPrice` amount. (source: supplied source, lines 20-25)
INFERENCE: The accounting path from input payment to `pot` is a direct equality transfer of `ticketPrice` per entry, with no multiplication or division at entry time. (source: supplied source, lines 20-25)

OBSERVATION: `changePrice(uint256 p)` sets `ticketPrice = p` with no bounds or arithmetic constraint visible in this function. (source: supplied source, lines 27-29)
OBSERVATION: `cancelRound()` credits refunds with `refunds[tickets[i]] += ticketPrice;` inside a loop, using the current `ticketPrice` value at cancellation time rather than the `msg.value` paid at entry. (source: supplied source, lines 51-57)
INFERENCE: Refund accounting is coupled to the mutable current price variable, so the per-ticket refund amount recorded at cancellation can differ from the per-ticket amount added to `pot` at entry when `ticketPrice` changes between entry and cancellation. (source: supplied source, lines 22-24, 27-29, 55)
UNKNOWN: Whether any price-change-and-cancel sequence produces an insufficient-balance revert or any other concrete outcome is not established. (source: supplied source, lines 22-24, 27-29, 45-49, 51-63; no reviewed runtime proof record and no independent PoC)

OBSERVATION: `draw()` computes `prize = pot * 90 / 100;` and then `pot -= prize;`, using Solidity integer arithmetic. (source: supplied source, lines 37-38)
INFERENCE: Integer division truncates any remainder of `pot * 90` modulo 100, leaving that remainder in `pot` after subtraction; this is a precision/rounding-down property of the formula. (source: supplied source, lines 37-38)
OBSERVATION: `collectFee()` later transfers the remaining `pot` as `fee` to `dyer` after draw. (source: supplied source, lines 43-50)
INFERENCE: Any truncated remainder from the 90/100 prize calculation remains in contract accounting as residual `pot` until fee collection. (source: supplied source, lines 37-38, 45-47)

OBSERVATION: The only modulo operation is `uint256(keccak256(abi.encodePacked(block.timestamp, block.prevrandao, tickets.length))) % tickets.length;` and it is guarded by `require(tickets.length > 0, "empty");`. (source: supplied source, lines 31-36)
INFERENCE: A division/modulo-by-zero path is not visible for this operation under the shown guard. (source: supplied source, lines 33, 35)

OBSERVATION: The contract declares `pragma solidity 0.8.24;` and the visible arithmetic operations (`pot += msg.value`, `pot * 90`, `pot -= prize`, `refunds[tickets[i]] += ticketPrice`) are not inside `unchecked` blocks. (source: supplied source, lines 2, 24, 37-38, 55)
INFERENCE: Under Solidity 0.8.24 checked arithmetic, overflow/underflow in these operations would revert rather than wrap silently; absence of a manual overflow guard does not imply wrapping. (source: supplied source, lines 2, 24, 37-38, 55)

## limits

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: No reviewed runtime proof record matching this supplied source was provided, so no source-bound execution trace was available to confirm final balances for any price-change, draw, cancel, or refund scenario. (source: task brief evidence policy; supplied source only)
UNKNOWN: Whether `changePrice()` being publicly callable is an authorization defect was not assessed because permissions are outside the math angle. (source: supplied source, lines 27-29; out of scope for this specialist)
UNKNOWN: Randomness/fairness of winner selection and economic sufficiency of held funds beyond arithmetic observations were not assessed because they belong to other panel angles. (source: supplied source, lines 31-41; out of scope for this specialist)
UNKNOWN: Reentrancy/control-flow effects of external calls were not assessed because they belong to the control-flow angle. (source: supplied source, lines 39-41, 48-49, 59-63; out of scope for this specialist)
