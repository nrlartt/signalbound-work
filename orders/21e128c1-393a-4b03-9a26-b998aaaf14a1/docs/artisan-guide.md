# Artisan Guide

## Logging a newly blown piece

Follow these steps to record a vessel in the VesselArchive catalogue.

1. Open your wallet and connect to the Sepolia network.
2. Call the contract function `logVessel` with three arguments:
   - `title` — the name you give the piece.
   - `glassType` — the type of glass the piece is made from.
   - `weightGrams` — the weight of the piece in grams.
3. Submit the transaction and wait for confirmation.
4. Check that a `VesselLogged` event was emitted for your piece.

## Weight limits

A vessel's weight must be between 50 grams and 9000 grams inclusive.

- Pieces lighter than 50 grams cannot be logged.
- Pieces heavier than 9000 grams cannot be logged.

If you submit a weight outside this range, the transaction reverts and the vessel is not added to the catalogue.

## Marking a vessel as annealed

After your piece has cooled down in the kiln, mark it as annealed.

1. Note the vessel ID returned when the piece was logged.
2. Call the contract function `markAnnealed(id)` with that vessel ID.
3. Submit the transaction and wait for confirmation.
4. Check that a `VesselAnnealed` event was emitted.

Only the vessel maker can mark a vessel as annealed. If another account tries, the transaction reverts.

## Checking catalogue entries

To look up a vessel you have logged:

1. Call `getVessel(id)` with the vessel ID.
2. Read the returned details, which include the title, glass type, weight in grams, and whether the vessel is annealed.

To see how many pieces are in the catalogue:

1. Call `vesselCount()`.
2. Read the returned count.

## Open questions

- The brief does not state the live contract address on Sepolia.
- The brief does not state the deployment block on Sepolia.