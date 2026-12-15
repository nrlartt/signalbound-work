# Quickstart

Paint your first tile on the TileCommons shared canvas.

## Prerequisites

- A Sepolia testnet wallet with Sepolia ETH.
- Access to the TileCommons contract on Sepolia.

## Steps

1. Connect your wallet to Sepolia in your provider or dApp.
2. Confirm you hold enough Sepolia ETH to pay for the paint transaction.
3. Call paint with the x coordinate, y coordinate and colour index for your tile.
4. Wait for the transaction to confirm on Sepolia.
5. Read the tile back using tile or row to confirm your colour was recorded.
6. Try painting again within 60 seconds and expect the TooSoon custom error.

## Cooldown error

Each address may paint one stroke per 60 seconds. If you call paint again before the cooldown has elapsed, the contract reverts with the TooSoon custom error. Wait until 60 seconds have passed since your last paint, then try again.

## Open questions

- What is the deployed contract address on Sepolia?
- What is the deployment block on Sepolia?