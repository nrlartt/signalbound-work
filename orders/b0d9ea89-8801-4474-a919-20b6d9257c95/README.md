# Gran Sasso Sepolia Chain-Health Monitor

Read-only Node.js (v22+) Sepolia chain-health watcher for the Gran Sasso cavern operations desk. It never sends a transaction and never holds a key.

## Endpoint configuration

The monitor reads its RPC endpoint from the `LNGS_SEPOLIA_RPC` environment variable (see `src/monitor.mjs`: `const endpoint = process.env.LNGS_SEPOLIA_RPC;`). The source reads the endpoint from the environment even though `config.example.json` also documents the setting; the config file is documentation only and must not contain a real URL. If `LNGS_SEPOLIA_RPC` is missing in RPC mode, the monitor exits with a configuration error.

## What it checks

- **Block gas saturation**: `gasUsed / gasLimit` from the latest block. Emits a machine-readable JSON alert to stdout when saturation exceeds `--gas-cap` (default `0.9`).
- **Inter-block spacing**: seconds between consecutive observed block timestamps. Emits a machine-readable JSON alert to stdout when spacing exceeds `--gap-limit-sec` (default `30`).

## Cadence and alarm behavior

- **Check frequency**: every `--poll-ms` milliseconds (default `15000`, i.e. every 15 seconds). Use `--check-once` for a single inspection pass.
- **Threshold alarms (gas/block gap)**: 1 bad reading is enough to alarm. A gas-saturation or block-gap alert is emitted on each check where the observed value breaches its threshold. The next possible threshold alarm is no sooner than the next poll interval (or the next observed block in fixture mode).
- **Read failures**: 1 consecutive failed read (default, configurable with `--bad-reads`) triggers a `read_failure` alert. After a read-failure alarm, the failure counter resets and the monitor waits for another 1 consecutive failed read (by default) before alarming again. A failed read means the RPC request could not be completed or returned no usable RPC result (network/transport error, timeout, non-OK response, invalid JSON-RPC envelope, or missing result). Failed reads are logged as JSON errors to stderr.
- **Invalid data**: if a read succeeds but the block data is structurally invalid, the monitor logs an `invalid_data` error to stderr but does not count it as a failed read and does not emit a `read_failure` alarm.
- **Request timeout**: each RPC request is aborted after `--timeout-ms` milliseconds (default `10000`).

## Observable limits (what it cannot see)

This monitor only observes JSON-RPC block headers (`number`, `timestamp`, `gasUsed`, `gasLimit`). It cannot observe mempool contents, transaction inclusion or censorship, finality/reorg depth beyond the latest block header it reads, validator health, node peer state, off-chain service health, or application-level errors. It does not verify chain identity beyond the configured endpoint.

## Usage

Single inspection pass:

```sh
LNGS_SEPOLIA_RPC=<your-sepolia-rpc-endpoint> npm start -- --check-once
```

Repeated polling:

```sh
LNGS_SEPOLIA_RPC=<your-sepolia-rpc-endpoint> npm start -- --poll-ms 15000 --gas-cap 0.9 --gap-limit-sec 30
```

Deterministic offline verification with fixture headers:

```sh
npm start -- --fixture-headers ./fixtures/headers.json --gas-cap 0.9 --gap-limit-sec 30
```

The fixture file may be a JSON array of block headers or an object containing a `headers`, `blocks`, `data`, or `result` array. Each header must include hex `0x`-prefixed `number`, `timestamp`, `gasUsed`, and `gasLimit` fields.

## Output

Machine-readable JSON lines are written to stdout. Example reading:

```json
{"kind":"reading","blockNumber":"0x...","timestamp":"0x...","gasSaturation":0.42,"spacingSeconds":12,"alerts":[]}
```

Example alert:

```json
{"kind":"alert","type":"gas_saturation","value":0.95,"threshold":0.9,"blockNumber":"0x..."}
```

## Safety

- Read-only: no transactions are sent.
- No private keys or credentials are stored or required.
- No RPC endpoint is hardcoded in source; the endpoint is read from `LNGS_SEPOLIA_RPC`.
