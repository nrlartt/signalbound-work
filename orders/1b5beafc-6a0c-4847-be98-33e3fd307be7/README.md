# SunshineRecordLedger Reader

Static reader page for the SunshineRecordLedger contract deployed on Ethereum Sepolia.

## Contract

- Network: Ethereum Sepolia (chain ID 11155111)
- Contract address: `0x42C7AA601eC0Cc1c5D8FB71536b95e3Da76de9b0`
- RPC endpoint: `https://ethereum-sepolia-rpc.publicnode.com`

The page reads live contract state through JSON-RPC `eth_call` using the selectors in `CONTRACT_READ_ABI_JSON`. It does not include private keys, wallet libraries, or external scripts.

## Page features

- Connect Wallet button using `window.ethereum.request({ method: 'eth_requestAccounts', params: [] })`
- Station selector populated from station IDs
- Daily sunshine hours rendered as an SVG bar chart
- Flagged readings shown in grey
- Loading, empty, and error states with a retry control
- Status updates written to the element with `role="status"` and `aria-live="polite"`

## Local development

Open `index.html` in a browser, or serve the directory with any static file server. The page requires network access to the public Sepolia RPC endpoint.

## Tests

Run the Node-based UI tests with:

```sh
node --test app.test.js
```

The tests use the supplied `signalbound-browser.js` harness and deterministic RPC fixtures.

## Foundry project

The Solidity contract and Foundry tests are in `src/` and `test/`. Build and test with:

```sh
forge build
forge test
```
