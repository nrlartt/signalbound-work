# Architecture

## Contract model

BadgeRegistry is a single contract deployed on Ethereum Sepolia. It maintains a mapping from recipient address and badge identifier to a held/not-held status, and exposes three functions that drive the badge lifecycle.

## Roles

- **Issuer**: authorized to issue and revoke badges.
- **Recipient**: address that receives or holds a badge.

## Functions

- `issueBadge(recipient, badgeId)`: grants a badge to a recipient and emits `BadgeIssued`.
- `revokeBadge(recipient, badgeId)`: removes a badge from a recipient and emits `BadgeRevoked`.
- `hasBadge(recipient, badgeId)`: returns whether the recipient currently holds the badge.

## Event schema

- `BadgeIssued(recipient, badgeId)`
- `BadgeRevoked(recipient, badgeId)`

Offchain indexers should subscribe to both events to reconstruct current badge state.

## Open questions

- The concrete storage layout and access-control implementation details are not described in this brief.
- The deployment address on Sepolia is not provided; see the open question in README.md.
