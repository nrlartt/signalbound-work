# Peljesac Sepolia Monitor

Read-only Sepolia tip-freshness and transaction-count telemetry monitor for the Ston-Mali Peljesac cooperative dispatch desk. It never sends a transaction and never holds a key.

## Endpoint and configuration

- The RPC endpoint is supplied by the `PELJESAC_SEPOLIA_RPC` environment variable. The source reads it via `process.env.PELJESAC_SEPOLIA_RPC` (see `src/monitor.mjs`: `const endpoint = process.env.PELJESAC_SEPOLIA_RPC;`).
- `config.example.json` documents every setting with placeholder/example values only; it is not read at runtime. The endpoint value in `config.example.json` is documentation only.
- If `PELJESAC_SEPOLIA_RPC` is missing and `--sample-headers` is not used, the monitor exits with a configuration error. Configuration errors are reported as errors and are not counted as read failures.
- Thresholds and timing are read from CLI options (configuration): `--cadence-ms` (default 30000), `--stale-sec` (default 120), `--min-txs` (default 1), `--timeout-ms` (default 10000). `--check-once` runs a single check. `--sample-headers [path]` uses deterministic local JSON instead of RPC.

## Cadence and alerting

- Checks every `cadenceMs` milliseconds (default 30000 ms, configurable with `--cadence-ms`).
- A read failure is counted only when an actual RPC/sample read attempt fails (network/timeout/HTTP/RPC response errors). It alarms after 1 consecutive bad read (`consecutiveBadReadsToAlarm` default is 1). A successful read that returns malformed/unprocessable data is reported as an error but is not counted as a read failure.
- After an alarm, it waits one full cadence interval before the next check and emits another alert on each subsequent check where the condition persists (or on each subsequent failed read while failures continue). In `--check-once` mode there is no next scheduled check.

## What it observes

It fetches the latest Sepolia block header via JSON-RPC (`eth_getBlockByNumber`, latest) and computes:
- block age in seconds: wall-clock time minus block header timestamp
- transaction count per block: number of transactions in the block

It prints structured JSON to stdout:
- a `reading` event for each successful check
- an `alert` event with reason `stale-block` when block age exceeds `--stale-sec`
- an `alert` event with reason `low-transaction-count` when tx count drops below `--min-txs`
- an `alert` event with reason `read-failure` only after consecutive failed read attempts reach the configured threshold

## Conditions it cannot see

This monitor cannot observe mempool contents, pending transactions not yet included in a block, finality/reorg safety beyond the latest block header it reads, node internals, peer health, validator/client bugs not reflected in the observed header, RPC data correctness beyond basic response shape, or any condition requiring transaction submission or private keys. It is read-only telemetry.

## Usage

```sh
PELJESAC_SEPOLIA_RPC=<your-sepolia-rpc-url> npm start -- --check-once
PELJESAC_SEPOLIA_RPC=<your-sepolia-rpc-url> node src/monitor.mjs --cadence-ms 30000 --stale-sec 120 --min-txs 1
node src/monitor.mjs --check-once --sample-headers
```

## Tests

```sh
npm test
```

Tests use Node built-ins only, run offline against loopback/deterministic fixtures, and do not call a real paid RPC endpoint.
