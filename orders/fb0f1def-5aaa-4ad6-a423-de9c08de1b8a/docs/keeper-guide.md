# FeedTally keeper guide

This guide is for the person feeding birds. It covers the UTC day boundary, how to check remaining grams before feeding, what `CapExceeded`'s number means, and the two-step owner hand-over.

## The UTC day boundary

FeedTally records grams per bird per UTC day. A day is the block timestamp divided by 86400. When the block timestamp crosses a multiple of 86400 seconds, a new UTC day begins and the daily total resets to zero.

## Checking remaining grams before feeding

Call `remainingToday(uint16 bird)` to learn how many grams remain under the cap today. The result is the cap minus today's total. Only feed an amount less than or equal to that number.

## What CapExceeded means

`CapExceeded(uint32 remaining)` reverts when a feed would push the day's total past the bird's cap. The `remaining` value is the grams left before this feed. Feed no more than `remaining` grams today, or wait until the next UTC day when the daily total resets.

## Two-step owner hand-over

1. The owner calls `transferOwnership(address next)` to name a pending owner. The old owner stays in control until the hand-over completes.
2. The pending owner calls `acceptOwnership()` to complete the change. If anyone else calls it, it reverts `NotPending`.

## Open questions

- Contract address: not specified.
- ABI source: not specified.
- RPC URL value: not specified.