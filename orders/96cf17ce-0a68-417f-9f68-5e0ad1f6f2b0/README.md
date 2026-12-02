# RateLog

RateLog records which regulator last timed which movement, so the workshop knows when each clock was last rated. Nothing of value moves.

## Neglected rule

A movement is considered **neglected** once more than `5 × minHoursBetween` have passed since:

- the last rating, if the movement has been rated at least once; or
- registration, if the movement has never been rated.

The `neglected(movement)` view returns `true` when `block.timestamp > base + (5 × minHoursBetween × 3600)`, where `base` is `lastRated` (or `registeredAt` when never rated). Rating a movement resets the neglect clock.

## Functions

- `addMovement(bytes32 mark, uint16 minHoursBetween)` — keeper-only; registers a movement with hours between 1 and 336; returns the movement number starting from 1.
- `rate(uint256 movement)` — anyone may rate; reverts `UnknownMovement`, `Retired`, or `TooSoon(uint256 nextAt)` when fewer than `minHoursBetween` have elapsed since the previous rating (first rating always allowed).
- `retire(uint256 movement)` — keeper-only; retires a movement so it can no longer be rated.
- Views: `lastRated`, `rateCount`, `ratedBy`, `neglected`.

## Events

- `MovementAdded`, `Rated`, `MovementRetired`.

## Tests

Run `forge test`. Named tests cover adding and rating, duplicate marks, bad intervals, too-soon reporting the next allowed time, retirement, keeper-only retirement, neglect after five intervals, unknown movements, and the first rating always being allowed.