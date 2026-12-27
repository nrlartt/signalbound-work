# Gran Sasso subterranean physics grant ledger — USDC Transfer indexer

Read-only Node.js (v22+) command-line event collector for Sepolia USDC `Transfer` logs emitted by `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` (chainId 11155111). It scans from block `12422200` upward in bounded batches, aggregates per-wallet inflows/outflows and top active counterparties, and prints a JSON summary to stdout.

## Requirements

- Node.js >= 22
- Dependency: `viem@2.57.16` (pinned)

## RPC endpoint (environment variable)

The RPC endpoint is **never hardcoded**. At runtime the CLI reads it from the `RPC_URL` environment variable (literal `process.env.RPC_URL` in `src/cli.mjs`). For compatibility it also accepts `SEPOLIA_RPC_URL` if `RPC_URL` is not set.

Example:

```sh
export RPC_URL="https://your-sepolia-rpc.example"
npm install
npm start -- --to-block 12423000 --batch-blocks 2000
```

## Usage

```sh
node src/cli.mjs [--to-block N] [--batch-blocks N] [--snapshot PATH] [--reorg-window N] [--fixture PATH]
```

Options:
- `--to-block N`: inclusive upper block ceiling. If omitted, the indexer uses the latest finalized head (or fixture `toBlock` in fixture mode).
- `--batch-blocks N`: RPC `getLogs` range size per request (default `2000`). Batching is bounded.
- `--snapshot PATH`: JSON snapshot file for cursor + deduped records (default `gran-sasso-snapshot.json`). Written atomically (temp + rename).
- `--reorg-window N`: re-scan this many blocks before the committed cursor on restart to account for reorgs (default `64`).
- `--fixture <jsonPath>`: offline mode. Reads logs from a local JSON fixture; makes no network calls and does not require `RPC_URL`.

Output: a clean JSON summary to stdout (project, chain/contract, scanned range, logs processed, per-wallet inflow/outflow/net/transferCount/topCounterparties).

## Offline fixture mode

```sh
node src/cli.mjs --fixture ./fixture.json --snapshot ./tmp-snapshot.json
```

Fixture shape (example):

```json
{
  "chainId": 11155111,
  "address": "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
  "startBlock": "12422200",
  "toBlock": "12422210",
  "logs": []
}
```

## Tests

Deterministic, offline tests (no live network, no wall clock, no randomness, temp directory for files written by tests). Fixtures are fixed literal bytes built with viem `encodeEventTopics`/`encodeAbiParameters` in `test/fixtures.mjs`.

```sh
npm test
```

Covered: Transfer log decoding, empty ranges, restart/resume without duplicates, duplicate log dedupe, transient RPC retry, and partial/decode failure leaving the last committed cursor recoverable.

## What was not verified / limits (read before trusting output)

- **Not verified against a live Sepolia RPC in this step.** Tests use injected offline fixture clients only; real RPC behavior (rate limits, provider log limits, malformed responses, finalized-tag support) was not exercised live.
- **Block range is bounded.** Scanning starts at `12422200` and stops at `--to-block` or the finalized head at scan time. It does not prove completeness outside that range.
- **Reorg safety is best-effort.** A configurable reorg window is re-scanned on restart, but deep reorgs beyond the window, or logs omitted/changed by the RPC, can still cause missed or stale observations.
- **No transaction submission / no keys.** Read-only: the indexer never sends transactions, never holds private keys, and never writes onchain.
- **Partial scan is not a ledger proof.** Do not conclude totals, wallet balances, or grant completeness from a partial scan, a failed run, or a snapshot whose `nextBlock` is below the intended ceiling. The JSON summary reflects only logs decoded within the scanned range.
- **RPC trust boundary.** Results depend on the configured RPC endpoint (`RPC_URL`) returning correct chain/log data; the indexer checks chainId but cannot independently prove RPC honesty.
- **Snapshot integrity is minimal.** The snapshot is a local JSON file for resume/dedupe; it is not tamper-proof and should be treated as an operational artifact, not an audit record.
