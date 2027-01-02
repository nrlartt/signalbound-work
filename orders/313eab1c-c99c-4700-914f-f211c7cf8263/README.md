# SignalGuestbook

Minimal onchain guestbook for Ethereum Sepolia.

## Build and test

```sh
forge build
forge test
```

## Contract

`src/SignalGuestbook.sol` exposes `postNote(string calldata message)`, `noteCount`, and `lastNote(address)`.

The contract is deployed at `0x2473544D4BC0A28e2c0b9a639178f776197dCc9a` on Ethereum Sepolia (chain ID 11155111).

## Website

`index.html`, `styles.css`, and `app.js` form a static single-page interface. It connects a wallet only after the visitor clicks Connect Wallet, reads `noteCount` and `lastNote` through public Sepolia JSON-RPC `eth_call`, and shows loading, empty, error, and retry states.

## Tests

Browser behavior is covered by CommonJS tests using `node:test`, `node:assert/strict`, and `./signalbound-browser.js`.
