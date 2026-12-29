# WETH9 Sepolia Withdrawal Indexer

Read-only Node.js 22 command-line tool that tallies WETH9 `Withdrawal(address indexed src, uint256 wad)` events on Sepolia for `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14` (WETH9). It is intended as a treasury side tool for an irrigation cooperative. It never sends transactions, never holds keys, and never writes to the chain.

## Requirements

- Node.js 22+
- A Sepolia JSON-RPC endpoint provided via environment variable

## Environment

The RPC endpoint is read from `SEPOLIA_RPC_URL`. The source never contains an RPC URL, block explorer key, or credential.

```sh
export SEPOLIA_RPC_URL="https://your-sepolia-rpc.example"
```

## Install

```sh
npm install
```

## Usage

Scan from the default start block to the finalized block (default), using 300-block buckets:

```sh
SEPOLIA_RPC_URL="https://your-sepolia-rpc.example" npm start -- --from 12434000 --bucket 300
```

Scan an explicit range and print JSON:

```sh
SEPOLIA_RPC_URL="https://your-sepolia-rpc.example" npm start -- --from 12434000 --to 12435000 --bucket 300 --json
```

Write a JSON snapshot (records + next cursor) atomically:

```sh
SEPOLIA_RPC_URL="https://your-sepolia-rpc.example" npm start -- --from 12434000 --to 12435000 --snapshot ./snapshot.json
```

Options:

- `--from <block>`: start block (default `12434000`).
- `--to <block>`: end block (default `finalized` block resolved from the RPC at scan time).
- `--bucket <blocks>`: bucket size in blocks (default `300`).
- `--page-size <blocks>`: log query page size (default `500`, clamped to a maximum of `500`).
- `--json`: print JSON instead of a text table.
- `--snapshot <path>`: write an atomic JSON snapshot.

## Output

Per bucket (by `blockStart = floor(blockNumber / bucket) * bucket`) the report includes:

- `count`: number of Withdrawal logs
- `totalWei`: sum of `wad` (BigInt, decimal string in JSON)
- `medianWei`: median `wad` (integer median; for even counts the average of the two middle values, integer division)
- `largestWithdrawer`: address with the largest total withdrawn in the bucket
- `largestWithdrawerTotalWei`: that address's total

## Tests

Deterministic offline tests (no live network, no wall clock/randomness, temp directory for file writes):

```sh
npm test
```

The tests inject a stub RPC client and fixed literal fixtures. They cover decoding, empty ranges, restart/duplicate-log handling, partial RPC failures (page halving), finalized-default `--to` resolution (F1), and `--page-size` clamping to 500 (F2).

## What was not verified / limits

- No live Sepolia RPC was executed in tests; real provider behavior, rate limits, and historical log availability were not verified.
- The scan covers only the requested block range (`--from` to `--to`, defaulting to the finalized block at runtime). It does not prove complete historical coverage outside that range.
- Logs are deduped by transaction hash + log index within a scan; reorg handling beyond scanning the finalized/default range and deduping observed logs is not verified.
- If the RPC reports an unexpected chain ID (not Sepolia 11155111), the scan fails.
- On provider errors the page size is halved down to 1 block; if a single-block request fails, the scan fails and does not advance past the failed range.
- Median uses integer arithmetic; for an even number of values it reports the floor of the mean of the two middle values.
- Snapshot writing is atomic (temp file + rename), but resume-from-snapshot is not implemented as a CLI mode; the snapshot is an observed-output record.

A partial scan must not be read as complete WETH9 unwrapping history.
