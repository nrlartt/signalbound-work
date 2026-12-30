# Control flow findings

## findings

OBSERVATION: `takeBack` reads `refundable[msg.sender]` into `amount` (line 56), performs an external call `msg.sender.call{value: amount}("")` (line 57), requires success (line 58), and only then sets `refundable[msg.sender] = 0` (line 59). (source: FrescoPitchAuction.sol lines 55-60)
INFERENCE: The state-clearing effect occurs after the external call, so the function does not follow check-effects-interactions ordering for the `refundable[msg.sender]` balance. (source: FrescoPitchAuction.sol lines 55-60)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: `finish` sets `finished = true` (line 44), computes `royal` and `keeperCut` (lines 45-46), performs an external call to `payable(curator).call{value: best - royal - keeperCut}("")` (line 47), requires success (line 48), loops over `bidders` (lines 49-51), and then credits `refundable[leader] += royal` (line 52). (source: FrescoPitchAuction.sol lines 42-53)
INFERENCE: The external call to `curator` happens after `finished` is set but before the leader's royalty credit is recorded, making the leader-credit update a post-call state change. (source: FrescoPitchAuction.sol lines 44, 47, 52)
INFERENCE: The `finished = true` assignment before the external call is an ordering guard that limits re-entry into `finish` via the `require(!finished && ...)` check. (source: FrescoPitchAuction.sol lines 43-44, 47)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: `finish` contains a `for` loop `for (uint256 i = 0; i < bidders.length; i++) { refundable[bidders[i]] += 0; }` with no explicit bound on `bidders.length` and no other state change inside the loop body. (source: FrescoPitchAuction.sol lines 49-51)
INFERENCE: The loop's iteration count grows with the number of unique bidders, so completion of `finish` depends on the loop fitting within available gas. (source: FrescoPitchAuction.sol lines 26-29, 49-51)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: `offer` updates `refundable[leader]` (line 23), updates `leader` and `best` (lines 24-25), records a new bidder in `bidders` when first seen (lines 26-29), and only then conditionally extends `biddingEnds` (line 30). (source: FrescoPitchAuction.sol lines 20-31)
INFERENCE: The bid-state transition is recorded before the auction-end extension check, so the extension does not change the already-recorded leader/best/refundable updates for that offer. (source: FrescoPitchAuction.sol lines 23-30)

## limits

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Whether any control-flow issue is reachable or impactful under real deployment conditions was not established, because no reviewed runtime proof matches the supplied source. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Arithmetic correctness, access-control adequacy, and economic/solvency properties were not assessed. (source: control-flow angle only; FrescoPitchAuction.sol lines 1-61 reviewed for ordering, external calls, reentrancy-relevant sequencing, and loops)
