# BenchLedger

Tracks who is working at which of six numbered bench stations (1..6). No ETH or tokens are involved.

## Minute rounding

When a user calls `leaveStation`, the elapsed time since they claimed the station is computed in seconds and divided by 60, rounding down. Whole minutes are added to `minutesOf[user]`; any remaining seconds are discarded. For example, 90 minutes and 30 seconds credits exactly 90 minutes.

## Warden power

The constructor sets an immutable warden. Only the warden may call `evict(uint8 s)`, which frees station `s` without crediting any minutes to the occupant. Any other caller reverts with `NotWarden`.

## Errors

- `NoStation` — station number outside 1..6.
- `StationBusy` — station already occupied.
- `AlreadySeated` — caller already occupies a station.
- `NotSeated` — caller has no station to leave.
- `NotWarden` — caller is not the warden.

## Events

- `Seated(address user, uint8 station)`
- `Left(address user, uint8 station, uint256 minutes)`
- `Evicted(uint8 station, address user)`
