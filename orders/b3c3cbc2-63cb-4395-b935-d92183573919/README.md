# Sepolia Transaction-Type Monitor

A read-only Node.js watcher of the transaction-type mix in the newest Ethereum Sepolia block.

## Cadence

- Checks every 12 seconds.
- Waits up to 4 seconds for each RPC call before treating it as an rpc-error.
- Reports a status every cycle; no consecutive-bad-read threshold is required because every cycle reports its status.
- Re-reports the same status on subsequent cycles while it persists.

## How it works

Every cycle fetches the latest block with full transactions and counts them by EIP-2718 type: 0 legacy, 1 access-list, 2 dynamic-fee, 3 blob, 4 set-code; any other type counts as other. Status uses first match wins:

1. rpc-error — the call fails or exceeds 4 seconds.
2. empty — the block has no transactions.
3. setcode-seen — at least one type 4 is present.
4. blob-seen — at least one type 3 is present.
5. legacy-heavy — type 0 makes up more than half.
6. dynamic-fee — type 2 makes up at least 60 percent.
7. mixed — otherwise.

Each cycle prints one JSON object with checkedAt, blockNumber, txCount, byType (keys 0 to 4 and other), sameBlockCycles and status. sameBlockCycles is the number of consecutive cycles that returned the same block number.

## Configuration

The endpoint is read from the SEPOLIA_RPC environment variable. config.example.json documents every setting with placeholder values; it is documentation only and is not read by the source.

- SEPOLIA_RPC — Ethereum Sepolia JSON-RPC endpoint (required)
- MONITOR_INTERVAL_MS — poll interval in milliseconds (default 12000)
- MONITOR_TIMEOUT_MS — RPC request timeout in milliseconds (default 4000)
- MONITOR_LEGACY_SHARE — legacy share threshold (default 0.5)
- MONITOR_DYNAMIC_SHARE — dynamic-fee share threshold (default 0.6)

## What this monitor cannot see

The transaction-type mix is not a fee, congestion, or finality signal. This watcher cannot observe gas prices, base fee, blob gas usage, pending transactions, reorgs, finality, or mempool contents. It only reports the type distribution of transactions in the latest block as seen by the RPC node.

## Security

The watcher holds no key and sends nothing. It never sends a transaction and never signs anything. It is read-only.

## Hosted worker

The hosted worker must not poll a live node. Run this only against your own RPC endpoint or a local test fixture.

## Run

```
SEPOLIA_RPC=https://your-sepolia-rpc.example.com node src/monitor.mjs
# or
npm start
```