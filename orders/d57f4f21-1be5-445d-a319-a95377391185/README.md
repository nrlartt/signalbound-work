# Posta Sepolia Watchdog

Read-only monitor for Sepolia chain health. Never sends a transaction or holds a key.

## Endpoint
Supplied via environment variable `POSTA_SEPOLIA_RPC` (see config.example.json for documentation only). If both runtime sources are absent, fails with a configuration error.

## Cadence
Checks every 30 seconds; 1 bad read is reported as warn, alarm requires 2+ rule tags or 3 consecutive failed reads; re-alarms after 30s.

## Flags
--oneshot, --fixture-json <path>, --blocks <n>, --fee-limit-gwei <n>

## Alarm rules
1. inter-block gap > 25s
2. baseFeePerGas > fee limit (default 28 gwei)
3. 3+ consecutive blocks with gasUsed/gasLimit < 0.08
4. 3 consecutive failed reads

## Offline replay
--fixture-json replays header JSON (hex quantities with 0x prefix).

## Limitations
Cannot observe mempool, reorgs beyond 12 blocks, or off-chain infra.
