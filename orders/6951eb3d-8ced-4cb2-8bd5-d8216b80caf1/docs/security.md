# Security

## Overview

This page records the security assumptions for BountyEscrow as stated in the brief.

## Assumptions

- The contract operates on Ethereum Sepolia and holds ETH in escrow.
- Roles (sponsor, arbiter, winner) are distinct parties; the arbiter controls award and refund.
- Escrowed ETH is released only through the award or refund paths.

## Open Questions

- Access-control and authorization details are not specified in this brief.
- Reentrancy, overflow, and other mitigation specifics are not specified in this brief.
- Governance parameters such as fees, timeouts, or minimum amounts are not specified in this brief.
- The deployed contract address on Sepolia is not specified in this brief.
