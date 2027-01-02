# Integration

## JSON-RPC Steps

1. Connect to an Ethereum Sepolia JSON-RPC endpoint.
2. Load the CheckInBeacon contract ABI.
3. Resolve the deployed contract address. The deployment address is not provided in this brief, so this remains an open question.
4. Prepare a transaction calling `checkIn` from the participant's account.
5. Submit the transaction through the JSON-RPC provider and wait for confirmation.
6. Read the `CheckedIn` event from the transaction receipt or logs.
7. Call `getStatus` for the participant address to retrieve current status.

## Client Responsibilities

- Manage wallet signing and nonce handling.
- Handle transaction failures and retries according to application policy.
- Interpret UTC day boundaries consistently with the contract.

## Open Questions

- What is the deployed Sepolia contract address?
- What is the frontend host, if any?
- What are the exact `checkIn` and `getStatus` signatures?
- What are the exact `CheckedIn` event parameters?