# HymnIndex Deployment

## Contract

`HymnIndex` — compiled from `src/HymnIndex.sol` with Solidity 0.8.24.

## Network

Ethereum Sepolia (chain ID 11155111).

## Constructor arguments

None. `constructorArguments: []`.

## Deployment account

The customer signs with their own wallet. The verified order payer `0x9628BF1D2995D2BEffC856412d671042Ea48704e` is used as the deployment account because the compiled constructor accepts no initial owner and the brief specifies no other public owner address.

## Deployment steps

1. Ensure the deployment wallet holds Sepolia ETH for gas.
2. Run `forge create src/HymnIndex.sol:HymnIndex --rpc-url <SEPOLIA_RPC_URL> --account <wallet-name-or-private-key-env> --constructor-args ''`.
3. Record the contract address and creation transaction hash returned by Forge.
4. Verify the contract on Etherscan Sepolia: `forge verify-contract <ADDRESS> src/HymnIndex.sol:HymnIndex --etherscan-api-key <ETHERSCAN_API_KEY> --chain 11155111`.

## Post-deployment checks

- `tuneCount()` returns `0`.
- `numberOf(bytes32(0))` returns `0`.
- `tuneOf(1)` reverts with `UnknownTune`.
- The creation transaction succeeded on Sepolia and the contract address matches the deployed bytecode.

## What the contract is for

HymnIndex lets choir members register the metre of a hymn tune so others can match texts to tunes. Callers use `addTune(bytes32 nameHash, uint8[] calldata metre)` to register a tune (2..8 lines, each 4..14 syllables, non-zero nameHash, no duplicates). `tuneOf(uint256 n)` returns `(adder, time, nameHash, metre)`, `numberOf(bytes32 nameHash)` returns the tune number or 0 if absent, and `tuneCount()` returns the number of registered tunes. The `TuneAdded` event is emitted on each registration. There is no owner and no payable function.