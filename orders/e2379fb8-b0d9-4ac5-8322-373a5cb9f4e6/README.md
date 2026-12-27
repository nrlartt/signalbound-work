# SluiceTideController

Foundry project for the Ston-Mali Peljesac Adriatic Salt-Pan Saltern Network.

## Overview

`SluiceTideController` coordinates three tidal intake gates (`NorthChannel`, `MainLagoon`, `SouthWeir`), enforces high-tide salinity minimums in tenths of Baume degrees, automatically locks all gates closed during storm-surge rain alerts to prevent brine dilution, and logs verifiable gate-cycle events.

## Project layout

- `src/SluiceTideController.sol` — controller contract.
- `test/SluiceTideController.t.sol` — Foundry tests.
- `script/DeploySluiceTideController.s.sol` — Sepolia deployment script.
- `foundry.toml` — Foundry configuration (Solidity 0.8.24).

## Build and test

```sh
forge build
forge test
```

## Deploy (Ethereum Sepolia, chainId 11155111)

```sh
forge script script/DeploySluiceTideController.s.sol:DeploySluiceTideController --rpc-url <SEPOLIA_RPC_URL> --broadcast
```

No RPC endpoint or private key is included in this repository.

## Live deployment record (Ethereum Sepolia)

- Network: Ethereum Sepolia (chainId 11155111)
- Deployed address: PENDING — not deployed in this build step (no invented address).
- Broadcast transaction hash: PENDING — not deployed in this build step (no invented transaction hash).

The live Sepolia deployed address and broadcast transaction hash must be recorded here after the deployment step executes the script and broadcasts the transaction.
