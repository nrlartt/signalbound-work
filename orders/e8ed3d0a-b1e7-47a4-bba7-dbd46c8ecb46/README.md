# Krafla V4 Pool Archiver

Read-only Node.js 22+ command-line archiver for Sepolia Uniswap v4 PoolManager `Initialize` logs emitted by `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.

## What it does

- Scans Ethereum Sepolia (chain ID 11155111) for `Initialize(bytes32 indexed id, address indexed currency0, address indexed currency1, uint24 fee, int24 tickSpacing, address hooks, uint160 sqrtPriceX96, int24 tick)` logs from the configured PoolManager.
- Starts at block `12408000` (or the saved cursor, if later).
- Default end block is the **finalized** head when `--end-block` is not provided.
- Fetches logs in chunks of at most 2000 blocks. If a provider rejects a range for excessive span/limits, the range is split and retried.
- Retries transient RPC errors up to 3 times with exponential backoff.
- Writes atomically to a target directory:
  - `pools.jsonl`: line-delimited JSON records (`blockNumber`, `txHash`, `logIndex`, `poolId`, `currency0`, `currency1`, `fee`, `tickSpacing`, `hooks`, `tick`)
  - `hook-counts.json`: counts grouped by hook address
  - `top-fees.json`: top 20 fee tiers
  - `cursor.json`: next block to scan

## Usage

Set the RPC endpoint via environment variable (never hardcode it):

```bash
export V4_RPC_URL="https://<your-sepolia-rpc>"
npm start -- --out ./data --end-block 12410000
```

Options:
- `--out <dir>`: target directory (default `.`)
- `--end-block <n>`: inclusive end block (default: finalized head)

## Environment

- `V4_RPC_URL` (required): Sepolia JSON-RPC endpoint. The endpoint is read from the environment at runtime and is not written into source.

## Read-only guarantees

- The tool never sends transactions, never holds private keys, and never writes to the chain.
- It only reads chain ID, block number (finalized by default), and logs via JSON-RPC.

## What was not verified / limits

- **Block range:** Only blocks from `12408000` up to the selected end block (default finalized head) are scanned. Blocks before `12408000` and after the end block are not observed.
- **Partial scans:** If an RPC error persists, a provider rejects a range that cannot be split, or a log fails to decode, the scan stops without advancing the cursor past the failing range. The saved snapshot reflects only the last completely committed range and is not a complete historical record.
- **Log filter:** Only `Initialize` logs matching the exact PoolManager address and event signature are decoded. Other events, other contracts, and malformed matching logs are not included as records.
- **Reorgs/finality:** Defaulting to finalized head reduces reorg risk, but callers who pass a non-finalized `--end-block` may observe data that can be reorganized by the chain. The tool does not perform reorg reconciliation beyond not advancing past failed/undecoded ranges.
- **No live verification:** Shipped tests run offline with fixed fixtures; no live RPC or network was used for verification in this step.

## Tests

Run offline deterministic tests:

```bash
npm test
```

Tests cover decoding, empty ranges/cursor persistence, restart and duplicate-log handling, RPC failure recovery, malformed-log decode/partial failure (cursor not advanced), provider range rejection/chunk splitting, and finalized-head defaulting.
