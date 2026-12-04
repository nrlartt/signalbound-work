# FeedTally

FeedTally records grams fed per bird per UTC day. A day is the block timestamp divided by 86400. The deployer is the owner.

## Functions

- `setCap(uint16 bird, uint32 gramsPerDay)` — owner-only. Sets the daily cap for a bird. Reverts `NotOwner` if called by anyone else.
- `feed(uint16 bird, uint32 grams)` — open to anyone. Records grams fed for a bird on the current UTC day. Reverts `ZeroGrams` for zero grams, `NoCap` when the bird's cap is 0, and `CapExceeded(uint32 remaining)` when the day's total would pass the cap.
- `fedOn(uint16 bird, uint32 day)` — view. Returns grams recorded for a bird on a given day.
- `fedToday(uint16 bird)` — view. Returns grams recorded for a bird today.
- `remainingToday(uint16 bird)` — view. Returns grams remaining under the cap today.
- `transferOwnership(address next)` — owner-only. Sets `pendingOwner`. The old owner stays in control until the hand-over completes.
- `acceptOwnership()` — callable by `pendingOwner` only. Completes the ownership change. Reverts `NotPending` otherwise.

## Events

- `CapSet(uint16 indexed bird, uint32 gramsPerDay)`
- `Fed(uint16 indexed bird, uint32 indexed day, uint32 grams, address by)`
- `OwnershipTransferStarted(address indexed from, address indexed to)`
- `OwnershipTransferred(address indexed from, address indexed to)`

## Ownership

The constructor takes no arguments. Nothing is payable. Ownership changes in two steps: the owner calls `transferOwnership` to name a pending owner, then that address calls `acceptOwnership` to take control.

## Files

- `docs/reference.md` — every function with arguments, results and reverts.
- `docs/errors.md` — one section per error with its trigger and what a client should do.
- `docs/events.md` — how a client subscribes, including filtering `Fed` by bird.
- `docs/keeper-guide.md` — for the person feeding birds, covering the UTC day boundary, remaining grams, `CapExceeded`, and the two-step owner hand-over.

## Open questions

- Licence: not specified.
- Compiler settings: not specified.
- Contract address: not specified.
- ABI source: not specified.
- RPC URL value: not specified.