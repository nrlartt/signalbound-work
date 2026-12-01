# TurnLog

A record of which member turned which wheel, so the cave knows when each wheel was last handled. Nothing of value moves.

## Overdue Rule

A wheel is considered overdue when more than 2 × the turn interval has passed since the last turn. For a wheel that has never been turned, the overdue clock starts at registration time instead. Wheels with an interval of 0 ("never turn") are never overdue.

## Functions

- `addWheel(bytes32 label, uint16 turnEveryHours)` — Registers a wheel (keeper only). Returns a wheel number starting from 1.
- `turn(uint256 wheel)` — Records a turn by the caller. Any address may call.
- `retire(uint256 wheel)` — Retires a wheel. Keeper only.
- `lastTurned(wheel)` — Timestamp of the last turn.
- `turnCount(wheel)` — Number of times the wheel has been turned.
- `turnedBy(wheel)` — Address of the latest turner.
- `overdue(wheel)` — Whether the wheel is overdue for turning.

## Errors

- `LabelTaken` — Duplicate label.
- `BadInterval` — Interval outside 0..336 hours.
- `UnknownWheel` — Wheel does not exist.
- `NeverTurn` — Turning a 0-interval wheel.
- `TooSoon` — Turning before the interval has elapsed.
- `NotKeeper` — Non-keeper attempting to retire.
- `Retired` — Turning a retired wheel.

## Events

- `WheelAdded`
- `Turned`
- `WheelRetired`