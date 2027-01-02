# CheckedIn Sepolia Indexer

Read-only Node.js indexer for Ethereum Sepolia `CheckedIn(address,uint32,uint32,bytes32,uint64)` events from a configurable CheckInBeacon contract.

## Configuration (environment variables)

The indexer reads its RPC endpoint and scan range from environment variables and never hardcodes them:

- `RPC_URL` (required): JSON-RPC endpoint URL.
- `CONTRACT_ADDRESS` (required): CheckInBeacon contract address.
- `FROM_BLOCK` (required): inclusive start block (decimal).
- `TO_BLOCK` (required): inclusive end block (decimal).
- `STATE_FILE` (optional): path to a JSON snapshot for restart/cursor persistence.

## Run

```sh
RPC_URL=... CONTRACT_ADDRESS=0x... FROM_BLOCK=... TO_BLOCK=... npm start
```

The command prints a deterministic JSON snapshot to stdout containing the next cursor, per-address records (`latestStreak`, `bestStreak`, `count`), and processed `txHash:logIndex` keys.

## Tests

```sh
npm test
```

Tests run offline with Node's native test runner (`node --test`) using fixed literal fixtures and mocked JSON-RPC clients. They cover log decoding, empty ranges, restart from persisted snapshot, duplicate log deduplication (`txHash+logIndex`), partial decode failure (cursor not advanced), missing-env validation, block-chunk pagination across 1000-block ranges, and the F1/F2 aggregation corrections (persisted string-field normalization and bestStreak not overwritten by current streak).

## What was not verified / limits

- Read-only only: the indexer never sends transactions, never holds keys, and never writes onchain.
- Chain/range scope: it checks the RPC chain ID is Sepolia (11155111) and scans only the configured `FROM_BLOCK..TO_BLOCK` range in 1000-block batches.
- Reorgs: it does not verify historical reorgs beyond its committed cursor; a reorged block range is not revalidated.
- Partial scans: a failed/partial scan must not be treated as complete chain history. On decode/RPC failure the cursor is not advanced past the failed batch; previously committed snapshot state remains recoverable.
- No live RPC/network verification was performed in tests; tests use mocked payloads only.
- Snapshot persistence is local file-based when `STATE_FILE` is set; file integrity beyond atomic rename is not verified.
