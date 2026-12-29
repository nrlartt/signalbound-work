# USDC Approval Indexer (Ethereum Sepolia)

Read-only Node.js indexer that scans `Approval(address indexed owner, address indexed spender, uint256 value)` events emitted by the USDC contract on Ethereum Sepolia and reports the latest nonzero allowance per owner/spender pair.

## What it does

- Reads the JSON-RPC endpoint from the `SEPOLIA_RPC_URL` environment variable (never hardcoded).
- Connects to Ethereum Sepolia (chain ID `11155111`) and checks the RPC chain ID before scanning.
- Scans the user-supplied block range in fixed windows.
- Retries failed RPC requests.
- Decodes Approval logs with `viem` (`parseAbiItem`, `decodeEventLog`).
- Keeps only the most recent allowance for each `(owner, spender)` pair (by block number, then log index).
- Prints a JSON array to standard output containing pairs whose latest allowance is nonzero, with fields: `owner`, `spender`, `allowance`, `blockNumber`.
- Handles allowance values as `BigInt` internally and emits decimal strings in JSON output.
- Persists a cursor/snapshot (`nextBlock` and processed records) atomically to a JSON file so a restart can resume without re-scanning committed ranges.
- Read only: it never sends transactions, never holds keys, and never writes to the chain.

## Requirements

- Node.js 22+
- npm

## Install

```sh
npm install
```

## Run

```sh
export SEPOLIA_RPC_URL="<your-sepolia-json-rpc-url>"
npm start -- <startBlock> <endBlock> [cursorPath]
```

Example:

```sh
export SEPOLIA_RPC_URL="<your-sepolia-json-rpc-url>"
node src/indexer.mjs 5000000 5001000 ./cursor.json
```

Arguments:

- `startBlock` (required): first block to scan (inclusive).
- `endBlock` (required): last block to scan (inclusive).
- `cursorPath` (optional): JSON snapshot file path. Defaults to `./cursor.json`.

## Output

The command writes a JSON array to stdout, for example:

```json
[
  {
    "owner": "0x...",
    "spender": "0x...",
    "allowance": "1000000",
    "blockNumber": "5123456"
  }
]
```

Only pairs whose latest observed allowance is nonzero are included.

## Tests

Offline, deterministic tests (no live network, no wall-clock/random values, temp directory for written files):

```sh
npm test
```

The tests use fixed literal fixtures encoded with `viem` and a mocked RPC client. They cover:

- Approval log decoding
- Empty ranges (cursor advances)
- Restart from a saved cursor
- Duplicate logs (latest allowance wins)
- Partial RPC failures (retry succeeds; failed range does not advance cursor)

## What was not verified / limitations

- **Not run against a live Sepolia RPC.** The shipped tests are offline and use a mocked RPC client; real endpoint behavior, rate limits, and provider-specific log pagination were not verified.
- **Block range is only what the user supplies.** The indexer scans `[startBlock, endBlock]` (or resumes from the saved cursor up to `endBlock`). It does not discover events outside that range.
- **Only USDC Approval events on Sepolia are indexed.** It does not index other events, other contracts, other chains, or historical state outside Approval logs.
- **Reorg handling is limited.** The indexer does not confirm finality or re-scan for chain reorganizations. It persists state atomically and does not advance past ranges that fail to fetch or decode, but a deep reorg inside an already-committed range is not detected.
- **Snapshot is local and minimal.** The cursor JSON is a local resume aid, not a durable database. It stores processed records and the next block to scan; it is not a complete audit log.
- **Partial scan is not a complete allowance ledger.** A reader must not conclude that an owner/spender pair has no allowance, or that the output is complete, unless the scanned range covers every relevant Approval event and the RPC data was complete and canonical.
- **RPC trust boundary.** Results depend on the RPC endpoint supplied via `SEPOLIA_RPC_URL`. A faulty or malicious RPC can omit, reorder, or falsify data; this tool does not independently verify chain data.
