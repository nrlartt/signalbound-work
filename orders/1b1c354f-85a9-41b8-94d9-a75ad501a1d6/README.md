# WETH Sepolia Unwrap Indexer

Read-only Node.js CLI that summarizes `Withdrawal(address indexed src, uint256 wad)` logs for WETH on Sepolia.

- Contract: `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14` (Sepolia WETH)
- Chain: Sepolia (`chainId` 11155111), checked before scanning
- Event: `Withdrawal(address indexed src, uint256 wad)`
- Read only: never sends transactions, never holds keys, never writes onchain

## Requirements

- Node.js 22+
- Dependencies: `viem@2.57.16`

## Usage

The RPC endpoint is read from an environment variable or passed as an option. The source contains no RPC URL or credentials.

```sh
export SEPOLIA_RPC_URL="https://<your-sepolia-rpc>"
npm start -- --start 5000000 --end 5001000
```

Options:

- `--rpc <url>`: RPC endpoint (defaults to `SEPOLIA_RPC_URL` env var)
- `--start <block>`: first block to include (required)
- `--end <block>`: last block to include (required)
- `--snapshot <path>`: optional JSON snapshot file for restart cursor/state

Output is JSON written to stdout: one entry per source with `src`, `withdrawals`, and `totalWad` (decimal string), ordered from largest `totalWad` to smallest.

## Behavior

- Scans the requested range in fixed-size windows.
- If a window is rejected for being too large (for example, RPC range/response-size limit), it is split and retried until single-block requests either succeed or fail.
- Decodes logs with viem ABI decoding and groups by `src`.
- Counts withdrawals and sums `wad` values with `BigInt`.
- When `--snapshot` is used, writes records and the next cursor atomically after each completed window; on restart it resumes from the saved cursor.
- Dedupes logs by block/transaction/log index to avoid double-counting on restart or duplicate delivery.
- Unrecoverable RPC/decode failures stop the scan and leave the last committed snapshot recoverable.

## Tests

Deterministic offline tests use fixed literal fixtures, a fake RPC client, and temporary directories for snapshot files. No live network, wall clock, randomness, or external env vars are required.

```sh
npm test
```

Covered cases: decoding, empty range, grouping/summing, restart from snapshot, duplicate logs, partial failure (split/retry and unrecoverable error), and chain ID mismatch.

## What was not verified / limits

- Not verified against a live Sepolia RPC endpoint or real chain data in this step.
- The scan covers only the block range `[--start, --end]` that was requested. It does not discover withdrawals outside that range.
- No finality confirmation or reorg reconciliation is performed. If blocks are reorged, previously seen logs may no longer be canonical; dedupe only prevents double-counting of identical log IDs.
- A partial scan (for example, an RPC failure before completion) must not be treated as complete WETH unwrap history. Only ranges fully committed in the snapshot/output are known to have been processed.
- The tool reports observed `Withdrawal` events only; it does not prove total WETH supply changes, user balances, or offchain context.
- Log identity is based on block number, transaction hash, and log index as returned by the RPC; malformed/missing IDs could affect dedupe.
