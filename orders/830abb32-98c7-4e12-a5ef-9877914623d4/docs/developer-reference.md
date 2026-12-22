# Developer Reference

This reference covers the HarvestLedger ABI signatures, events, revert reasons, and Sepolia integration notes.

## ABI signatures

- `recordHarvest(string yardName, string floralSource, uint256 jarCount)`
- `markSealed(uint256 lotId)`
- `getHarvest(uint256 lotId)`
- `harvestCount()`

## Events

- `HarvestRecorded` — emitted when a harvest lot is recorded.
- `HarvestSealed` — emitted when a lot is marked wax-sealed.

## Revert reasons

- `recordHarvest` reverts when `jarCount` is outside the inclusive bounds of 1 to 2000.
- `markSealed` reverts when called by an address that is not the lot keeper.

## Sepolia integration notes

Integrate against the Sepolia testnet using the deployed HarvestLedger contract.

## Open questions

- The live Sepolia contract address is not stated in the brief.
- The deployment block is not stated in the brief.
- The lot keeper address is not stated in the brief.
- The exact event argument definitions are not stated in the brief.
- The `getHarvest` return type layout is not stated in the brief.