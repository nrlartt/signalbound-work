# LoomSchedule

A floor-loom booking ledger for the Willowloom Textile Guild.

## How expiry release works

When a weaver books a loom, the contract records `endsAt = block.timestamp + durationDays * 1 days`. While `block.timestamp < endsAt`, only the occupant or the steward may release the loom. Once `block.timestamp >= endsAt`, the booking has expired and anyone may call `release(loomId)` to clear the occupant and `endsAt`, returning the loom to the free pool.

## Tests

Run `forge test`. Exactly six tests cover registration, busy looms, duration limits, occupant release, after-expiry release by anyone, and steward-only registration. An additional test proves the `registeredCount()` view is exposed and tracks registrations.
