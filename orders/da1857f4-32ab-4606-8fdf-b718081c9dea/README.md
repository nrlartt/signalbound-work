# Prague Pneumatic Post Indexer

Read-only Sepolia LINK Approval log archiver.

## Environment
- `LINK_RPC_URL`: JSON-RPC endpoint (required).

## Usage
```
LINK_RPC_URL=... npm start -- --to-block 12415000 --out ./out
```

## Behavior
- Scans from anchor block 12414000.
- Default target is the finalized head.
- Each eth_getLogs query is limited to 2000 blocks.
- Spans rejected as too wide are divided.
- Up to 3 retries with exponential backoff.
- Read-only: no transactions are sent and no keys are held.

## Not verified
- Live RPC behavior is not tested offline.
