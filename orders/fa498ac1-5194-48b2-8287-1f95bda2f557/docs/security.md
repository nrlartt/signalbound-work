# Security

## Assumptions

- Attester keys are held securely by authorized parties.
- Verifiers trust the contract's on-chain state.
- Sepolia is a test network; attestations are not production-grade guarantees.

## Revocation

Revocation is performed by the attester and emits `Revoked`. Verifiers should treat revoked attestations as invalid.

## Open questions

- Retention policies for attestations and events are not specified in this brief.
- Threat model details beyond role separation are not provided.
