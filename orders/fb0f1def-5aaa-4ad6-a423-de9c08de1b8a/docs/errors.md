# FeedTally errors

One section per error, with its trigger and what a client should do.

## NotOwner

- Trigger: a non-owner calls `setCap` or `transferOwnership`
- What a client should do: confirm the caller address is the current owner before retrying, or ask the owner to make the call

## ZeroGrams

- Trigger: `feed` is called with `grams` equal to 0
- What a client should do: supply a positive gram amount and retry

## NoCap

- Trigger: `feed` is called for a bird whose cap is 0
- What a client should do: have the owner call `setCap` to set a daily cap before feeding

## CapExceeded(uint32 remaining)

- Trigger: `feed` would push the day's total past the bird's cap
- What a client should do: feed no more than `remaining` grams today, or wait until the next UTC day when the daily total resets

## NotPending

- Trigger: `acceptOwnership` is called by an address that is not `pendingOwner`
- What a client should do: confirm the caller is the pending owner named by the most recent `transferOwnership` call