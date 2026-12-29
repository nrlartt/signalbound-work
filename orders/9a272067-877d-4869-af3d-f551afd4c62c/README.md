# FloatProfileRegistry Viewer

A static web viewer for the `FloatProfileRegistry` contract deployed on Ethereum Sepolia. It reads archived Argo float profile summaries from the chain and presents them as a filterable table and a temperature-versus-pressure chart.

## Deployed contract

- Network: Ethereum Sepolia (chain ID 11155111)
- Contract: `0xa9ffD1BABd652cBB8a2fBa0646C4A06D8e64C6E0`
- Public RPC: `https://ethereum-sepolia-rpc.publicnode.com` (JSON-RPC `eth_call`, read-only)

The page includes the required `signalbound-rpc` meta tag so the hosted environment allows requests to the configured Sepolia public RPC.

## What the page shows

- The deployed contract address, float coordinator address, and total archived profile count (read from contract state).
- A profile table with global index, float ID, cycle, pressure (dbar), temperature (°C, from hundredths), salinity (PSU, from hundredths), and submitter address.
- A filter by float identifier, populated from the loaded profile records.
- A temperature-versus-pressure chart where pressure increases downward.
- Distinct loading, ready/empty, and error states. A failed RPC read shows an error message and a visible Retry button.
- An optional Connect Wallet button that calls the injected provider (`eth_requestAccounts`) only after a user click and displays the connected account. Wallet connection is not required to view data.

## Files

- `index.html` — page structure, accessible labels, status region, and script/style loading.
- `styles.css` — visual styling and responsive layout.
- `app.js` — RPC reads, ABI decoding, rendering, filter/chart behavior, and wallet connection.
- `app.test.js` — DOM/integration tests for the delivered page (run by the platform test executor).
- `README.md` — this document.

## Local use

Serve the folder with any static file server and open `index.html` in a browser. The viewer uses browser `fetch` for JSON-RPC reads and `window.ethereum` only for the optional wallet connect. No private keys are requested, stored, or embedded.

## Notes and limits

- This is a read-only viewer. It does not submit profiles or manage operators.
- Contract reads use the exact function selectors from the deployed ABI; no selector hashing library is used.
- The Solidity contract, Foundry tests, deployment, and independent reviews were handled in earlier delivery steps. This package does not include a final whole-delivery review.
