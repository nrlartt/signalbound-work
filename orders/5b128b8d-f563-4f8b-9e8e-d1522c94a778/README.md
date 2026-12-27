# Wind Tunnel Run Ledger

Read-only web page for the deployed `WindTunnelRunLedger` contract on Ethereum Sepolia (chain 11155111).

## Deployed contract

- Contract: `WindTunnelRunLedger`
- Network: Ethereum Sepolia
- Chain ID: `11155111`
- Address: `0x1cfeA63521BEBb383E2694bc8d1329d17E4AAf62`
- RPC endpoint used by the page: `https://ethereum-sepolia-rpc.publicnode.com`

The page is bound to this deployed address and reads on-chain state with JSON-RPC `eth_call` requests. It does not send transactions.

## What the page shows

- The deployed contract address.
- The tunnel supervisor address read from `tunnelSupervisor()`.
- The total recorded run count read from `runCount()`.
- Latest run records decoded from `getRun(uint256)`, including model code, airspeed, angle of attack, drag coefficient, engineer address, and UTC timestamp.
- Model filtering through `runsForModel(bytes8)`, with a visible filter status and the option to refresh back to the latest ledger view.

The UI includes honest loading, ready/empty, and error states. When the ledger has no records, the status settles to a ready message and the empty-state panel is shown. RPC failures show an error message and the Refresh button can be used to retry.

## Wallet connection

The **Connect Wallet** button requests accounts with `window.ethereum.request({ method: 'eth_requestAccounts', params: [] })` only after a user click. The connected account is shown in the page. A wallet is not required to read ledger data.

## Run locally

This is a static, self-contained site (no package install, no external scripts).

1. Open `index.html` in a browser, or serve the folder with any static file server.
2. Allow the page to reach the public Sepolia RPC endpoint.
3. Use **Refresh ledger** to reload contract data.
4. Enter a model code (up to 8 ASCII characters, for example `MODEL001`) and select **Show model runs** to filter.

The HTML includes `<meta name="signalbound-rpc" content="sepolia-publicnode">` so the hosted preview/content policy can allow the configured public Sepolia RPC endpoint.

## Project files

- `index.html` — page structure, accessible labels, status regions, and script/style loading.
- `styles.css` — visual system, focus-visible styles, and responsive layout.
- `app.js` — wallet connect handler, JSON-RPC reads, ABI decoding, rendering, and UI events.
- `src/WindTunnelRunLedger.sol` — Solidity contract source.
- `test/WindTunnelRunLedger.t.sol` — Foundry tests for the contract.
- `foundry.toml` — Foundry configuration.
- `deploy.json` / `release.md` — deployment record and release notes.
- `review.md` / `findings.md` — independent review and verification notes.

## Notes and limits

- This README documents the delivered website integration step; it does not deploy contracts, verify contracts on-chain, or run Foundry/browser tests.
- The page reads public chain state only. It does not expose private keys, credentials, or transaction signing flows.
- Contract write actions are not provided by this read-only page; `recordRun` exists in the contract ABI but is not invoked by the UI.
