# HullCatalogue Release

## Contract
`HullCatalogue` — Harborbell Boatworks' onchain register of wooden hulls built at the yard.

## Network
Ethereum Sepolia (chain ID 11155111)

## Deployment order
1. The contract that goes live is `HullCatalogue` from `src/HullCatalogue.sol`.
2. It is deployed on Ethereum Sepolia.
3. The constructor takes no arguments.
4. Run:
   ```bash
   forge script script/Deploy.s.sol --rpc-url $SEPOLIA_RPC_URL --broadcast
   ```
5. Once the contract is live, check:
   - `masterBuilder()` returns the deployer address.
   - `hullCount()` returns `0`.
   - `seaworthyCount()` returns `0`.
   - `hullOf(1)` reverts `NoSuchHull` before any hull is recorded.

## What the contract is for
`HullCatalogue` is Harborbell Boatworks' onchain register of wooden hulls. The deployer becomes `masterBuilder`. Only `masterBuilder` can record hulls with `recordHull(string name, string timber, uint16 lengthCm)` and update seaworthiness with `markSeaworthy(uint256 id, bool status)`. Views expose `hullOf(uint256)`, `hullCount()` and `seaworthyCount()`. Events `HullRecorded` and `SeaworthyUpdated` log changes onchain.