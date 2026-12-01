# Errors

This page lists the revert errors PassageBook can raise and the conditions that trigger each one.

## NoBoat

Reverted by `book` when `boat` is zero.

## BadDuration

Reverted by `book` when `durationMin` is outside 15–90 inclusive.

## StartNotFuture

Reverted by `book` when `startUnix` is not strictly later than now.

## NotBooker

Reverted by `cancel` when the caller is not the original booker.

## AlreadyStarted

Reverted by `cancel` only before the start; specifically when the start time has already passed.

## AlreadyCancelled

Reverted by `cancel` when the booking is already cancelled.

## UnknownBooking

Reverted by `cancel` or `record` when no booking exists for id `n`.

## Open questions

- The brief does not give Solidity error signatures or selector values for these errors.
- The brief does not state whether these are custom errors or `require` strings.