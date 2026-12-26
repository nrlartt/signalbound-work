# Ny-Alesund Stratospheric Ozone Approval Indexer

Read-only Node.js 22+ terminal extractor for Ethereum Sepolia USDC `Approval` events from contract `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` (USDC, 6 decimals). It scans logs sequentially, decodes them offline-testably with `viem`, and writes JSON snapshot/output artifacts to a caller-specified folder. It never sends transactions, never holds keys, and never writes to the chain.

## Requirements

- Node.js 22+
- Dependencies installed (`npm install`)

## Environment

- `OZONE_RPC_URL` (required for local CLI runs): JSON-RPC endpoint for Ethereum Sepolia. The script reads this from the environment and never inlines an RPC URL or credential in source.
- `RPC_URL` (optional fallback): accepted only when `OZONE_RPC_URL` is not set.

## Usage

```bash
export OZONE_RPC_URL="<your-sepolia-json-rpc-endpoint>"
node src/index.mjs --output ./data [--end <blockNumber>]
```

- `--output <dir>` (required): folder where outputs are written.
- `--end <blockNumber>` (optional): inclusive end block. If omitted, the indexer uses the finalized tip (`eth_getBlockByNumber` tag `finalized`).

## What it scans

- Chain: Ethereum Sepolia (chain ID `11155111`), verified via `eth_chainId` before scanning.
- Contract: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` (Sepolia USDC).
- Event: `Approval(address indexed owner, address indexed spender, uint256 value)`.
- Anchor block: `12416000` (inclusive). Scanning always starts at the anchor on first run.
- Page size: each `eth_getLogs` request is limited to `<= 2000` blocks.

## Adaptive window halving and retries

- Transient RPC errors (timeouts, 429/5xx, network/socket failures) are retried with exponential backoff, up to 3 retries.
- If a log query is rejected as oversized/range-limited, the range is recursively halved until it succeeds or reaches a single block. Successful halves are merged in order.
- Decode failures do not advance the cursor; the failing batch must be fixed/retried before progress continues.

## Outputs (written to the output folder)

- `snapshot.json`: atomic snapshot containing the normalized next cursor (`nextBlock`) and deduplicated decoded records. The cursor is persisted only with the records from fully processed ranges.
- `allowances.ndjson`: newline-delimited JSON allowance entries with fields `blockNumber`, `txHash`, `logIndex`, `owner`, `spender`, `rawValue`, `usdc6Decimal`, `isRevoke`.
- `spender-counts.json`: aggregated approval counts per spender.
- `top-owners.json`: 20-entry leaderboard of top owners by total approved raw value (with approval count and USDC 6-decimal total).

No generated output artifacts are committed by this project.

## Strict read-only safety

- Read-only RPC calls only (`eth_chainId`, `eth_getBlockByNumber` for finalized tip, `eth_getLogs`).
- No transactions are sent, no private keys are loaded, no signing, and no chain writes.
- The RPC endpoint is supplied via environment variable (`OZONE_RPC_URL` / `RPC_URL`), not source code.

## Restart, dedupe, and reorg handling

- Records are deduplicated by `(blockNumber, txHash, logIndex)`.
- On restart, the indexer loads `snapshot.json`, normalizes its types, rewinds the cursor by a small reorg window (32 blocks) when possible, and re-scans safely without duplicating kept records.
- Snapshots are written atomically (temp file then rename) so a partial write does not corrupt the last committed state.

## What was not verified / limits

- Not verified against a live Sepolia RPC or real chain data in this step; shipped tests run offline against synthetic log fixtures and stub clients.
- The scan covers only the configured block range: anchor block `12416000` through the requested `--end` block, or the finalized tip when `--end` is omitted. Blocks before the anchor, after the selected end/finalized tip, or outside the scanned range are not observed.
- Reorg handling is bounded by a fixed 32-block rewind window; deeper reorgs beyond that window are not detected or repaired automatically.
- Results are only what the RPC reported for the scanned range. A partial scan, RPC inconsistency, or missing/failed range means the outputs are incomplete; readers must not conclude absence of approvals outside the scanned/committed range.
- `finalized` is used as the default tip boundary but finality/RPC correctness is trusted to the configured endpoint.
- No UI, database, or onchain side effects are included; this is a local read-only extractor.

## Tests

Offline deterministic tests (no live network, no wall-clock/random values, temp directories for file writes):

```bash
npm test
```

The suite covers decoding, empty ranges, duplicate-log deduplication, restart/resume from snapshot, transient retry/backoff, adaptive window halving, partial-failure snapshot recovery, and wrong-chain rejection.
