# PassageBook

PassageBook lets skippers file planned passages so the keeper can see who is due.

## Contracts

- `src/PassageBook.sol` — booking, cancellation, record lookup, and active-passage count.

## Functions

- `book(bytes32 boat, uint32 startUnix, uint16 durationMin)` — books a passage and returns its id (starting at 1).
- `cancel(uint256 n)` — cancels a passage booked by the caller while the start is still in the future.
- `record(uint256 n)` — returns booker, boat, startUnix, durationMin, and cancelled.
- `count()` — returns the number of active (non-cancelled) passages.

## Events

- `Booked(uint256 indexed n, bytes32 indexed boat, address booker)`
- `Cancelled(uint256 indexed n, address booker)`

## Errors

- `NoBoat` — boat id is zero.
- `StartNotFuture` — start time is not strictly later than `block.timestamp`.
- `BadDuration` — duration is outside 15 to 90 minutes.
- `NotBooker` — caller is not the original booker.
- `AlreadyStarted` — passage start is no longer in the future.
- `AlreadyCancelled` — passage was already cancelled.

## Tests

Run `forge test`. The suite covers every revert path, a successful cancel, a rejected second cancel, the stored record, duration boundaries, id assignment, and event emission.

## Deployment

This step ships the Foundry source and tests only. The live Sepolia deployment (contract address and creation transaction hash) is produced in a later step and is not included here.