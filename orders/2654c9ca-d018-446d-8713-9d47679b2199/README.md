# Tide Mill Sluice Log

A read-only web page for the deployed `TideMillSluiceLog` contract on Ethereum Sepolia (chain 11155111). It shows the live on-chain record of coastal tide mill sluice operations: total operation count, mill keeper, per-sluice counts (sluices 1-4), and the latest operations with a sluice filter.

## Deployed contract

- Contract: `TideMillSluiceLog`
- Address: `0x140f111923d17C06F799e1FCBD5Ef11b396CDa04`
- Network: Ethereum Sepolia (chain 11155111)
- Read RPC: `https://ethereum-sepolia-rpc.publicnode.com` (JSON-RPC `eth_call` over HTTPS)

The page reads contract state using the ABI selectors defined in `app.js` (no keccak implementation, no external wallet libraries). `index.html` includes the `signalbound-rpc` meta tag required for the hosted Sepolia RPC policy.

## What the page does

- On load, fetches and renders live contract state: contract address, mill keeper, total operation count, per-sluice operation counts, and operation rows.
- Operation rows show sluice, operation code/label (1 Filling, 2 Holding, 3 Milling), pond level (cm), tide level (cm), keeper address, and recorded time.
- The sluice filter (`All sluices` or sluice 1-4) updates the displayed operations.
- `Refresh data` retries the on-chain reads.
- `Connect Wallet` calls the injected EIP-1193 provider (`eth_requestAccounts`) only after a user click and displays the connected account or a friendly unavailable/error message.
- Async read status is written to the `#status` element (role `status`, `aria-live="polite"`). On success with zero operations it shows a ready empty message; on RPC failure it shows a friendly error and keeps the retry control visible.

## Files

- `index.html` - semantic page structure, accessible controls, and live status region.
- `styles.css` - responsive visual styling.
- `app.js` - browser logic (config, ABI selectors, RPC calls, ABI decoding, rendering, wallet connect). Exposes `window.TideMillApp` for tests.
- `app.test.js` - Node DOM integration tests using `node:test`, `node:assert/strict`, and `./signalbound-browser.js` with deterministic RPC fixtures.

## Running tests

```sh
node --test
```

Tests load the delivered page with `loadPage({ root: __dirname, rpc: rpcFixture })`, provide deterministic `eth_call` results built at runtime from ABI words, and assert rendered values (address, keeper, counts, operation rows, filter behavior, empty ready state, and RPC error with retry).

## Notes and limits

- Read-only integration: no transactions are sent and no contract state is changed by this site.
- No private keys, mnemonics, or credentials are included.
- The browser bundle uses native `fetch`/`window.ethereum.request` only; no external scripts, packages, or CDN assets.
- This step delivers the website integration against the deployed address. It does not include contract deployment, Foundry verification artifacts, release/signing steps, or the final independent whole-delivery review.
