# Frontend integration

## Overview

This page describes frontend integration steps for CivicGrantVault over JSON-RPC against Ethereum Sepolia.

## Prerequisites

- Access to an Ethereum Sepolia JSON-RPC endpoint
- The deployed contract address (see open questions below)
- The contract ABI

## Integration steps

1. Connect to the Ethereum Sepolia JSON-RPC endpoint.
2. Instantiate the contract using the deployed address and ABI.
3. Listen for Deposited, GrantCreated, MilestoneReleased, and GrantCancelled events.
4. Submit transactions for deposit, milestone release, and grant cancellation as required by the application flow.
5. Confirm transaction receipts before updating local UI state.

## Open questions

- The deployed contract address on Ethereum Sepolia is not specified in the brief.
- The contract ABI is not provided in the brief.
- Specific JSON-RPC method names and parameters beyond the general integration steps are not specified in the brief.