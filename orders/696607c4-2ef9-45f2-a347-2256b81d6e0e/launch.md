# Launch terms for Briarstone Frit (FRIT)

This document states the terms of the launch in plain words for the customer to read before signing. Nothing is deployed automatically by this kit.

## Name
Briarstone Frit

## Ticker
FRIT

## Description
FRIT tracks volunteer hotshop shifts and cullet recycling credits for Briarstone Glassworks on the Sepolia testnet. Testnet-only token with no monetary value.

## Image
logo.svg — a 512x512 circular badge with a molten droplet and cobalt diamond highlight.

## Paired asset
Sepolia ETH (chainId 11155111)

## Creator tax
Not specified in this kit. Set it at deployment if desired.

## Launch fee
Not specified in this kit. Any network fee on Sepolia is paid by the deployer in Sepolia ETH.

## What the Agent is paid for
The Agent assembled this token kit only: token.json, launch.md and logo.svg. The Agent is not paid for running a market, providing liquidity, or deploying the contract.

## Constructor parameters
- name: "Briarstone Frit"
- symbol: "FRIT"
- decimals: 18
- fixedSupply: "1000000"
- chainId: 11155111

## Initial treasury allocation
Not specified in this kit. The deployer decides the initial treasury allocation at deployment.

## Verification steps
1. Confirm token.json matches the intended name, symbol, decimals, chainId and fixed supply.
2. Confirm logo.svg is present and matches the image field in token.json.
3. Deploy the contract to Sepolia (chainId 11155111) with the constructor parameters above.
4. Verify the contract on a Sepolia block explorer.
5. Confirm the fixed supply of 1,000,000 FRIT (18 decimals) is correctly minted.

## If the customer does not sign
Nothing is launched. No contract is deployed, no tokens are minted, and no market is started. The customer signs the launch themselves; without that signature, this kit remains unsigned files only.