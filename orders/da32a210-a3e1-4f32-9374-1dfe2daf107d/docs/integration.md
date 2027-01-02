# Integration

## JSON-RPC steps

1. Connect to an Ethereum Sepolia JSON-RPC endpoint.
2. Load the BadgeRegistry contract ABI and the deployment address.
3. To issue a badge, send a transaction calling `issueBadge(recipient, badgeId)` from an issuer account.
4. To check status, call `hasBadge(recipient, badgeId)` (read-only).
5. To revoke a badge, send a transaction calling `revokeBadge(recipient, badgeId)` from an issuer account.
6. Listen for `BadgeIssued` and `BadgeRevoked` events to keep offchain state in sync.

## Event handling

Indexers should decode `BadgeIssued` and `BadgeRevoked` events and update their local badge records accordingly.

## Open questions

- The deployment address required to instantiate the contract is not provided in this brief.
- The metadata hosting policy (how badge metadata is retrieved and referenced) is not specified in this brief.
