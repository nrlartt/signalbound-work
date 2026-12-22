# Keeper Guide

This guide walks apiary members through logging a bottled harvest, marking a lot wax-sealed, and querying harvest records on HarvestLedger.

## Prerequisites

You need a wallet connected to the network where HarvestLedger is deployed and enough native token to pay for transaction gas.

## Step 1: Record a bottled harvest

Call `recordHarvest` with three arguments:

1. `yardName` — the name of the apiary yard where the honey was produced.
2. `floralSource` — the floral source of the honey.
3. `jarCount` — the number of jars bottled, which must be between 1 and 2000 inclusive.

The contract assigns the harvest a lot ID. Keep this lot ID for later queries and for sealing.

## Step 2: Mark a lot wax-sealed

After capping, the lot keeper calls `markSealed(lotId)` using the lot ID returned when the harvest was recorded. Only the lot keeper can perform this action.

## Step 3: Query a harvest record

Call `getHarvest(lotId)` with a lot ID to read the stored harvest record, including the yard name, floral source, jar count, and sealed status.

## Step 4: Check the total harvest count

Call `harvestCount()` to read the total number of harvest lots recorded on the contract.

## Jar-count bounds

Jar counts must be between 1 and 2000 inclusive. Values outside this range cause the transaction to revert.

## Open questions

- The live Sepolia contract address is not stated in the brief.
- The deployment block is not stated in the brief.
- The specific wallet or role required to act as lot keeper is not stated in the brief.