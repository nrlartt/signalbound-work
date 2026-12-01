# Method reference

This page documents each PassageBook method with its arguments, results, and revert cases. Sample snippets use ethers v6.

## book(bytes32 boat, uint32 startUnix, uint16 durationMin)

Books a passage and yields a booking id starting at 1.

### Arguments

- `boat` — the boat identifier as `bytes32`.
- `startUnix` — the passage start as a Unix timestamp.
- `durationMin` — the passage duration in minutes.

### Results

- Returns the new booking id.

### Revert cases

- `NoBoat` when `boat` is zero.
- `BadDuration` when `durationMin` is outside 15–90 inclusive.
- `StartNotFuture` when `startUnix` is not strictly later than now.

### ethers v6 example

```js
const tx = await passageBook.book(boatId, startUnix, durationMin);
const receipt = await tx.wait();
```

## cancel(uint256 n)

Cancels a booking.

### Arguments

- `n` — the booking id.

### Results

- No return value is specified.

### Revert cases

- `NotBooker` when the caller is not the original booker.
- `AlreadyStarted` when the start time has already passed.
- `AlreadyCancelled` when the booking is already cancelled.
- `UnknownBooking` when no booking exists for id `n`.

### ethers v6 example

```js
const tx = await passageBook.cancel(bookingId);
await tx.wait();
```

## record(uint256 n)

Returns the stored fields for a booking.

### Arguments

- `n` — the booking id.

### Results

- `booker` — the address that made the booking.
- `boat` — the boat identifier as `bytes32`.
- `startUnix` — the passage start as a Unix timestamp.
- `durationMin` — the passage duration in minutes.
- `cancelled` — whether the booking has been cancelled.

### Revert cases

- `UnknownBooking` when no booking exists for id `n`.

### ethers v6 example

```js
const [booker, boat, startUnix, durationMin, cancelled] =
  await passageBook.record(bookingId);
```

## count()

Reports how many bookings exist.

### Arguments

- None.

### Results

- The number of bookings.

### Revert cases

- None specified.

### ethers v6 example

```js
const total = await passageBook.count();
```

## Open questions

- The brief does not state the visibility (`public`, `external`) of any method.
- The brief does not state whether `count()` counts only active bookings or all bookings ever created, including cancelled ones.