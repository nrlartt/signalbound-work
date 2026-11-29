# MeteorTally

## What this project is

MeteorTally is a Solidity smart contract that lets observers log meteor counts. The contract stores one row per log entry, recording who logged it, when it happened, how many meteors were seen, and the limiting magnitude of the sky at the time.

## The complete interface

The contract exposes exactly these public functions:

- `log(uint16 count, uint8 limitingMagX10)` — appends the caller's count for the current time. The count must be between 0 and 500 inclusive, otherwise the call reverts with `TooMany`. The limiting magnitude multiplied by ten must be between 10 and 75 inclusive, otherwise the call reverts with `BadSky`. An observer may log only once per hour; a second attempt within the same hour reverts with `Cooldown(uint256 readyAt)`.
- `grandTotal()` — returns the sum of all counts ever logged.
- `logs()` — returns the number of log entries stored.
- `logAt(uint256 k)` — returns the stored row at index `k`, containing the observer address, the timestamp, the count, and the limiting magnitude times ten. If `k` is out of range, the call reverts with `NoSuchLog`.

## Events

- `Logged(uint256 indexed k, address indexed observer, uint16 count)` — emitted whenever a log entry is successfully appended.

## What the contract deliberately does not have

- No owner.
- No constructor arguments.
- No payable functions.

## Documentation set

- `docs/interface.md` — full interface reference with rules for every function.
- `docs/failures.md` — every error condition, when it fires, and what the caller should do.
- `docs/observer-guide.md — a guide for club members explaining limiting magnitude, why it is stored times ten, and a worked example.

## Open questions

- The brief does not state a software licence for this project.
- The brief does not state which Solidity compiler version or compiler flags should be used.
- The brief does not state a deployed contract address.
- The brief does not state how to deploy the contract or how to interact with it beyond the function signatures given.

## Code samples

Any code samples in this documentation set use web3.py unless otherwise noted.