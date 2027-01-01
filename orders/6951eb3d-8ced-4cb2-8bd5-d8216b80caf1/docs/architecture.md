# Architecture

## Overview

BountyEscrow is an Ethereum Sepolia ETH task-bounty escrow contract. It mediates ETH held in escrow between a sponsor, an arbiter, and a winner across a create, award, and refund lifecycle.

## Roles

- **Sponsor**: creates the bounty and supplies the escrowed ETH.
- **Arbiter**: adjudicates the bounty and authorizes award or refund.
- **Winner**: receives the escrowed ETH upon award.

## Lifecycle

### Create

The sponsor creates a bounty and funds the escrow with ETH. A `BountyCreated` event is emitted.

### Award

The arbiter awards the bounty to a winner. Escrowed ETH is released to the winner. A `BountyAwarded` event is emitted.

### Refund

The arbiter refunds the bounty. Escrowed ETH is returned to the sponsor. A `BountyRefunded` event is emitted.

## Event Schema

- `BountyCreated`: emitted when a bounty is created.
- `BountyAwarded`: emitted when a bounty is awarded to a winner.
- `BountyRefunded`: emitted when a bounty is refunded to the sponsor.

## Open Questions

- The exact event parameter types and indexed fields are not specified in this brief.
- The deployed contract address on Sepolia is not specified in this brief.
- Governance parameters are not specified in this brief.
