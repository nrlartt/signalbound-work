# Krafla Sepolia Monitor

Read-only Sepolia block-liveness and fee-pressure watcher for the Krafla Geothermal District Grid dispatch center. It connects to a Sepolia JSON-RPC endpoint, inspects recent block headers, and emits one JSON telemetry summary per check cycle. It never sends transactions, never signs, and never holds a private key.

## Requirements

- Node.js 22+

## Configuration

The RPC endpoint is supplied by the `KRAFLA_SEPOLIA_RPC` environment variable (read by `src/monitor.mjs` as `process.env.KRAFLA_SEPOLIA_RPC`). The source reads the endpoint from the environment even though `config.example.json` documents the setting. If `KRAFLA_SEPOLIA_RPC` is not set and `--replay` is not used, the monitor exits with a configuration error.

`config.example.json` documents every setting with a placeholder/example value. Environment variables and CLI flags override defaults at runtime.

| Setting | Env var / CLI | Default | Description |
|---|---|---:|---|
| `endpoint` | `KRAFLA_SEPOLIA_RPC` | (required unless replay) | Sepolia JSON-RPC endpoint URL. Supplied via environment variable. |
| `window` | `KRAFLA_WINDOW` / `--window <n>` | 10 | Number of recent blocks in the sliding analysis window. |
| `feeCeilingGwei` | `KRAFLA_FEE_CEILING_GWEI` / `--fee-ceiling-gwei <n>` | 30 | Base-fee ceiling in gwei; exceeding this raises `ELEVATED_BASE_FEE`. |
| `pollIntervalMs` | `KRAFLA_POLL_INTERVAL_MS` / `--poll-interval-ms <ms>` | 12000 | Cadence: how often the monitor checks (milliseconds) in polling mode. |
| `stallThresholdSeconds` | `KRAFLA_STALL_THRESHOLD_SECONDS` | 24 | Maximum allowed gap between consecutive block timestamps before `STALLED_CADENCE`. |
| `lowActivityTxThreshold` | `KRAFLA_LOW_ACTIVITY_TX_THRESHOLD` | 5 | Total transaction count below this across the streak window raises `LOW_ACTIVITY_STREAK`. |
| `lowActivityBlockCount` | `KRAFLA_LOW_ACTIVITY_BLOCK_COUNT` | 3 | Number of back-to-back blocks used for the low-activity streak check. |
| `consecutiveBadReadsToAlarm` | `KRAFLA_CONSECUTIVE_BAD_READS_TO_ALARM` / `--consecutive-bad-reads <n>` | 3 | How many consecutive bad reads it takes to alarm. |
| `alarmCooldownMs` | `KRAFLA_ALARM_COOLDOWN_MS` / `--alarm-cooldown-ms <ms>` | 60000 | How long to wait before alarming again after a read-failure alarm (milliseconds). |
| `requestTimeoutMs` | `KRAFLA_REQUEST_TIMEOUT_MS` | 10000 | Per-RPC request timeout (milliseconds). |

## Cadence and alarm behavior

- **Check cadence:** every `pollIntervalMs` milliseconds (default 12000 ms / 12 seconds) in polling mode.
- **Bad-read alarm threshold:** `consecutiveBadReadsToAlarm` consecutive failed reads (default 3) trigger a `READ_FAILURE_STREAK` alarm.
- **Alarm cooldown:** after a read-failure alarm is emitted, the monitor waits `alarmCooldownMs` milliseconds (default 60000 ms / 60 seconds) before emitting another read-failure alarm. This prevents alarm storms while still making a broken monitor visible.
- A successful read resets the consecutive bad-read counter.

## Usage

Install (no dependencies required):

```sh
npm install
```

Run once against Sepolia RPC:

```sh
KRAFLA_SEPOLIA_RPC=<your-sepolia-rpc-url> node src/monitor.mjs --once
```

Run continuously (polling):

```sh
KRAFLA_SEPOLIA_RPC=<your-sepolia-rpc-url> node src/monitor.mjs
```

Custom window and fee ceiling:

```sh
KRAFLA_SEPOLIA_RPC=<your-sepolia-rpc-url> node src/monitor.mjs --once --window 10 --fee-ceiling-gwei 30
```

Offline replay (no network calls):

```sh
node src/monitor.mjs --once --replay ./saved-blocks.json
```

The replay file must be a JSON array of block objects. Block fields used: `number`, `timestamp`, `baseFeePerGas` (hex quantities with `0x` prefix), and `transactions` (array) or `txCount` (number).

## Output

Each cycle prints one JSON line:

```json
{"level":"nominal","metrics":{"blocksAnalyzed":10,"maxGapSeconds":12,"maxBaseFeeGwei":0.000000001,"window":10,"stallThresholdSeconds":24,"feeCeilingGwei":30,"lowActivityTxThreshold":5,"lowActivityBlockCount":3},"alarms":[]}
```

- `level`: `"nominal"` (no alarms), `"degraded"` (one alarm), or `"critical"` (two or more alarms, or a read-failure streak alarm).
- `metrics`: computed values for the analyzed window.
- `alarms`: active alarm codes.

Exit codes for `--once` runs:
- `0` when the summary level is `nominal` or `degraded` (not critical).
- `2` when the summary level is `critical`.

## Alarms (observable)

The monitor only raises alarms it can observe from RPC block data or its own read attempts:

- `STALLED_CADENCE`: the gap between consecutive block timestamps exceeds `stallThresholdSeconds` (default 24 seconds) within the analyzed window.
- `ELEVATED_BASE_FEE`: the maximum `baseFeePerGas` in the analyzed window exceeds `feeCeilingGwei` (default 30 gwei).
- `LOW_ACTIVITY_STREAK`: fewer than `lowActivityTxThreshold` total transactions (default 5) land across `lowActivityBlockCount` back-to-back blocks (default 3) anywhere in the analyzed window.
- `READ_FAILURE_STREAK`: `consecutiveBadReadsToAlarm` consecutive RPC/read failures occurred (default 3). This is emitted only after the cooldown period.

## Conditions it cannot see

This monitor is read-only and block-header based. It cannot observe or alarm on:

- Validator health, consensus issues, or chain reorgs beyond what is visible in the fetched block timestamps/headers.
- Pending mempool transactions, transaction censorship, or gas price movements not yet reflected in mined block `baseFeePerGas`.
- RPC endpoint correctness beyond JSON-RPC responses (a malicious or stale endpoint may return plausible but wrong data).
- Network partitions, DNS failures, or local clock skew except indirectly as read failures.
- Smart contract state, dispatch-center application errors, or off-chain grid telemetry.
- Transactions dropped/replaced before inclusion; it only counts transactions included in blocks.

## Safety

- Read-only: uses `eth_blockNumber` and `eth_getBlockByNumber` only. No transactions are sent.
- No private keys, credentials, or webhooks are stored or inlined.
- The RPC endpoint is never printed to logs or error messages.
- On shutdown (SIGINT/SIGTERM), the monitor aborts in-flight requests and clears the polling interval.
