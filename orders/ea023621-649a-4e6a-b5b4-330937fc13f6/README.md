# Sepolia Solar Watchdog

Read-only Sepolia network operations watchdog for the Ouarzazate Heliostat Solar Tower control desk. It reads Sepolia block headers over JSON-RPC, evaluates health checks, and emits structured JSON telemetry. It never sends transactions and never holds keys.

## Entrypoint
- `src/monitor.mjs`

## Environment
- `SOLAR_SEPOLIA_RPC` supplies the Sepolia JSON-RPC endpoint (read in `src/monitor.mjs` as `process.env.SOLAR_SEPOLIA_RPC`). The endpoint is read from the environment; `config.example.json` documents settings but is not a secret store.

## Install / Run
Requires Node.js 22+.

```sh
export SOLAR_SEPOLIA_RPC="<your-sepolia-rpc-endpoint>"
npm start -- --single
```

## Flags
- `--single` : evaluate once and exit. Exit code `0` when healthy, `2` when critical (or on RPC read failure in single mode).
- `--replay-file <path>` : read a JSON array of block headers from a local file (offline inspection, no RPC call).
- `--window <n>` : number of latest blocks to evaluate (default `15`).
- `--base-fee-cap-gwei <n>` : base fee surge cap in gwei (default `35`).

## Cadence and alarm policy
- Check cadence: every `30000 ms` (`pollIntervalMs`) in continuous mode.
- Consecutive bad reads to alarm: `3` (`consecutiveBadReadsToAlarm`). A bad read is an RPC/read failure.
- Alarm cooldown: `300000 ms` (`alarmCooldownMs`) before alarming again after an alarm.
- In `--single` mode, the monitor performs one evaluation and exits.

## Health checks (latest window)
The monitor evaluates the latest `--window` blocks (default 15):
1. **Block time delay**: any adjacent block gap > `26` seconds (`block_time_delay`).
2. **Base fee surge**: any block base fee > `--base-fee-cap-gwei` (default `35` gwei) (`base_fee_surge`).
3. **High utilization streak**: `gasUsed / gasLimit > 0.90` across `3` or more consecutive blocks (`high_utilization_streak`).

## Output
Each run emits a JSON line with `status` (`healthy` | `warning` | `critical`), calculated metrics, and triggered check names. In continuous mode, lines are emitted on each poll. RPC endpoints are not printed.

## Offline replay verification
Use a local JSON file containing an array of block headers with hex quantities (`0x` prefix) for `number`, `timestamp`, `baseFeePerGas`, `gasUsed`, and `gasLimit`:

```sh
export SOLAR_SEPOLIA_RPC="unused-for-replay"
node src/monitor.mjs --single --replay-file ./headers.json --window 15 --base-fee-cap-gwei 35
```

## Limitations (cannot observe)
- Mempool contents, pending transaction inclusion, or transaction-level censorship.
- Validator/client internals, peer counts, or node health beyond RPC block header responses.
- Off-chain control-desk systems, solar tower hardware, or network conditions not reflected in Sepolia block headers.
- Reorg depth beyond the headers returned by the configured RPC.

## Configuration
See `config.example.json` for all settings (placeholders/documentation). Runtime endpoint comes from `SOLAR_SEPOLIA_RPC`; thresholds/cadence defaults are documented in config and applied by the monitor.
