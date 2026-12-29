# OrganTuningJournal

A blockchain journal for recording pipe organ tuning sessions, deployed on Ethereum Sepolia.

## Contract

- Address: `0x94C9dc3f52B9C4e57a778369FeFc69f659b1b66f`
- Network: Ethereum Sepolia (chain ID 11155111)
- Deployer / masterBuilder: `0x9628BF1D2995D2BEffC856412d671042Ea48704e`

## Website

A static, offline-capable page (`index.html`) reads live state from the contract via Sepolia JSON-RPC `eth_call`. Open `index.html` in a browser (or serve the directory) to view sessions, pipe measurements, and a piano-style keyboard coloured by final deviation.

- Connect a wallet with the **Connect Wallet** button.
- Session count and session details are read directly from the deployed contract.
- Loading, empty, and error states are shown in the status region.

## Build & Test (Foundry)

```
forge build
forge test
```

## Files

- `src/OrganTuningJournal.sol` — contract source
- `test/OrganTuningJournal.t.sol` — Foundry tests
- `index.html`, `styles.css`, `app.js` — static website
- `findings.md`, `review.md`, `release.md`, `deploy.json` — verification and release artifacts
