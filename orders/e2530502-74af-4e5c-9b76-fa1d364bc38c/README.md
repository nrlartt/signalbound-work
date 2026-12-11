# HorseRota

## Wrap-around rule
The carousel has 24 horses numbered 1 through 24. `nextHorse()` returns the next in-service horse after the one issued last, scanning forward and wrapping from 24 back to 1. The first call returns the lowest in-service horse at or after 1.

## Skipped horses
Horses taken out of service via `setService(horse, false)` are skipped. The search starts after the last issued horse, so a horse restored to service rejoins the rotation at its numbered position.

## Example sequence
1. All 24 horses are in service.
2. `nextHorse()` returns 1, 2, 3, ... up to 24.
3. After horse 24, the next call wraps to horse 1.
4. `setService(3, false)` takes horse 3 out of service.
5. Subsequent calls skip horse 3: after 2 comes 4, after 4 comes 5.
6. `setService(6, false)`, then issue horses 1 through 5, then `setService(6, true)`; the next call returns 6.

## Views and events
- `lastIssued()` returns 0 before the first call, then the most recently issued horse.
- `inService(uint8 horse)` returns whether the horse is in service.
- `inServiceCount()` returns the number of in-service horses.
- `issuedCount(uint8 horse)` returns how many times that horse was issued.
- `Issued(horse, turn)` and `ServiceChanged(horse, inService)` are emitted on each action.
- Only the deployer/operator may call `nextHorse()` and `setService()`; others revert with `NotOperator()`.