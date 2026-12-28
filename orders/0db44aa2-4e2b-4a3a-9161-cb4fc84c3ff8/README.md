# karst-sepolia-header-watch

Read-only Ethereum Sepolia header-continuity and blob-fee telemetry watcher for the Postojna-Skocjan reserve operations room. It observes Sepolia headers via JSON-RPC and emits structured JSON lines to stdout. It never sends transactions, never signs, and never holds keys.

## What it monitors

- **Header continuity**: tracks consecutive block heights. It alerts on reorg/continuity anomalies when it observes a skipped height, a height going backwards, the same height with a different hash, or a new block whose `parentHash` does not match the previous observed block hash.
- **Blob-fee telemetry**: reads `baseFeePerGas` and `excessBlobGas` from each block. It emits a JSON reading for every observed block and raises a `fee_spike` alert when `baseFeePerGas` exceeds the configured ceiling (`--fee-ceiling-gwei` / `KARST_FEE_CEILING_GWEI`).
- **Monitor health**: counts consecutive bad reads (RPC errors, timeouts, malformed responses). It raises a `bad_reads` alert when the configured threshold is reached.

## Endpoint and configuration

The RPC endpoint is supplied by the `KARST_SEPOLIA_RPC` environment variable. The source reads it from `process.env.KARST_SEPOLIA_RPC` (see `src/monitor.mjs`); it is required for live RPC mode. `config.example.json` documents settings but is not a URL source and must not contain a real endpoint. The monitor never prints the RPC endpoint in logs or errors.

All settings can be provided via environment variables, `config.example.json`-shaped config (passed with `--config`), or CLI flags. CLI flags take precedence for the options they cover.

| Setting | Env var | CLI | Default | Meaning |
|---|---|---|---|---|
| `endpoint` | `KARST_SEPOLIA_RPC` | (none) | required for live mode | Sepolia JSON-RPC endpoint (documentation only in config) |
| `intervalMs` | `KARST_INTERVAL_MS` | `--interval-ms <ms>` | `12000` | Poll cadence between checks |
| `feeCeilingGwei` | `KARST_FEE_CEILING_GWEI` | `--fee-ceiling-gwei <gwei>` | `25` | Base-fee alert ceiling in gwei |
| `maxConsecutiveBadReads` | `KARST_MAX_CONSECUTIVE_BAD_READS` | (none) | `3` | Consecutive bad reads before `bad_reads` alarm |
| `alertCooldownMs` | `KARST_ALERT_COOLDOWN_MS` | (none) | `60000` | Minimum time before repeating the same alert type |
| `requestTimeoutMs` | `KARST_REQUEST_TIMEOUT_MS` | (none) | `10000` | RPC request timeout (ms) |
| `checkOnce` | `KARST_CHECK_ONCE` | `--check-once` | `false` | Run one inspection cycle and exit |
| `replayHeadersPath` | (none) | `--replay-headers <file>` | unset | Offline replay mode input file (JSON array of headers) |

## Cadence and alerting behavior

- **How often it checks**: every `intervalMs` milliseconds (default `12000`, ~one Sepolia block interval) in continuous mode. With `--check-once`, it performs a single cycle and exits.
- **How many consecutive bad reads it takes to alarm**: `maxConsecutiveBadReads` (default `3`). A bad read is an RPC transport error, timeout, HTTP error, JSON-RPC error, or malformed block response. The counter resets after a successful read.
- **How long it waits before alarming again**: `alertCooldownMs` (default `60000` ms) per alert type (`reorg_detected`, `fee_spike`, `bad_reads`). This prevents alert storms while the condition persists.

## Commands

Install/runtime: Node.js v22+.

```sh
# Live single-cycle inspection (requires KARST_SEPOLIA_RPC in environment)
KARST_SEPOLIA_RPC=<set-in-environment> node src/monitor.mjs --check-once

# Continuous polling every 12s, alert when base fee exceeds 30 gwei
KARST_SEPOLIA_RPC=<set-in-environment> node src/monitor.mjs --interval-ms 12000 --fee-ceiling-gwei 30

# Offline replay test mode (no RPC endpoint required)
node src/monitor.mjs --replay-headers ./headers.json --check-once
```

## Output

The monitor writes one JSON object per line to stdout.

- `type: "reading"` — normal block observation (includes block number, hash, parent hash, timestamp, baseFeeGwei, excessBlobGas, continuity status).
- `type: "bad_read"` — a failed/invalid read observation.
- `channel: "alert", type: "reorg_detected"` — continuity anomaly (reorg/skip/parent mismatch).
- `channel: "alert", type: "fee_spike"` — base fee above configured ceiling.
- `channel: "alert", type: "bad_reads"` — consecutive bad-read threshold reached.

## Offline replay mode

`--replay-headers <file>` reads a local JSON file containing either an array of block headers or an object with a `headers` array. Each header should include the JSON-RPC-style hex fields used by the monitor (`number`, `timestamp`, and optionally `hash`, `parentHash`, `baseFeePerGas`, `excessBlobGas`). Hex quantities must use a `0x` prefix. This mode is offline and does not contact an RPC endpoint.

## Conditions it cannot see

This monitor is intentionally narrow and read-only. It cannot see or prove:

- Transactions, mempool contents, pending blocks, or transaction inclusion/censorship.
- Validator/signing misbehavior except as reflected in observed headers from the configured RPC.
- Reorgs or canonical blocks not exposed by the configured RPC endpoint (an RPC can lie, lag, or be partitioned).
- Finality beyond the observed head headers; "latest" is not finalized.
- Blob data availability or blob contents (it only reads `excessBlobGas`/fee fields from headers).
- Base-fee conditions on chains other than the configured Sepolia endpoint.
- Network health outside the RPC request/response path (e.g., peer count, client bugs not surfaced in headers).
- Any on-chain state changes that do not appear in the monitored header fields.

## Safety

- Read-only: no transactions are sent, no signing occurs, no private keys are loaded.
- No credentials or third-party webhooks are inlined in source.
- RPC endpoint is read from `KARST_SEPOLIA_RPC` and is never printed.
