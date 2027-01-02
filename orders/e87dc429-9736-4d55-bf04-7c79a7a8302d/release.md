# Release: BadgeRegistry

## Contract to deploy
- Contract: `BadgeRegistry`
- Network: Ethereum Sepolia
- Chain ID: 11155111

## Constructor arguments
- None. `BadgeRegistry` has no constructor parameters; the deployer becomes the immutable `issuer`.

## Deployment command
The service's configured deployer sends the deployment transaction for the compiled `BadgeRegistry` artifact. No private key, mnemonic, or credential is included in this release package.

## Post-deployment checks
1. Confirm the deployed contract's `issuer()` equals the deployer address `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
2. Confirm `hasBadge(address(0), bytes32(0))` returns `(false, 0)` or another known unused recipient/badge pair returns inactive.
3. Confirm the deployment transaction receipt and deployed address are recorded by the service.

## Contract purpose
`BadgeRegistry` is a minimalist onchain skill-badge issuance and revocation registry. Only the issuer may issue or revoke badges; badges are keyed by recipient and badge ID, and `hasBadge` returns active status plus issued timestamp.
