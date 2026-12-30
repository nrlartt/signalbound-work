# Economics findings

## findings

OBSERVATION: `enter()` requires `msg.value == ticketPrice`, pushes `msg.sender` into `tickets`, and increases `pot` by `msg.value` (source: WoolDyeLottery.sol lines 20-25).
INFERENCE: Each ticket purchase records one entrant address and contributes exactly the current ticket price to `pot` at entry time (source: WoolDyeLottery.sol lines 20-25).

OBSERVATION: `draw()` computes `pick` as `uint256(keccak256(abi.encodePacked(block.timestamp, block.prevrandao, tickets.length))) % tickets.length` and sets `winner` to `tickets[pick]` (source: WoolDyeLottery.sol lines 31-36).
INFERENCE: Winner selection uses on-chain/block values that are observable and can be influenced in some contexts, so the draw is not a strong unbiased randomness source from the contract logic alone (source: WoolDyeLottery.sol line 35).

OBSERVATION: `draw()` sets `prize = pot * 90 / 100`, subtracts `prize` from `pot`, then transfers `prize` to `winner` and reverts on send failure (source: WoolDyeLottery.sol lines 37-41).
INFERENCE: The winner payout is calculated from and deducted from `pot` before transfer, so the computed prize does not exceed the recorded `pot` at draw time under Solidity 0.8 checked arithmetic (source: WoolDyeLottery.sol lines 37-41).

OBSERVATION: `changePrice(uint256 p)` sets `ticketPrice = p` with no access control or recorded price history (source: WoolDyeLottery.sol lines 27-29).
INFERENCE: Ticket price can change between entries, but the contract does not store per-ticket paid amounts, which creates an accounting mismatch risk for later refund calculations (source: WoolDyeLottery.sol lines 20-25, 27-29, 51-56).

OBSERVATION: `cancelRound()` requires `msg.sender == dyer` and `!drawn`, sets `drawn = true`, and credits `refunds[tickets[i]] += ticketPrice` for every ticket while leaving `pot` unchanged (source: WoolDyeLottery.sol lines 51-56).
OBSERVATION: `collectFee()` requires `msg.sender == dyer` and `drawn`, then transfers the full remaining `pot` to `dyer` and sets `pot = 0` (source: WoolDyeLottery.sol lines 43-49).
INFERENCE: After cancellation, the contract contains both refund credits based on current `ticketPrice` and a dyer fee-collection path that uses the same `pot` balance, creating a funds-allocation conflict in contract state; this is a source-observed economic design issue, not a proven exploit (source: WoolDyeLottery.sol lines 43-49, 51-56, 59-64).

OBSERVATION: `claimRefund()` reads `refunds[msg.sender]`, sets it to zero, then sends `amount` and reverts on failure (source: WoolDyeLottery.sol lines 59-64).
INFERENCE: Because the transfer reverts on failure and Solidity 0.8 state changes roll back on revert, a failed refund send does not clear the stored refund amount (source: WoolDyeLottery.sol lines 59-64).

## limits

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Whether any specific price-change or cancel/collect sequence leads to insufficient contract balance for all refunds was not established by an executable trace (source: WoolDyeLottery.sol lines 20-29, 43-64; no reviewed runtime proof provided).
UNKNOWN: Whether a block producer or other participant can practically bias the draw outcome for profit in a real deployment context was not established (source: WoolDyeLottery.sol line 35; no validator behavior model or runtime proof provided).
UNKNOWN: Total ETH held by the contract at arbitrary points (including forced ETH via selfdestruct from another contract) was not assessed (source: supplied WoolDyeLottery.sol source only; no deployment/balance trace provided).
