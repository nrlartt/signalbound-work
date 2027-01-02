# Integration

## JSON-RPC steps

1. Connect to an Ethereum Sepolia JSON-RPC endpoint.
2. Load the SealRegistry contract ABI.
3. Call `attest` as an attester to create an attestation.
4. Call `verify` as a verifier to check attestation status.
5. Call `revoke` as an attester to revoke an attestation.

## Events

Listen for `Attested` and `Revoked` events via `eth_getLogs` or a subscription.

## Open questions

- Deployment addresses on Sepolia are not provided in this brief and must not be invented.
- ABI and method signatures beyond the named lifecycle are not specified.
