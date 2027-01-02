# Security

## Assumptions

- Only authorized issuer addresses may call `issueBadge` and `revokeBadge`.
- `hasBadge` is a read-only query and does not alter state.
- Events (`BadgeIssued`, `BadgeRevoked`) are the authoritative record of state transitions for offchain consumers.

## Considerations

- Issuer key compromise would allow unauthorized issuance or revocation; protect issuer private keys accordingly.
- Offchain systems must verify events against the contract rather than trusting cached state alone.
- Revocation is explicit; a badge is considered held only while `hasBadge` returns true.

## Open questions

- The specific access-control mechanism and any role-management functions are not described in this brief.
- The metadata hosting policy and its trust implications are not specified in this brief.
