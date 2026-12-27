# Ston-Mali Peljesac Treasury Indexer

Read-only Node.js indexer for Sepolia WETH9 `Transfer` events.

## Environment

- `RPC_URL` (or `SEPOLIA_RPC_URL`): JSON-RPC endpoint. Required unless `--mock-logs` is used.

## Usage

```sh
node src/cli.mjs --max-block 12423910 --step 1000
node src/cli.mjs --mock-logs logs.json
```

## Limitations

- Covers only blocks 12423900..max-block; logs outside are not included.
- Per-account totals are not full token balances.
- Reorgs below committed cursor are not detected.
- Not verified against live Sepolia RPC.
