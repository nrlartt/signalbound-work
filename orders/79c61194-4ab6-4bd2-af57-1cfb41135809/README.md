# Sepolia Gas / Block Freshness Monitor

Read-only Node.js 22+ monitoring worker for Ethereum Sepolia. It polls a JSON-RPC endpoint for the latest block number, latest block timestamp, and gas price, then emits a structured JSON heartbeat snapshot on every check. It never sends transactions and never holds or requests private keys.

## Endpoint configuration (required)

The RPC endpoint is read from the `RPC_URL` environment variable. The source contains a literal `process.env.RPC_URL` reference and reads the endpoint from the environment even though `config.example.json` documents the setting. Do not hardcode a real endpoint in source or tests; supply it via `RPC_URL`. If `RPC_URL` is missing, the monitor fails with a configuration error.

## Settings

All settings are read from environment variables (documented with placeholder/example values in `config.example.json`):

| Setting | Environment variable | Default | Meaning |
|---|---|---:|---|
| RPC endpoint | `RPC_URL` | (required) | Ethereum Sepolia JSON-RPC endpoint. Placeholder in config only. |
| Poll interval | `POLL_INTERVAL_MS` | `15000` | How often the monitor checks, in milliseconds. |
| Max block age | `MAX_BLOCK_AGE_SEC` | `60` | Block age threshold in seconds; older than this is `stalled`. |
| Max gas price | `MAX_GAS_GWEI` | `40` | Gas price threshold in gwei; above this is `degraded`. |
| Alarm threshold | `ALARM_AFTER_CONSECUTIVE_ERRORS` | `2` | Consecutive RPC read failures before the monitor is considered alarmingly broken (not just a transient blip). |
| Alert cooldown | `ALERT_COOLDOWN_POLLS` | `1` | Minimum polls between repeated alarm notifications while an alarm condition persists. |

## Cadence and alarm semantics

- **Check cadence:** one check every `POLL_INTERVAL_MS` milliseconds (default 15000 ms). Each check emits one JSON heartbeat record.
- **Bad reads before alarm:** the monitor treats RPC/read failures as degraded heartbeats and increments `consecutiveErrors`. It is considered alarmingly broken after `ALARM_AFTER_CONSECUTIVE_ERRORS` consecutive bad reads (default 2). A single transient failure is visible (`consecutiveErrors: 1`) but does not by itself cross the default alarm threshold.
- **Re-alert cadence:** while an alarm condition persists (stalled head, gas spike, or consecutive errors at/above threshold), the monitor continues to emit a heartbeat every poll and re-alerts every `ALERT_COOLDOWN_POLLS` polls (default 1, i.e. every poll / every 15000 ms by default). A successful read resets `consecutiveErrors` to 0.

This makes a quiet network distinguishable from a broken monitor: a quiet/stalled chain can produce `status: "stalled"` with `consecutiveErrors: 0` and a real block age, while an RPC/monitor failure produces `status: "degraded"` with increasing `consecutiveErrors` and null block fields.

## Output

Each heartbeat is a single JSON line:

```json
{
  "status": "ok",
  "latestBlock": 123456,
  "blockAgeSec": 12,
  "gasPriceGwei": 1.2,
  "checkedAt": "2026-01-01T00:00:00.000Z",
  "consecutiveErrors": 0,
  "alarm": false,
  "alarmAfterConsecutiveErrors": 2,
  "alertCooldownPolls": 1
}
```

`status` is one of `ok`, `degraded`, or `stalled`. RPC failures emit a degraded heartbeat with `latestBlock`, `blockAgeSec`, and `gasPriceGwei` set to `null` and an `error` message.

## Run

```sh
export RPC_URL="https://your-sepolia-rpc.example"
export POLL_INTERVAL_MS=15000
export MAX_BLOCK_AGE_SEC=60
export MAX_GAS_GWEI=40
npm start
```

The CLI registers SIGINT/SIGTERM handlers, aborts in-flight requests, clears the poll interval, and exits cleanly. It does not print the RPC endpoint.

## Tests

Deterministic offline tests use the Node native test runner and mock/loopback RPC fixtures (no paid endpoint calls):

```sh
npm test
```

## What this monitor cannot see

- It cannot detect chain reorgs beyond the latest block it reads; it only inspects the current latest block.
- It cannot detect gas spikes or stalled blocks when the RPC endpoint is unreachable, returns errors, or lies; RPC failures are reported as degraded monitor heartbeats.
- It cannot measure mempool conditions, pending transaction inclusion, or base-fee dynamics beyond the reported `eth_gasPrice` value.
- It cannot distinguish a legitimately quiet Sepolia chain from an upstream RPC node that is itself stale, except by the block age reported by that RPC.
- It cannot alert through external channels (no webhook, email, or pager integration); it only emits JSON heartbeats to stdout.
- It does not send transactions, sign data, or hold keys.
