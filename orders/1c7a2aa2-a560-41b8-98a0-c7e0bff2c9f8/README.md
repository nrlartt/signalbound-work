# Badge Indexer

Read-only Node.js 22+ indexer for `BadgeIssued` and `BadgeRevoked` events for a configurable BadgeRegistry contract on Ethereum Sepolia. It computes active vs revoked badges per recipient and prints a deterministic JSON snapshot to stdout.

## Requirements

- Node.js >= 22
- Dependency: `viem@2.57.16` (pinned)

## Environment variables (never hardcoded)

- `RPC_URL` (required): JSON-RPC endpoint URL. Read from environment at runtime (see `process.env.RPC_URL` in `src/indexer.mjs` / CLI); never written into source.
- `CONTRACT_ADDRESS` (required): BadgeRegistry contract address to scan.
- `FROM_BLOCK` (required): start block (decimal integer string/number).
- `TO_BLOCK` (required): end block (decimal integer string/number).
- `CURSOR_PATH` (optional): path to a JSON snapshot cursor file for restart.
- `CHUNK_SIZE` (optional): block chunk size for `getLogs` pagination (default 1000).

## Run

```sh
RPC_URL=... CONTRACT_ADDRESS=0x... FROM_BLOCK=... TO_BLOCK=... npm start
```

The CLI writes a deterministic JSON snapshot to stdout (`nextBlock`, `summary` with active/revoked counts, and sorted `records`).

## Tests

```sh
npm test
```

Tests use the Node native test runner (`node --test`) with deterministic offline fixtures (fixed literal bytes in `tests/fixtures.mjs`), injected mock RPC clients, and a temporary directory for any file a test writes. They cover:
- Log decoding (BadgeIssued/BadgeRevoked ABI decoding via viem)
- Block-chunk pagination (F1: range larger than one chunk asserts multiple `getLogs` calls and merged state)
- `txHash+logIndex` deduplication
- Restart from persisted cursor
- Partial failure (RPC error) handling
- Missing-env validation

## What was not verified / limitations (read-only)

- **Read only:** the indexer never sends a transaction, never holds a key, and never writes to the chain.
- **Block range:** only scans the configured `[FROM_BLOCK, TO_BLOCK]` range. Events outside this range, before `FROM_BLOCK`, after `TO_BLOCK`, or emitted by other contracts are not observed.
- **Partial scan is not complete state:** the snapshot reflects only logs observed in the scanned range. A reader must not conclude that a badge is globally active/revoked or that the registry has no other events outside the scanned range.
- **Reorgs:** reorgs beyond chunk boundaries are not reconciled. The indexer does not re-validate finalized canonicality; a reorged log could be missing or different on a canonical chain.
- **RPC correctness:** the indexer checks chain ID is Sepolia (11155111) but does not independently verify RPC honesty, log completeness, or node integrity.
- **Decode failures:** logs that fail ABI decoding are not advanced past; the scan errors so the cursor is not committed past an undecoded log.
- **No live network tests:** shipped tests are offline with mocked JSON-RPC payloads; no live Sepolia RPC was contacted during tests.
- **Not included in this step:** independent verification report (`findings.md`) and `review.md` are not produced in this build step.
