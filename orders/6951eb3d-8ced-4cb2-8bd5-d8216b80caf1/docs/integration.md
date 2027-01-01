# Integration

## Overview

This page describes JSON-RPC frontend integration steps for interacting with BountyEscrow on Ethereum Sepolia.

## Steps

1. Connect to an Ethereum Sepolia JSON-RPC endpoint.
2. Load the BountyEscrow contract ABI and address in the frontend.
3. For creating a bounty, send a transaction from the sponsor account funding the escrow with ETH.
4. Listen for the `BountyCreated` event to confirm creation.
5. For awarding, send a transaction from the arbiter account naming the winner.
6. Listen for the `BountyAwarded` event to confirm award.
7. For refunding, send a transaction from the arbiter account.
8. Listen for the `BountyRefunded` event to confirm refund.

## Open Questions

- The deployed contract address on Sepolia is not specified in this brief.
- The contract ABI and method signatures are not specified in this brief.
- The JSON-RPC endpoint URL is not specified in this brief.
