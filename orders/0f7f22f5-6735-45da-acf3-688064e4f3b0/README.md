# Seal Registry Indexer

Read-only Node.js 22+ indexer for a configurable SealRegistry contract on Ethereum Sepolia. It follows `Attested(address indexed attester, bytes32 indexed docHash, string uri, uint64 expiresAt)` and `Revoked(address indexed attester, bytes32 indexed docHash, uint64 revokedAt)` events, computes active vs revoked attestation state per `(attester, docHash)` pair, and prints a deterministic JSON snapshot to stdout.

## Requirements

- Node.js >= 22
- Dependency: `viem@2.57.16` (pinned)

## Environment variables

All required. The RPC endpoint is read from the environment variable `RPC_URL` (see `process.env.RPC_URL` in `src/index.mjs`) and is never hardcoded in source.

- `RPC_URL`: JSON-RPC endpoint
- `CONTRACT_ADDRESS`: SealRegistry contract address
- `FROM_BLOCK`: inclusive start block (decimal integer)
- `TO_BLOCK`: inclusive end block (decimal integer)

## Run

```sh
RPC_URL=... CONTRACT_ADDRESS=0x... FROM_BLOCK=... TO_BLOCK=... npm start
```

The command writes a deterministic JSON snapshot to stdout with the next cursor (`nextBlock`) and the computed records.

## Tests

Offline, deterministic tests using Node's native test runner and mocked JSON-RPC payloads:

```sh
npm test
```

Covered cases: log decoding (Attested/Revoked), block-chunk pagination boundaries, restart/duplicate log deduplication by `txHash+logIndex`, partial RPC failure, snapshot roundtrip, and missing-env validation.

## What was not verified / limits

- Only the configured block range `[FROM_BLOCK, TO_BLOCK]` is scanned. The snapshot is not a claim about blocks outside that range.
- Only the two named event signatures are decoded. Other contract events are ignored.
- The indexer is read-only: it never sends transactions, never holds keys, and never writes to the chain.
- Reorg handling is limited to in-scan deduplication by `txHash+logIndex`; it does not re-scan finalized history or reconcile deep chain reorganizations.
- A partial scan (e.g. RPC failure mid-range) must not be treated as complete registry state; the process fails instead of emitting a partial snapshot.
- No live RPC/network was used in tests; correctness against a real Sepolia node and the deployed contract ABI/layout was not verified in this step.
