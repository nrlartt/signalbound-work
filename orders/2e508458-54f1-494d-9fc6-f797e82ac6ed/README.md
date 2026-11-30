# PitchReference

A Foundry oracle project for the choir's tuning reference: the A4 frequency in millihertz (440000 = 440 Hz).

## Trust boundary

- Only the director may propose a new value (`propose`).
- Anyone may confirm a pending value once `readyAt` has passed (`confirm`).
- Any address that registered earlier (`register`) may object while a proposal is pending; three distinct objections cancel it.
- `current()` returns the live value and when it was set. Readers must treat values older than their own freshness window as stale and refuse them.
- All values are integers in millihertz; round and scale explicitly.

## Functions

- `constructor(address director, uint32 delaySeconds, uint32 initialMilliHz)` — sets the director, the objection/confirmation delay, and the initial live value.
- `propose(uint32 milliHz)` — director only; value must be in `415000..466000`; replaces any pending proposal and records `readyAt = now + delaySeconds`.
- `confirm()` — anyone; applies the pending value after `readyAt`; reverts `NothingPending` if none or `NotReady` before `readyAt`.
- `object()` — registered addresses only; once per address; three distinct objections cancel the proposal (`Cancelled`); reverts `NothingPending` when no proposal is pending.
- `current()` — returns `(value, setAt)`.
- `pending()` — returns `(value, readyAt)` or zeros.

## Errors

- `NotDirector()` — caller is not the director (propose only).
- `NotRegistered()` — caller is not registered to object (object only).
- `OutOfBand(uint32 min, uint32 max, uint32 given)` — proposed value outside `415000..466000`.
- `NotReady(uint256 readyAt)` — confirm called before `readyAt`.
- `NothingPending()` — confirm or object with no pending proposal.

## Events

- `Proposed(uint32 milliHz, uint256 readyAt)`
- `Confirmed(uint32 milliHz, uint256 setAt)`
- `Cancelled(uint256 objections)`
- `Registered(address who)`

## Build and test

```bash
forge build
forge test
```