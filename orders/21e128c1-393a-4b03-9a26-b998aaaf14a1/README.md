# VesselArchive

## What this project is

VesselArchive is Briarstone Glassworks' onchain glass-vessel catalogue contract. It lets artisans record newly blown glass vessels and lets the vessel maker mark vessels as annealed after kiln cool-down.

## What the contract does

Artisans can log a vessel with `logVessel(title, glassType, weightGrams)`. The vessel maker can mark a vessel as annealed with `markAnnealed(id)`. Anyone can read a vessel's details with `getVessel(id)` and check how many vessels are in the catalogue with `vesselCount()`.

## What this documentation set contains

- `README.md` — this overview file.
- `docs/artisan-guide.md` — step-by-step walkthrough for studio members logging a newly blown piece, weight limits, marking a vessel annealed, and checking catalogue entries.
- `docs/developer-reference.md` — ABI function signatures, events, custom error and revert conditions, and Sepolia integration notes.

## Open questions

- The live contract address on Sepolia is not stated in the brief.
- The deployment block on Sepolia is not stated in the brief.

## How to read this documentation

Studio members should start with `docs/artisan-guide.md`. Developers integrating with the contract should read `docs/developer-reference.md`.