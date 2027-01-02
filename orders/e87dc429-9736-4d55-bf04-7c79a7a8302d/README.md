# BadgeRegistry

Minimalist onchain skill-badge issuance and revocation registry for Ethereum, built with Solidity 0.8.24 and Foundry.

## Overview

`BadgeRegistry.sol` provides a single-issuer registry for skill badges:

- The deployer becomes the immutable `issuer`.
- `issueBadge(address recipient, bytes32 badgeId, string calldata metadataUri)` issues a badge to a recipient. Only the issuer may call it. It rejects a zero recipient, a zero badge ID, or a duplicate active badge. It emits `BadgeIssued(address indexed recipient, bytes32 indexed badgeId, string metadataUri, uint64 issuedAt)`.
- `revokeBadge(address recipient, bytes32 badgeId)` revokes an active badge. Only the issuer may call it. It emits `BadgeRevoked(address indexed recipient, bytes32 indexed badgeId)`.
- `hasBadge(address recipient, bytes32 badgeId)` returns the badge's active status and issued timestamp.

Badges are keyed by `(recipient, badgeId)`. Revoking a badge clears its active status but preserves the last issued timestamp; a revoked badge can be reissued.

## Project Layout

- `src/BadgeRegistry.sol` - registry contract
- `test/BadgeRegistry.t.sol` - Foundry tests
- `foundry.toml` - Foundry configuration

## Build and Test

```bash
forge build
forge test
```

## Notes

- Target network: Ethereum Sepolia (no deployment performed in this build step).
- No external dependencies beyond the vendored `forge-std` used for tests.
- No RPC endpoints, private keys, or deployed addresses are included.
