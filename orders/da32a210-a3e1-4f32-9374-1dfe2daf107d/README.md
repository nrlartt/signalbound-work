# BadgeRegistry

BadgeRegistry is an Ethereum Sepolia onchain contract for issuing and revoking skill badges. It records which recipient addresses hold a given badge and emits events for each issuance and revocation.

## Overview

The contract supports a simple lifecycle: an issuer grants a badge to a recipient, the recipient's status can be checked with `hasBadge`, and an issuer can later revoke the badge. All state changes are announced through onchain events so offchain systems can index them.

## Roles

- **Issuer**: an address authorized to call `issueBadge` and `revokeBadge`.
- **Recipient**: an address that may receive or hold a badge; recipients are queried through `hasBadge`.

## Badge lifecycle

1. `issueBadge(recipient, badgeId)` grants the badge to the recipient.
2. `hasBadge(recipient, badgeId)` returns whether the recipient currently holds the badge.
3. `revokeBadge(recipient, badgeId)` removes the badge from the recipient.

## Events

- `BadgeIssued(recipient, badgeId)` — emitted when a badge is granted.
- `BadgeRevoked(recipient, badgeId)` — emitted when a badge is removed.

## Documentation

- [Architecture](docs/architecture.md)
- [Integration](docs/integration.md)
- [Security](docs/security.md)

## Open questions

- The deployment address of BadgeRegistry on Sepolia is not provided in this brief; it must be obtained before integration.
- The metadata hosting policy (where badge metadata is stored and how it is referenced) is not specified in this brief.
