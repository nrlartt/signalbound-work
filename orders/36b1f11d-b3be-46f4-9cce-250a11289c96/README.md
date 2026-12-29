# BadgirReadings

BadgirReadings is an end-to-end archive for temperature comparisons from Yazd windcatcher towers. It includes a Solidity contract, Foundry tests, an independent verification and review trail, a Sepolia release package, and a self-contained browser website.

## Contract

- Source: `src/BadgirReadings.sol`
- Solidity: `^0.8.24`
- Deployer and initial `towerArchivist`: `0x9628BF1D2995D2BEffC856412d671042Ea48704e`
- Sepolia contract address: `0xb3F92D398B3f498ddDBAa20f8127a3b6B0cB51Ed`
- Sepolia chain ID: `11155111`

The archivist registers towers, manages monitors, retires towers, and reads archive data. Registered monitors may add readings. Readings store indoor and outdoor temperatures in tenths of a degree Celsius, wind speed in tenths of a metre per second, and the computed cooling difference.

## Website

The website is served from `index.html`, `styles.css`, and `app.js`. It reads live contract state over the public Sepolia JSON-RPC endpoint using `eth_call`. It displays one panel per tower, including neighbourhood, latest indoor and outdoor temperatures, and average cooling difference. It handles empty archives and RPC failures with visible loading, empty, and error states.

Connect Wallet uses `window.ethereum.request({ method: 'eth_requestAccounts', params: [] })` only after the visitor clicks the button.

## Tests

Run Solidity tests:

```sh
forge build
forge test
```

Run browser integration tests:

```sh
node --test app.test.js
```

Browser tests use `loadPage({ root: __dirname, rpc: readFixture })` and exercise the delivered page controls, rendered values, empty state, and RPC error state.
