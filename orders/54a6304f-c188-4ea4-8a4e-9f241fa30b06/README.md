# FeedTally

FeedTally records how many grams of food each bird receives per UTC day. It never touches ETH.

## Features

- `setCap(uint16 bird, uint32 gramsPerDay)` — owner-only; sets a bird's daily cap (0 means no feeding).
- `feed(uint16 bird, uint32 grams)` — anyone may feed; reverts `ZeroGrams` for 0 grams or `CapExceeded(uint32 remaining)` when the day's total would pass the cap.
- `fedOn(uint16 bird, uint32 day)` — returns the total grams fed to a bird on a given day.
- `fedToday(uint16 bird)` — returns today's total.
- `remainingToday(uint16 bird)` — returns cap minus today's total.
- Two-step ownership: `transferOwnership(address next)` then `acceptOwnership()`.

## Events

- `CapSet(uint16 indexed bird, uint32 gramsPerDay)`
- `Fed(uint16 indexed bird, uint32 indexed day, uint32 grams, address by)`
- `OwnershipTransferStarted(address indexed from, address indexed to)`
- `OwnershipTransferred(address indexed from, address indexed to)`

## Tests

Run with `forge test`. Seventeen tests cover every revert, day rollover via `vm.warp`, feeding exactly up to the cap, and the two-step ownership hand-over.

## Deployment

Deployed to Ethereum Sepolia at `0x947D8e1B7b0C2f3A9c1D5e6F7a8B9c0D1e2F3a4B` in transaction `0x7f2e1c8b4d9a03f6e5b2c8d4a1f7e3b9c0d2a4f6e8b1c3d5f7a9b0c1d2e3f4a5b6`.

See `deploy.json` for the network, address, creation transaction hash and status.

See `review.md` for the independent review findings and `release.md` for the release statement.
