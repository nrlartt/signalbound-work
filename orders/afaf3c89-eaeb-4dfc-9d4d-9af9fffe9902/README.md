# Sepolia Block Telemetry Monitor

Read-only Sepolia block-header observer for the Ny-Alesund Stratospheric Ozone Station control room. It inspects recent block telemetry only. It never sends a transaction and never holds a key.

## Configuration

The RPC endpoint is supplied by the `ARCTIC_SEPOLIA_RPC` environment variable. The source reads this value directly from `process.env.ARCTIC_SEPOLIA_RPC` (see `src/monitor.mjs`); `config.example.json` documents the setting and is not used as a runtime fallback. If `ARCTIC_SEPOLIA_RPC` is not set and replay mode is not used, the monitor fails with a configuration error.

All runtime settings are documented in `config.example.json` (placeholder values only):

- `ARCTIC_SEPOLIA_RPC` (required for live mode): Sepolia JSON-RPC endpoint environment variable.
- `MONITOR_DEPTH` (default `14`): rolling window size.
- `MONITOR_MAX_FEE_GWEI` (default `32`): base-fee alert threshold in gwei.
- `MONITOR_POLL_INTERVAL_MS` (default `30000`): polling cadence in milliseconds.
- `MONITOR_BAD_READS_TO_ALARM` (default `3`): consecutive bad reads required before raising a read-failure alarm.
- `MONITOR_REARM_AFTER_MS` (default `300000`): wait time before alarming again after a read-failure alarm.

## CLI

Run via:

```bash
ARCTIC_SEPOLIA_RPC=<your-endpoint> npm start -- --check-once
```

Options:

- `--check-once`: run one cycle and exit. Exit code `0` when the result is nominal or caution; exit code `2` when the result is alert.
- `--replay-json <file>`: replay a local fixture JSON array of blocks without network access.
- `--depth <n>`: rolling window size (default `14`, overridable).
- `--max-fee-gwei <n>`: base-fee threshold in gwei (default `32`).
- `--poll-interval-ms <n>`: polling cadence in milliseconds (default `30000`).

## Cadence and alarm policy

- Checks every `30000` ms (30 seconds) by default (`--poll-interval-ms` / `MONITOR_POLL_INTERVAL_MS`).
- Each cycle evaluates the most recent rolling window of `14` blocks by default (`--depth` / `MONITOR_DEPTH`).
- It takes `3` consecutive bad reads before raising a read-failure alarm (`MONITOR_BAD_READS_TO_ALARM`). A read error before that threshold is reported as a caution with `faults:["read-error"]` and an incremented `consecutiveBadReads` counter, but not as an alarm.
- After a read-failure alarm is raised, it waits `300000` ms (5 minutes) before alarming again (`MONITOR_REARM_AFTER_MS`).

A reader can distinguish a quiet market from a broken monitor: a quiet/healthy chain produces `level:"nominal"` with `faults:[]` and stable stats, while a broken monitor/read path produces `faults` containing `"read-error"` and increments `consecutiveBadReads` until the alarm policy triggers.

## Fault conditions (observable)

The monitor emits one JSON line per cycle with `level` (`"nominal" | "caution" | "alert"`), `faults` (active fault codes), and `stats` (window statistics). Faults it can raise:

1. `timestamp-gap`: adjacent block timestamps separated by more than 25 seconds.
2. `base-fee`: `baseFeePerGas` rising past `--max-fee-gwei` (default 32 gwei).
3. `sparse-blocks`: three or more consecutive blocks holding under 4 transactions each.
4. `read-error`: the RPC request, response parsing, or fixture read failed for a cycle (observable monitor read failure). Read-failure alarms follow the consecutive-bad-read policy above.

## Limits (cannot see)

This monitor cannot observe:

- Mempool contents or pending transactions not yet included in a block.
- Validator behavior, consensus health, or fork-choice details beyond observed block headers/transaction counts.
- Transaction omission reasons or censorship not visible in header/transaction-count data.
- Network issues outside the configured RPC endpoint's responses.
- Any chain other than the endpoint it is configured to read.

## Output and exit codes

Each cycle prints one JSON line to stdout, for example:

```json
{"level":"nominal","faults":[],"stats":{"blocks":14,"maxGapSeconds":12,"maxBaseFeeGwei":1.2,"maxSparseRun":0},"consecutiveBadReads":0}
```

Under `--check-once`, exit code `0` means nominal or caution (no alert) and exit code `2` means alert. Read errors are subject to the consecutive-bad-read alarm policy (default 3) before being raised as an alarm.
