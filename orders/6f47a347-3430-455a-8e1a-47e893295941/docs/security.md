# Security

## Security Assumptions

- The contract is deployed on Ethereum Sepolia, a test network, and should not be treated as production mainnet infrastructure.
- Participants are responsible for securing their private keys and wallet credentials.
- Check-in eligibility is determined by the contract's UTC day-boundary logic.
- Event logs are used as the observable record of successful check-ins.

## Trust Boundaries

- The JSON-RPC provider is trusted to return accurate chain state and transaction receipts.
- The contract ABI is trusted to match the deployed bytecode.
- Frontend or client code, if present, is responsible for presenting contract state without misrepresenting it.

## Open Questions

- What is the deployed Sepolia contract address?
- What is the frontend host, if any?
- What access controls, if any, exist on `checkIn` or `getStatus`?
- What are the exact revert conditions and failure modes?
- What is the exact UTC day-boundary calculation?