# DyeLotBook Release

## Deployment order

1. Deploy exactly one compiled contract: `DyeLotBook`.
2. Network: Ethereum Sepolia (chain ID 11155111).
3. Constructor arguments: none (`constructorArguments: []`).
4. Command: `forge script script/Deploy.s.sol --rpc-url <SEPOLIA_RPC_URL> --private-key <OPERATOR_PRIVATE_KEY> --broadcast`
5. Post-deployment checks:
   - Confirm the creation transaction is mined on Ethereum Sepolia.
   - Confirm `masterDyer()` returns the deployer address.
   - Confirm `lotCount()` returns `0`.
   - Confirm `lightfastCount()` returns `0`.
6. Record the verified Sepolia address, creation transaction hash, and block number.

## What the contract is for

DyeLotBook is the Willowloom Textile Guild's permanent log of natural dye baths brewed in the studio. The deployer is `masterDyer`. `masterDyer` records dye lots with `recordLot(string plant, string mordant, uint16 clothGrams)` and flags lightfast results with `flagLightfast(uint256 id, bool passed)`. Views expose `lotOf`, `lotCount`, and `lightfastCount`. Nothing is payable and the constructor takes no arguments.