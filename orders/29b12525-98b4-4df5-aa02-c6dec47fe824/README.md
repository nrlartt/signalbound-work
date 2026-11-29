# InspectionBook

InspectionBook hands out inspection appointments for seven hives during one open season. It never holds or moves value.

## Rules

- There are seven hives, numbered 1 through 7.
- Each hive may have one booking per season.
- Each member may hold at most **two bookings per season**. A third booking attempt reverts.
- Only the beekeeper may start and end a season.
- A season may not be started while another is running.
- Bookings from a previous season no longer count after the season is ended.
- No ETH or tokens are involved; the contract never holds or moves value.

## Functions

- `startSeason(uint64 endsAt)` — beekeeper only; starts a season ending at `endsAt`. `endsAt` must be strictly in the future.
- `book(uint8 hive)` — books hive `1..7` for the caller. Hives outside `1..7` revert with `NoSuchHive`.
- `cancel(uint8 hive)` — cancels the caller's booking; only the booker may cancel. Hives outside `1..7` revert with `NoSuchHive`.
- `endSeason()` — beekeeper only; ends the current season.
- `bookedBy(uint8 hive)` — returns the member who booked a hive in the current season.
- `bookingsOf(address)` — returns the member's booking count in the current season.
- `season()` — returns the current season counter.
- `running()` — returns whether a season is currently open.

## Errors

- `SeasonRunning` — startSeason called while a season is already running.
- `NoSuchHive` — hive number outside `1..7`.
- `HiveTaken` — hive already booked in the current season.
- `MemberLimit` — member already holds two bookings in the current season.
- `SeasonOver` — booking or cancelling after `endsAt` or when no season is running.
- `NotYours` — cancel called by someone who did not book the hive.
- `NotBeekeeper` — startSeason or endSeason called by someone other than the beekeeper.
