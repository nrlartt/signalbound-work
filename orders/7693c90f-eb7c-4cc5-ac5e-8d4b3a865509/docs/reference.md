# FeedRota function reference

This page lists every function in FeedRota, its parameters, its returns and the conditions under which it reverts.

## addTank

headKeeper-only. Adds a tank and returns its id, starting from 1.

- Parameters: name as bytes16, intervalMinutes as uint32
- Returns: tank id as uint256
- Reverts: BadInterval when intervalMinutes is outside 30 to 2880 minutes
- Reverts: NotHead when the caller is not headKeeper

## setInterval

headKeeper-only. Changes the feeding interval for a tank.

- Parameters: tank as uint256, intervalMinutes as uint32
- Returns: none
- Reverts: BadInterval when intervalMinutes is outside 30 to 2880 minutes
- Reverts: NotHead when the caller is not headKeeper

## addFeeder

headKeeper-only. Grants feeding permission to an address.

- Parameters: feeder as address
- Returns: none
- Reverts: NotHead when the caller is not headKeeper

## removeFeeder

headKeeper-only. Revokes feeding permission from an address.

- Parameters: feeder as address
- Returns: none
- Reverts: NotHead when the caller is not headKeeper

## feed

For feeders on known tanks. Records a feeding.

- Parameters: tank as uint256
- Returns: none
- Reverts: NotFeeder when the caller is not a registered feeder
- Reverts: UnknownTank when the tank id does not exist
- Reverts: TooSoon with nextAt as uint256 when under half the interval has passed since the last feeding

## tankOf

Read function. Returns tank details.

- Parameters: tank as uint256
- Returns: name as bytes16, intervalMinutes as uint32, lastFed as uint256, lastFeeder as address, feedCount as uint32
- Reverts: none documented

## nextDue

Read function. Returns the next due time.

- Parameters: tank as uint256
- Returns: next due as uint256, being the last feeding plus the interval, or the time the tank was added if never fed
- Reverts: none documented

## overdue

Read function. Returns tank ids past due in ascending order.

- Parameters: none
- Returns: tank ids as uint256[]
- Reverts: none documented

## tankCount

Read function. Returns the number of tanks.

- Parameters: none
- Returns: count as uint256
- Reverts: none documented