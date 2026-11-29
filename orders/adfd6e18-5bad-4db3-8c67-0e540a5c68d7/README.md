# SwarmSighting

## What it is

SwarmSighting is a Solidity smart contract that lets anyone report a wildlife sighting on-chain. A report records the caller's address, the block time, micro-degree latitude and longitude coordinates, and a size class from 1 to 3. The contract exposes exactly four public entry points: `report`, `total`, `sighting`, and the `SwarmReported` event. There is no owner, no ETH handling, and no constructor arguments.

## Who it is for

This documentation is for two audiences. Users who want to submit a sighting report can follow the walk-through in `docs/howto-report.md`. Developers who want to integrate with or audit the contract can read the function reference in `docs/reference.md` and the error and event reference in `docs/errors-and-events.md`.

## Interface

The contract exposes exactly this interface and nothing more:

- `report(int32 latE6, int32 lonE6, uint8 sizeClass)` — records the caller, block time, micro-degree coordinates and a size class 1..3.
- `total()` — returns the number of reports.
- `sighting(uint256 n)` — returns the stored report, reverting `NoSuchReport` when `n` does not exist.
- `event SwarmReported(uint256 indexed n, address indexed reporter, uint8 sizeClass)` — emitted on every successful report.

## What this step did not do

The brief did not specify a licence, compiler settings, or a deployed address. These are open questions and are not answered in this documentation set.