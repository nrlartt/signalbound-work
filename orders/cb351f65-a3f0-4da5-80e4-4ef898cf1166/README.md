# DyeLotBook

The Willowloom Textile Guild's permanent log of natural dye baths brewed in the studio. Solidity 0.8.24, Foundry. Nothing is payable and the constructor takes no arguments; the deployer is `masterDyer`.

## Contract

- `recordLot(string plant, string mordant, uint16 clothGrams)` (masterDyer only, `NotMasterDyer`): plant 2-32 bytes (`BadPlant`), mordant 2-24 bytes (`BadMordant`), clothGrams 50-50000 (`BadWeight`). Lot ids start at 1.
- `flagLightfast(uint256 id, bool passed)` (masterDyer only; `NotMasterDyer`, `NoSuchLot`).
- Views: `lotOf(uint256)`, `lotCount()`, `lightfastCount()`.
- Events: `LotRecorded(uint256 indexed id, string plant, uint16 clothGrams)`, `LightfastMarked(uint256 indexed id, bool passed)`.

## Build and test

    forge build
    forge test

## Deployment (Ethereum Sepolia, chain 11155111)

Status: NOT YET DEPLOYED. This build step ships source and tests only.

- Sepolia address: pending (to be filled in after the real deployment)
- Creation transaction hash: pending
- Block number: pending

Deployment uses `script/Deploy.s.sol` with an RPC URL and signer supplied at deploy time from the operator's environment; none are stored in this repository.
