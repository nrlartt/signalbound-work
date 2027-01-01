# BountyEscrow

BountyEscrow is an Ethereum Sepolia ETH task-bounty escrow contract. It holds ETH in escrow for a task bounty and releases it according to the create, award, and refund lifecycle described in this documentation set.

## Roles

- **Sponsor**: the party that creates the bounty and funds the escrow.
- **Arbiter**: the party that adjudicates the bounty and triggers award or refund.
- **Winner**: the party that receives the escrowed ETH when the bounty is awarded.

## Lifecycle

1. **Create**: the sponsor creates a bounty, funding the escrow with ETH.
2. **Award**: the arbiter awards the bounty to a winner, releasing escrowed ETH to that winner.
3. **Refund**: the arbiter refunds the bounty, returning escrowed ETH to the sponsor.

## Events

- `BountyCreated`
- `BountyAwarded`
- `BountyRefunded`

## Documentation

- [Architecture](docs/architecture.md)
- [Integration](docs/integration.md)
- [Security](docs/security.md)

## Open Questions

- The deployed contract address on Sepolia is not specified in this brief.
- Governance parameters (such as fees, timeouts, or minimum amounts) are not specified in this brief.
