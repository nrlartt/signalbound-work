# For the Harbourmaster

This page is a checklist for assigning berths, handling holders who already have one, moving boats between berths, and resolving contract errors.

## Checklist for assigning a berth

1. Confirm the boat name is valid and not empty.
2. Check that the holder does not already hold a berth using berthOf.
3. Check that the chosen berth is free using berthHeldBy.
4. Call the assign function with the holder, berth number, and boat name.
5. Confirm the Assigned event is emitted.

## Handling a holder who already has a berth

If berthOf returns a berth for the holder, the holder is already moored. The assign function will reject the request with AlreadyMoored. Ask the holder to release their current berth first, or release it yourself as harbourmaster, then assign the new berth.

## Moving a boat between berths

1. Call release on the current berth to free it.
2. Confirm the Released event is emitted.
3. Call assign on the new berth with the same holder and boat name.
4. Confirm the Assigned event is emitted.

## Error resolution table

| Error | How to resolve |
|-------|----------------|
| NotHarbourmaster | Only the harbourmaster can assign or release another holder's berth. Use the harbourmaster account.
| NoSuchBerth | Use a berth number that exists within the 64 berths.
| BadName | Supply a valid, non-empty boat name.
| Occupied | Choose a different free berth, or release the current holder first.
| AlreadyMoored | Release the holder's existing berth before assigning a new one.
| NotAllowed | Confirm the caller is the berth holder or the harbourmaster.

Open question: what is the harbourmaster's on-chain address?