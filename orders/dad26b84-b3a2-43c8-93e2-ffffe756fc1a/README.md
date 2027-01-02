# Sepolia Peer-Sync / Head-Freshness Monitor

Read-only Node.js 22+ monitoring worker for an Ethereum Sepolia JSON-RPC endpoint. It checks head freshness and peer-sync lag, emits structured JSON heartbeat snapshots, and distinguishes a quiet chain from a stalled monitor by continuing to emit heartbeats and counting consecutive RPC errors.

## What it does
- Reads its RPC endpoint from the `RPC_URL` environment variable (required). The source contains a literal `process.env.RPC_URL` reference and reads the endpoint from the environment at runtime; `config.example.json` documents the setting but is not used as a runtime fallback.
- Reads thresholds from environment variables: `POLL_INTERVAL_MS` (default `15000`), `MAX_BLOCK_AGE_SEC` (default `60`), `MAX_LAG_BLOCKS` (default `4`), `ALARM_AFTER_CONSECUTIVE_ERRORS` (default `3`), `ALARM_COOLDOWN_MS` (default `60000`), `REQUEST_TIMEOUT_MS` (default `10000`).
- Performs read-only JSON-RPC calls (`eth_getBlockByNumber` for latest block timestamp/number, `eth_blockNumber` for peer head). It never sends transactions and never holds keys or credentials.
- Emits one JSON status snapshot per check: `{ "status": "ok" | "degraded" | "stalled", "latestBlock", "blockAgeSec", "checkedAt", "consecutiveErrors" }`.
- Emits a JSON alarm record when consecutive RPC errors reach the alarm threshold.

## Cadence and alarm policy (stated)
- **Check cadence:** polls every `POLL_INTERVAL_MS` milliseconds (default 15000 ms).
- **Bad reads to alarm:** raises an alarm after `ALARM_AFTER_CONSECUTIVE_ERRORS` consecutive bad RPC reads (default 3). A single transient error is recorded as `degraded` but does not alarm by itself.
- **Alarm cooldown:** after an alarm, it waits `ALARM_COOLDOWN_MS` milliseconds (default 60000 ms) before alarming again, so repeated failures do not spam.
- A quiet chain still produces regular `ok` heartbeats. A stalled/broken monitor or unreachable RPC produces `degraded` heartbeats with increasing `consecutiveErrors`, and alarms only after the configured threshold.

## Configuration
Environment variables (see `config.example.json` for placeholders/defaults):

| Variable | Required | Default | Meaning |
|---|---:|---:|---|
| `RPC_URL` | yes | none | Ethereum Sepolia JSON-RPC endpoint. Supplied via environment variable. |
| `POLL_INTERVAL_MS` | no | 15000 | Poll interval in milliseconds. |
| `MAX_BLOCK_AGE_SEC` | no | 60 | Max allowed age of latest block head before status becomes `stalled`. |
| `MAX_LAG_BLOCKS` | no | 4 | Max allowed lag between peer head and latest block before status becomes `degraded`. |
| `ALARM_AFTER_CONSECUTIVE_ERRORS` | no | 3 | Consecutive bad RPC reads required before emitting an alarm. |
| `ALARM_COOLDOWN_MS` | no | 60000 | Minimum wait before emitting another alarm. |
| `REQUEST_TIMEOUT_MS` | no | 10000 | Per-RPC request timeout in milliseconds (AbortSignal timeout). |

If `RPC_URL` is missing, the monitor fails with a configuration error.

## Run
```sh
export RPC_URL="https://your-sepolia-rpc.example"
npm start
```

## Test
Offline deterministic tests (Node built-in test runner, mocked RPC fetchers / loopback fixture):
```sh
npm test
```

## Conditions it cannot see
- **Consensus correctness / reorg safety:** it only reads block number/timestamp and peer head; it cannot detect invalid blocks, reorg depth, or chain splits beyond reported head lag.
- **Peer quality:** it does not inspect peer counts, client versions, or sync stage details; "peer-sync" is inferred from RPC head lag only.
- **Transaction/mempool health:** it does not submit or observe transactions.
- **RPC truthfulness:** it trusts the configured RPC endpoint's responses; a malicious or silently wrong RPC can report healthy values.
- **Partial network partitions:** if the RPC is reachable but isolated from the broader network in ways not reflected by head lag/age, the monitor may not detect it.
- **Local clock skew:** block age uses the local system clock; a wrong local clock can produce false stale/fresh readings.

## Safety
Read-only monitor. No transactions are sent, no private keys are loaded, and no credentials/webhooks are embedded in source.
