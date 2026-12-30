# WoolDyeLottery audit

## Findings (worst first)

### 1. Unrestricted ticket price changes
OBSERVATION: `changePrice(uint256 p)` is `external` and assigns `ticketPrice = p` with no `msg.sender` check or role restriction. (source: WoolDyeLottery.sol lines 27-29)
INFERENCE: Any caller can change the price used for future entries and later refund calculations, so the contract's pricing and refund accounting are not protected by on-chain access control. (source: WoolDyeLottery.sol lines 20-29, 51-56)
UNKNOWN: Whether unrestricted price changes are intended by the project's operational model could not be established. (source: supplied Solidity source only; no specification or deployment context provided)

### 2. Unbounded cancellation loop
OBSERVATION: `cancelRound()` sets `drawn = true`, then loops `for (uint256 i = 0; i < tickets.length; i++)` and credits `refunds[tickets[i]] += ticketPrice`. (source: WoolDyeLottery.sol lines 51-57)
INFERENCE: Cancellation cost grows with the number of tickets, so a large round may make `cancelRound()` fail due to gas limits; a revert during the loop would also revert `drawn = true` in the same transaction. (source: WoolDyeLottery.sol lines 53-56)
UNKNOWN: No reviewed runtime proof establishes the ticket count at which cancellation fails. (source: supplied source only; no executable trace provided)

### 3. Weak on-chain randomness
OBSERVATION: `draw()` computes `pick` as `uint256(keccak256(abi.encodePacked(block.timestamp, block.prevrandao, tickets.length))) % tickets.length`. (source: WoolDyeLottery.sol line 35)
INFERENCE: Winner selection depends on observable block values and ticket count, so the contract logic alone does not provide a strong unbiased randomness source. (source: WoolDyeLottery.sol line 35)
UNKNOWN: Whether a block producer or other participant can practically bias the outcome for profit was not established. (source: WoolDyeLottery.sol line 35; no validator behavior model or runtime proof provided)

### 4. Refund amount can differ from amount paid
OBSERVATION: `enter()` requires `msg.value == ticketPrice` and records the ticket, while `cancelRound()` credits `refunds[tickets[i]] += ticketPrice` using the current price. (source: WoolDyeLottery.sol lines 20-25, 51-56)
INFERENCE: If `ticketPrice` changes between entry and cancellation, refund credits can differ from the amounts originally contributed to `pot`. (source: WoolDyeLottery.sol lines 20-25, 27-29, 51-56)
UNKNOWN: Whether any price-change-and-cancel sequence causes insufficient contract balance or another concrete outcome was not established. (source: supplied source only; no reviewed runtime proof provided)

### 5. Permissionless draw trigger
OBSERVATION: `draw()` is `external` with guards `!drawn && block.timestamp >= drawAt` and `tickets.length > 0`, but no `msg.sender` check. (source: WoolDyeLottery.sol lines 31-33)
INFERENCE: Any caller can trigger the draw once its time and state conditions are met. (source: WoolDyeLottery.sol lines 31-42)
UNKNOWN: Whether permissionless draw execution is intended by the project's operational model could not be established. (source: supplied Solidity source only; no specification or deployment context provided)

### 6. Prize rounding leaves residual pot
OBSERVATION: `draw()` sets `prize = pot * 90 / 100`, then `pot -= prize`; `collectFee()` later transfers the remaining `pot` to `dyer`. (source: WoolDyeLottery.sol lines 37-38, 43-49)
INFERENCE: Integer division truncates the prize, leaving the remainder in `pot` until fee collection. (source: WoolDyeLottery.sol lines 37-38, 45-47)
UNKNOWN: No reviewed runtime proof confirms final balances for any draw or fee-collection scenario. (source: supplied source only; no executable trace provided)

## What could not be checked
OBSERVATION: No reviewed runtime proof matches the supplied source. (source: task brief evidence policy)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
