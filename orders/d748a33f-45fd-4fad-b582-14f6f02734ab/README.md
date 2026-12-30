# HoffmannCycleLedger

A continuous Hoffmann kiln chamber firing-cycle ledger on Ethereum Sepolia.

## Contract

- Address: `0x2173D44A8Fa115fd7ea01050E9cF4472Bf39BD61`
- Network: Ethereum Sepolia (chain ID 11155111)
- Solidity 0.8.24, 16 chambers, fixed Empty -> Loaded -> Firing -> Cooling -> Empty sequence.

## Website

Open `index.html` in a browser. It reads live state from Sepolia via public JSON-RPC `eth_call` and renders the sixteen chambers as an oval coloured by stage, with totals and a legend.

- `index.html` - page structure and contract address.
- `styles.css` - visual system and responsive layout.
- `app.js` - wallet connection, JSON-RPC reads, chamber rendering.

## Build & Test (contract)

```
forge build
forge test
```
