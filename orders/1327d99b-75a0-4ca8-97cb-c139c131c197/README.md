# Alto Patache Camanchaca Sepolia Monitor

Read-only Ethereum Sepolia header and base-fee telemetry observer for the Alto Patache Camanchaca operations room. It never sends a transaction and never holds a key.

## Endpoint configuration

The RPC endpoint is supplied by the `ATACAMA_SEPOLIA_RPC` environment variable (read by `src/monitor.mjs` as `process.env.ATACAMA_SEPOLIA_RPC`). `config.example.json` documents settings only; the endpoint in it is a placeholder and is not read as runtime configuration.

## Run

```bash
ATACAMA_SEPOLIA_RPC=<your-sepolia-rpc> npm start -- --check-once
ATACAMA_SEPOLIA_RPC=<your-sepolia-rpc> npm start -- --interval-ms 30000
```

CLI options:
- `--check-once`: perform a single read and exit.
- `--interval-ms <ms>`: polling interval for continuous mode (default 30000).
- `--max-basefee-gwei <gwei>`: base-fee alert threshold (default 100).
- `--max-lag-blocks <blocks>`: finality-lag alert threshold (default 32).
- `--timeout-ms <ms>`: per-request timeout (default 10000).
- `--mock-headers <json>`: deterministic test mode; bypasses RPC and uses the provided JSON object with `latest` and `finalized` block headers.

Environment configuration (overrides defaults):
- `ATACAMA_SEPOLIA_RPC` (required unless `--mock-headers` is used)
- `ATACAMA_INTERVAL_MS`
- `ATACAMA_TIMEOUT_MS`
- `ATACAMA_MAX_BASEFEE_GWEI`
- `ATACAMA_MAX_LAG_BLOCKS`
- `ATACAMA_CONSECUTIVE_BAD_READS_TO_ALARM`
- `ATACAMA_ALARM_COOLDOWN_MS`

## Cadence and alerting

- Checks every 30000 ms by default (`--interval-ms` / `ATACAMA_INTERVAL_MS`).
- Requires 1 consecutive bad read before emitting a read-failure alarm (`ATACAMA_CONSECUTIVE_BAD_READS_TO_ALARM`, default 1). It alarms only at that configured count, then resets the bad-read counter so it waits for another 1 consecutive bad read before alarming again.
- Threshold alerts (base fee or finality lag) are emitted when observed; after a threshold/read-failure alarm it waits 300000 ms (`ATACAMA_ALARM_COOLDOWN_MS`, default 300000) before emitting another threshold alarm, so a reader can distinguish a quiet market from a broken monitor.
- Emits structured JSON records to stdout: `{"type":"reading",...}` for normal reads and `{"type":"alert",...}` for threshold or read-failure alarms.

## What it observes

- Latest and finalized block headers via JSON-RPC (`eth_getBlockByNumber`).
- Finality lag computed as `latest.number - finalized.number`.
- `baseFeePerGas` converted to gwei.

## What it cannot see

It cannot observe mempool state, transaction inclusion or execution, validator health, peer/network topology, reorgs deeper than the reported finalized/latest headers, RPC data correctness beyond basic response shape, or any condition outside the latest and finalized block headers.
