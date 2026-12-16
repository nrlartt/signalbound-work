# Security assumptions

## Explicit security assumptions

- The admin is trusted to create grants and release milestone funds appropriately.
- The funder is trusted to deposit funds into the escrow.
- The grant recipient is the intended recipient of milestone payouts.
- The Ethereum Sepolia network and JSON-RPC endpoint are assumed to be available and correctly configured.

## Open questions

- The deployed contract address on Ethereum Sepolia is not specified in the brief.
- Governance timelock details are not specified in the brief.
- Specific access-control enforcement beyond the stated roles is not described in the brief.
- Reentrancy protection, overflow handling, and other low-level contract security mechanisms are not described in the brief.