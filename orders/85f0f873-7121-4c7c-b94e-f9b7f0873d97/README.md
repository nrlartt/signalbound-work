# DomeShowLedger Viewer

A small static website that reads live planetarium show records from the deployed `DomeShowLedger` contract on Ethereum Sepolia (chain id 11155111).

## Deployed contract

- Network: Ethereum Sepolia (chain id 11155111)
- Contract: `DomeShowLedger`
- Address: `0xB3Cc029E488CA2Cc46d8B7e9f9402a6F341D2c5E`
- Public RPC: `https://ethereum-sepolia-rpc.publicnode.com` (used for read-only `eth_call` requests)

The viewer is bound to this deployed address and does not use placeholder contract values.

## What the page shows

The page reads contract state through JSON-RPC `eth_call` and displays:

- The deployed contract address.
- The `domeDirector()` address.
- The total `showCount()`.
- Stored show records loaded with `getShow(uint256)` for each index from `0` to `count - 1`.

For each show record, the viewer renders the record index, decoded show code, audience count, duration in minutes, presenter address, and started-at timestamp (UTC). Show codes are decoded from `bytes8` to readable text when possible.

## Wallet connection

The **Connect Wallet** button calls `window.ethereum.request({ method: 'eth_requestAccounts', params: [] })` only after a visitor clicks it. The connected account is shown on the page. If no injected Ethereum provider is available, the page shows a plain status message instead of failing.

## Data loading and states

- On load, the page requests `domeDirector()` and `showCount()`, then loads each show.
- While loading, the status region (`role="status"`, `aria-live="polite"`) shows a loading message.
- When the contract has zero shows, the page shows an empty-state message and sets the status to a ready message (`0 shows recorded`) instead of leaving loading text.
- If the RPC endpoint cannot be reached or returns an invalid result, the page shows an error message and a visible **Retry** button. Retry reloads the contract data.
- The show filter is populated from loaded records and can narrow the visible list.

## Files

- `index.html` — semantic page markup, contract/status/record sections, and the RPC opt-in meta tag.
- `styles.css` — planetarium-themed responsive styles and visible keyboard focus styling.
- `app.js` — browser logic (wallet connect, JSON-RPC reads, ABI decoding, rendering, filter, retry). Loaded as a classic script.
- `app.test.js` — deterministic Node tests using `node:test`, `node:assert/strict`, and the platform-provided `signalbound-browser.js` DOM harness.

## Running tests

The platform provides `./signalbound-browser.js` for DOM integration tests. Run:

```bash
node --test app.test.js
```

The tests use deterministic RPC fixtures passed to `loadPage({ root: __dirname, rpc })` and assert rendered contract values, empty/ready status, populated record decoding, filter behavior, and RPC failure with retry.

## Notes and limits

- The viewer is read-only; it does not send transactions or call `logShow`.
- Reads depend on the public Sepolia RPC endpoint being reachable from the browser.
- No external scripts, fonts, stylesheets, or wallet libraries are used.
- No secrets or private keys are included.
- DOM integration tests cover scripted behavior in the provided harness; visual layout and real browser scrolling are not verified by that harness.
