# Contract Reference

MooringRegistry manages 64 berths at the Saltreach marina.

## assign
Parameters: holder address, berth number, boat name. Return value: none. Errors: NotHarbourmaster, NoSuchBerth, BadName, Occupied, AlreadyMoored. Example call: assign(holder, 3, "Sea Mist").

## release
Parameters: berth number. Return value: none. Errors: NoSuchBerth, NotAllowed. Example call: release(3).

## berthOf
Parameters: holder address. Return value: berth number held by the holder. Errors: none. Example call: berthOf(holder).

## berthHeldBy
Parameters: berth number. Return value: holder address. Errors: NoSuchBerth. Example call: berthHeldBy(3).

## freeBerths
Parameters: none. Return value: count of free berths. Errors: none. Example call: freeBerths().

## Assigned
Parameters: holder, berth, boat name. Return value: none. Example: emitted when assign succeeds.

## Released
Parameters: holder, berth. Return value: none. Example: emitted when release succeeds.

Open question: what is the deployed contract address?
Open question: what is the exact valid range of berth numbers?