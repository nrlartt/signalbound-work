# Ouarzazate Heliostat Solar Tower - Liquidity Archiver

Read-only Node 22+ CLI that archives Uniswap v4 PoolManager `ModifyLiquidity` events on Ethereum Sepolia.

## Usage

```bash
LIQ_RPC_URL=https://<your-sepolia-rpc> node src/index.mjs --to-block 12410000 --out ./out
```

## Environment

- `LIQ_RPC_URL` (required): JSON-RPC endpoint. The endpoint is read from this environment variable at runtime and is never written into source files.

## Behavior

- Start block: `12409000`.
- Contract (PoolManager): `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
- Chain ID verified before scanning: `11155111` (Sepolia).
- Default upper bound: finalized block number (`--to-block <n>` overrides).
- Scans in bounded windows of at most `2000` blocks per `eth_getLogs` request.
- If an RPC rejects a window as too large, the window is halved and retried; scanning stops with an error if a one-block window is rejected.
- Transient RPC failures are retried up to 3 times with increasing positive backoff (250ms base delay multiplied by attempt number).
- Event indexed: `ModifyLiquidity(bytes32 indexed id, address indexed sender, int24 tickLower, int24 tickUpper, int256 liquidityDelta, bytes32 salt)`.
- Outputs written to the output directory (`--out`, default `./out`):
  - `liquidity.ndjson`: line-delimited JSON records (`blockNumber`, `txHash`, `logIndex`, `poolId`, `sender`, `tickLower`, `tickUpper`, `liquidityDelta`, `isAdd`).
  - `pool-tallies.json`: per-pool add/remove tallies.
  - `top-providers.json`: top 20 most active liquidity providers by event count.

## Read-only safety

This tool is read-only. It never sends transactions, never holds private keys, and never writes to the chain. It only performs JSON-RPC reads (`eth_chainId`, `eth_blockNumber`, `eth_getLogs`) via the configured endpoint.

## Tests

```bash
npm test
```

Tests are deterministic and offline. They use fixed literal ABI-encoded fixtures, injected stub clients, and temporary directories for any file I/O. The suite covers decoding, empty ranges, restart from cursor, duplicate log dedupe, and transient/partial RPC failures including window halving.

## Not verified / limits

- Live Sepolia RPC behavior, provider-specific rate limits, and real finalized-head semantics were not exercised; tests use offline fixtures only.
- Reorg handling is not implemented. A partial scan can miss or later-conflict events if the chain reorganizes within the scanned range.
- The scan covers only `ModifyLiquidity` events for the configured PoolManager from block `12409000` through the requested/finalized upper bound. It does not index other Uniswap v4 events, other contracts, or blocks outside that range.
- Results are observational only. A partial scan, RPC outage, or missed range must not be interpreted as complete liquidity history or as proof of absence of activity.
- No generated output files are committed by this project; outputs are created only when a user runs the CLI.
