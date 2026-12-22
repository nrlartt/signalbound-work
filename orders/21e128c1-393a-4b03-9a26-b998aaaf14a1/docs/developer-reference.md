# Developer Reference

## ABI function signatures

- `logVessel(string title, string glassType, uint256 weightGrams)` — logs a new vessel in the catalogue. Callable by artisans.
- `markAnnealed(uint256 id)` — marks a vessel as annealed. Callable by the vessel maker.
- `getVessel(uint256 id)` — read view returning a vessel's title, glass type, weight in grams, and annealed status.
- `vesselCount()` — read view returning the total number of vessels in the catalogue.

## Events

- `VesselLogged` — emitted when a vessel is successfully logged.
- `VesselAnnealed` — emitted when a vessel is successfully marked as annealed.

## Custom error and revert conditions

- Logging a vessel with a weight below 50 grams reverts.
- Logging a vessel with a weight above 9000 grams reverts.
- Calling `markAnnealed` from an account that is not the vessel maker reverts.

## Sepolia integration notes

The contract is intended for deployment on Sepolia.

## Open questions

- The live contract address on Sepolia is not stated in the brief.
- The deployment block on Sepolia is not stated in the brief.