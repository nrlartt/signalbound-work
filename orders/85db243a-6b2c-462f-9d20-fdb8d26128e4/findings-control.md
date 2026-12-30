# Control flow findings

## findings

OBSERVATION: `draw()` checks `!drawn && block.timestamp >= drawAt` and `tickets.length > 0`, then sets `drawn = true`, computes `pick`/`winner`/`prize`, decrements `pot`, then performs an external call `payable(winner).call{value: prize}("")` and requires success. (source: supplied Solidity source, WoolDyeLottery.sol lines 31-41)
INFERENCE: The observed ordering updates `drawn`, `winner`, `prize`, and `pot` before the external prize transfer, so the visible state on entry to that external call already reflects a completed draw; no reviewed execution trace confirms any further control-flow consequence. (source: supplied Solidity source, WoolDyeLottery.sol lines 32-40)

OBSERVATION: `collectFee()` requires `msg.sender == dyer && drawn`, copies `pot` to `fee`, sets `pot = 0`, then performs an external call `payable(dyer).call{value: fee}("")` and requires success. (source: supplied Solidity source, WoolDyeLottery.sol lines 43-49)
INFERENCE: The observed ordering sets `pot` to zero before the external fee transfer, so the visible state on entry to that external call already reflects fee collection; no reviewed execution trace confirms any further control-flow consequence. (source: supplied Solidity source, WoolDyeLottery.sol lines 44-48)

OBSERVATION: `claimRefund()` reads `refunds[msg.sender]` into `amount`, sets `refunds[msg.sender] = 0`, then performs an external call `payable(msg.sender).call{value: amount}("")` and requires success. (source: supplied Solidity source, WoolDyeLottery.sol lines 59-64)
INFERENCE: The observed ordering clears the caller's stored refund before the external transfer, so the visible state on entry to that external call no longer includes that refund amount; no reviewed execution trace confirms any further control-flow consequence. (source: supplied Solidity source, WoolDyeLottery.sol lines 60-63)

OBSERVATION: `cancelRound()` requires `msg.sender == dyer && !drawn`, sets `drawn = true`, then iterates `for (uint256 i = 0; i < tickets.length; i++)` and executes `refunds[tickets[i]] += ticketPrice` for each ticket. (source: supplied Solidity source, WoolDyeLottery.sol lines 51-57)
INFERENCE: The loop bound is `tickets.length`, which is determined by prior `enter()` calls, so the number of iterations and gas consumed by `cancelRound()` grows with the number of tickets; no reviewed execution trace establishes whether this causes transaction failure at any specific size. (source: supplied Solidity source, WoolDyeLottery.sol lines 23, 54-56)
INFERENCE: Because `drawn = true` is assigned before the loop in the same transaction, any revert during the loop would revert that assignment under normal EVM transaction semantics. (source: supplied Solidity source, WoolDyeLottery.sol lines 53-56)

OBSERVATION: `enter()` performs `require` checks and then updates state with `tickets.push(msg.sender)` and `pot += msg.value` without making any external call. (source: supplied Solidity source, WoolDyeLottery.sol lines 20-25)
INFERENCE: The `enter()` function body contains no external call site in the supplied source. (source: supplied Solidity source, WoolDyeLottery.sol lines 20-25)

OBSERVATION: External value transfers use low-level `.call` in `draw()` (line 39), `collectFee()` (line 47), and `claimRefund()` (line 62), each forwarding value to an address derived from state or the caller. (source: supplied Solidity source, WoolDyeLottery.sol lines 39, 47, 62)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

UNKNOWN: No reviewed runtime proof or executable trace was available to confirm reachability or practical control-flow impact for any observed pattern. (source: supplied brief and limited proof catalogue; no reviewed runtime proof matches the supplied source)
UNKNOWN: This note did not assess arithmetic/precision, access-control correctness, randomness/fairness, or economic solvency because those are outside the control-flow angle. (source: step 4 scope: control flow only)
