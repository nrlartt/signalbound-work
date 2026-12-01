# PassageBook

PassageBook is a booking interface for reserving a boat for a timed passage. It exposes exactly the methods described in the paid brief and no others.

## What this document set covers

- `docs/reference.md` — every method, its arguments, results, and revert cases.
- `docs/errors.md` — the revert errors and when each one fires.
- `docs/events.md` — the emitted events and how a client subscribes to them.
- `docs/skippers-guide.md` — practical guidance for a skipper choosing duration and start time, and how to turn a boat name into a `bytes32` identifier.

## Interface summary

- `book(bytes32 boat, uint32 startUnix, uint16 durationMin)` yields a booking id starting at 1.
- `cancel(uint256 n)` cancels a booking.
- `record(uint256 n)` returns booker, boat, startUnix, durationMin, cancelled.
- `count()` reports how many bookings exist.

## Open questions

- Licence: not specified.
- Compiler flags: not specified.
- Contract address: not specified.
- The underlying type of the booking-id counter is not stated beyond the `uint256` parameter used by `cancel` and `record`; the brief does not say whether it is `uint256`, `uint128`, or another width.