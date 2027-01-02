# Architecture

## Overview

SealRegistry is a single contract deployed on Ethereum Sepolia. It stores document attestations and supports revocation. Attesters write state; verifiers read state.

## Roles

- **Attester**: authorized to call attest and revoke.
- **Verifier**: authorized to call verify.

## Lifecycle

The lifecycle is attest, then verify, then optionally revoke. After revocation, verification reflects the revoked state.

## Events

- `Attested`: emitted on successful attestation.
- `Revoked`: emitted on successful revocation.

## Open questions

- Exact storage layout and access-control modifiers are not specified in the brief.
