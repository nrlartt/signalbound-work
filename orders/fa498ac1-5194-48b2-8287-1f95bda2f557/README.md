# SealRegistry

SealRegistry is an Ethereum Sepolia on-chain document attestation and revocation contract. It lets an attester bind a document to an attestation, lets a verifier check that attestation, and lets an attester revoke a previously issued attestation.

## Roles

- **Attester**: the account that creates and revokes attestations.
- **Verifier**: the account that checks whether a document is currently attested.

## Lifecycle

1. **Attest**: an attester attests a document, emitting `Attested`.
2. **Verify**: a verifier checks the attestation status of a document.
3. **Revoke**: an attester revokes a prior attestation, emitting `Revoked`.

## Events

- `Attested`: emitted when a document is attested.
- `Revoked`: emitted when an attestation is revoked.

## Open questions

- Deployment addresses on Sepolia are not provided in this brief; see `docs/integration.md`.
- Retention policies are not specified; see `docs/security.md`.
