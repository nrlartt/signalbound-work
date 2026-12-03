# BatchRing

A fixed-size ring buffer that remembers the last few dye batches. No ETH or tokens move.

## Slot index arithmetic

The ring has `size` slots indexed `0 .. size-1`. A `head` pointer marks the slot that will receive the next push.

- On `push(batchHash)`, the hash is written to `slots[head]`, then `head` advances: `head = (head + 1) % size`.
- `seq` is a running counter starting at 1 and increments on every push.
- `count` tracks entries stored, capped at `size`.
- `totalPushed` counts every push ever performed, even after wrap-around.
- `at(age)` reads `slots[(head + size - 1 - age) % size]`, so age 0 is the newest entry.
- `newest()` reads `slots[(head + size - 1) % size]`.
- `oldest()` reads `slots[head % size]`.

## What happens at exactly size + 1 pushes

Until the ring fills, each push occupies a fresh slot and `count` grows. Once full, the next push overwrites the oldest entry — the slot `head` is about to write into — and `count` stays at `size`.

At exactly `size + 1` pushes, the very first entry (slot 0) has been overwritten. The retained entries are pushes 2 through `size + 1`, and `oldest()` returns push 2. `totalPushed()` returns `size + 1` while `count()` returns `size`.

## Errors

- `BadSize(uint8 size)` — constructor size outside `2..32`.
- `ZeroHash()` — pushing `bytes32(0)`.
- `Empty()` — reading `newest()` or `oldest()` with nothing stored.
- `OutOfRange(uint256 age, uint256 count)` — `at(age)` with `age >= count`.

## Event

- `Pushed(uint256 indexed seq, bytes32 batchHash, address by)` — emitted on every push.

## Tests

Run with `forge test`. Test names: `test_push_and_read_newest`, `test_age_ordering`, `test_overwrite_after_full`, `test_oldest_moves_after_wrap`, `test_contains_forgets_overwritten`, `test_zero_hash`, `test_bad_size_low_and_high`, `test_out_of_range`, `test_empty_reverts`, `test_total_counts_past_wrap`, `test_seq_in_event`.