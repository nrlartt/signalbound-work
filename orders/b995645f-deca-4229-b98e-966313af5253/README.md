# Cappadocia Museum Sepolia Monitor

Read-only Node.js monitor for a fictional Cappadocia museum that depends on one Sepolia contract. It never sends transactions, never holds keys, and never inlines credentials or third-party webhooks.

## What it does

Every **120 seconds** (configurable via `pollIntervalMs`, default `120000`) the monitor performs one poll that:

1. Calls `eth_getBlockByNumber` with params `["latest", false]` on the configured Sepolia JSON-RPC endpoint.
2. Calls `eth_getCode` with params `[<contractAddress>, "latest"]` on the same endpoint.

Both calls use native `fetch` with an abort timeout (`requestTimeoutMs`, default `10000` ms) that remains active until the response body completes. The endpoint is supplied by the `MONITOR_ENDPOINT` environment variable (the source reads it as `process.env.MONITOR_ENDPOINT`; it is not hardcoded and not read from config). The config file documents the endpoint setting as a placeholder only.

Each poll emits a JSON line reading (`type: "reading"`) with the observed block number and whether bytecode is present. Alerts and recoveries are also emitted as JSON lines.

## Configuration

Copy `config.example.json` to a real config file (for example `config.json`) and fill in values:

- `endpoint` (string, placeholder/documentation only): the RPC endpoint value belongs in the `MONITOR_ENDPOINT` environment variable, not in source code.
- `contractAddress` (string, required): the Sepolia contract address to check with `eth_getCode`.
- `failureThreshold` (positive integer, default `3`): number of consecutive failed polls before raising an RPC failure alert.
- `staleThreshold` (positive integer, default `3`): number of consecutive successful polls observing the same block number before raising a stale-block alert.
- `pollIntervalMs` (positive integer, default `120000`): poll cadence in milliseconds (120 seconds by default).
- `requestTimeoutMs` (positive integer, default `10000`): per-poll request timeout in milliseconds.

Environment variables:

- `MONITOR_ENDPOINT` (required): Sepolia JSON-RPC endpoint URL. The monitor fails with a configuration error if it is missing. The source reads this value via `process.env.MONITOR_ENDPOINT`.
- `MONITOR_CONFIG` (optional): path to the JSON config file. If unset or not path-like, the CLI uses the first argument when it looks like a config path, otherwise it falls back to the bundled `config.example.json` (resolved relative to the project root).

## Run

```sh
export MONITOR_ENDPOINT="https://your-sepolia-rpc.example"
cp config.example.json config.json
# edit config.json to set contractAddress and thresholds
npm start
```

## Cadence and alert thresholds

- **Cadence:** checks every 120 seconds (`pollIntervalMs`, default 120000 ms).
- **RPC failure alert:** raised on the **3rd consecutive failed poll** (`failureThreshold`, default 3) when either `eth_getBlockByNumber` or `eth_getCode` fails (network error, HTTP error, invalid JSON-RPC shape, or timeout). A successful poll resets the failure counter. The alert is emitted once per outage as a JSON line (`type:"alert", condition:"rpc-failure"`), and a separate recovery JSON line (`type:"recovery", condition:"rpc-failure"`) is emitted when a later poll succeeds.
- **Stale-block alert:** raised on the **3rd consecutive successful poll showing the same block number** as the previous successful poll (`staleThreshold`, default 3; the first successful poll establishes the baseline block and counts as 1). The alert is emitted once per stale episode as a JSON line (`type:"alert", condition:"stale-block"`), and a separate recovery JSON line (`type:"recovery", condition:"stale-block"`) is emitted when a later successful poll observes a new block number.
- **Alarm repeat wait:** alerts are emitted once per outage/episode; no repeat alert is emitted while the same condition remains active. A new alert can only occur after the condition clears and the consecutive counter reaches the threshold again (i.e., after 3 more consecutive bad/stale polls following recovery).

## Observable conditions and limits

The monitor can observe only:

- Whether the configured RPC endpoint accepts the two JSON-RPC requests and returns valid results.
- The latest block number reported by `eth_getBlockByNumber`.
- The bytecode string reported by `eth_getCode` for the configured contract address.

It cannot see:

- Contract logic correctness, storage state, events, or internal transactions (it only checks bytecode presence).
- Chain reorganizations beyond the reported latest block number.
- Endpoint correctness beyond JSON-RPC responses (a malicious or wrong endpoint could return plausible data).
- Network partitions between the museum and users, application-layer outages, or any condition not visible through these two RPC calls.
- Time-of-day market/activity conditions; a quiet chain is distinguished from a broken monitor only by the stale-block and RPC-failure rules above.

## Tests

Tests use Node's built-in test runner (`node:test`) and assertions (`node:assert/strict`). They run offline against loopback fixtures and do not call any real RPC endpoint.

```sh
npm test
```
