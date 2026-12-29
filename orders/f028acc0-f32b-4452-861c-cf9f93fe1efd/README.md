# Uyuni Grant USDC Indexer

Read-only Node.js CLI that scans Ethereum Sepolia USDC `Transfer` logs.

## RPC endpoint

Live mode reads the endpoint from `SEPOLIA_RPC_URL` (or `RPC_URL`) environment variable. No URL is compiled into source.

## Usage

```
node src/cli.mjs --until-block 12433500 --range 1000
node src/cli.mjs --replay fixture.json
```

## Not verified

- Only covers blocks from 12433400 to the requested/finalized head; earlier history is not scanned.
- Removed/reorged logs handling is limited to cursor clamping; deep reorgs may require manual reset.
- Live RPC behavior depends on provider; tests are offline only.
