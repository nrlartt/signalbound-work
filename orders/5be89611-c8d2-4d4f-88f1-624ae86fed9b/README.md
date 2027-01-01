# Vault Event Indexer (Sepolia)

Read-only Node.js 22+ indexer that scans Ethereum Sepolia JSON-RPC logs for a configurable vault contract and prints a deterministic JSON snapshot to stdout.

## What it does

- Reads `RPC_URL`, `CONTRACT_ADDRESS`, `FROM_BLOCK`, and `TO_BLOCK` from environment variables (never hardcoded). The code includes a literal `process.env.RPC_URL` reference (`const endpoint = process.env.RPC_URL;`) and validates missing env vars before creating an RPC client.
- Checks the RPC chain ID is Sepolia (`11155111`) before scanning.
- Follows only the two configured events: `Deposited(address,uint256)` and `Withdrawn(address,uint256)`.
- Scans bounded block ranges in chunks, applies logs in order, deduplicates by `transactionHash + logIndex`, and computes per-address net deposits and event counts.
- Persists a JSON snapshot atomically (`snapshot.json` by default, or `SNAPSHOT_PATH`) containing the next cursor and processed records so a restart can continue from the last fully committed range.
- Sends no transactions, holds no keys, and writes nothing on-chain.

## Run

```bash
npm install
RPC_URL=... CONTRACT_ADDRESS=0x... FROM_BLOCK=0 TO_BLOCK=1000 npm start
```

The command prints a deterministic JSON snapshot with `nextBlock` and per-address records (`address`, `netDeposits`, `deposits`, `withdrawals`).

## Tests

Offline deterministic tests use Node's native test runner and mocked JSON-RPC payloads (no live network, no wall clock, no random values). Tests write snapshots only to temporary directories.

```bash
npm test
```

Covered cases: log decoding, block-range chunk pagination, txHash+logIndex deduplication, restart from committed cursor, partial RPC failure/recovery, empty-range cursor advance, missing-env validation, and supplied-env config selection for `RPC_URL`.

## Not verified / limits

- **Not verified:** live Sepolia RPC behavior, real contract deployment/address correctness, network latency, provider-specific log limits, and any on-chain state beyond the requested event logs.
- **Block range covered:** only the inclusive range `[FROM_BLOCK, TO_BLOCK]` passed in env vars (or, on restart, from the saved `nextBlock` cursor up to `TO_BLOCK`). Blocks outside that range are not scanned.
- **What it skips:** events other than `Deposited(address,uint256)` and `Withdrawn(address,uint256)`, internal transactions, token transfers, contract storage/state, and any logs outside the configured address/range.
- **Partial scan warning:** a partial scan or failed run is not a complete vault history. Readers must not conclude total deposits, total withdrawals, current balances, user solvency, or contract safety from a partial snapshot; only the last fully committed range in the snapshot is known to have been processed.
- **Reorgs/finality:** this read-only scanner does not implement chain reorg detection beyond deduplication and committed-cursor persistence. For finality-sensitive use, rerun against a sufficiently confirmed `TO_BLOCK`.
