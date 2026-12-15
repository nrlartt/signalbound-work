# For Boat Owners

This page shows you how to check which berth you hold, read its details, and release it when you leave.

## Check which berth you hold

1. Open the contract view called berthOf.
2. Supply your holder address as the input.
3. Read the returned berth number. If it returns zero or no berth, you do not currently hold a berth.

## Read the berth details

1. Open the contract view called berthHeldBy.
2. Supply the berth number you want to inspect.
3. Read the returned holder address. If it is the zero address, the berth is free.

## Release your berth when you leave

1. Call the release function.
2. Supply the berth number you are giving up.
3. Confirm the transaction. The contract records a Released event and marks the berth as free.

Only you or the harbourmaster can release a berth you hold.

## What each error means for an owner

- NotHarbourmaster: you tried an action reserved for the harbourmaster, such as assigning a berth to someone else. Ask the harbourmaster to do it.
- NoSuchBerth: the berth number does not exist. There are 64 berths, numbered within the contract's range. Check the number and try again.
- BadName: the boat name is empty or otherwise invalid. Supply a valid boat name.
- Occupied: the berth you want is already held by another boat. Choose a different berth.
- AlreadyMoored: you already hold a berth. Release it before taking another one.
- NotAllowed: you are not the holder of this berth and not the harbourmaster, so you cannot release it.

Open question: what is the exact range of valid berth numbers?