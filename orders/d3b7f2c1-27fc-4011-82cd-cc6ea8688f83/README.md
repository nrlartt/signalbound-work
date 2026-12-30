# Jacquard Card Archive Viewer

This repository contains a self-contained web viewer for the deployed `JacquardCardArchive` contract on Ethereum Sepolia (chain 11155111). The viewer is bound to the deployed contract address `0x7372B450b078Da2ddB3A38781e144405Fe4eb4de` and reads live contract state through public Sepolia JSON-RPC.

## What this delivery includes

- `index.html`: Accessible page structure with contract/wallet controls, a live status region, pattern selection, and a punched-card grid.
- `styles.css`: Responsive, keyboard-focus-visible styling for the archive viewer.
- `app.js`: Browser logic for wallet connection, JSON-RPC `eth_call` reads, ABI decoding, pattern/card rendering, loading/empty/error states, and retry handling.
- `app.test.js` (when included in the test stage): Deterministic Node DOM tests using the provided `signalbound-browser.js` harness and an RPC fixture.

## How the viewer works

- **Connect Wallet:** The "Connect Wallet" button calls `window.ethereum.request({ method: 'eth_requestAccounts', params: [] })` only after a user click. The connected account is shown in the UI. No wallet library is used.
- **Contract reads:** On load and refresh, the app reads `archiveCurator()` and `patternCount()` from the deployed contract using JSON-RPC `eth_call` to `https://ethereum-sepolia-rpc.publicnode.com`. It then loads pattern details and cards using the deployed ABI selectors.
- **Pattern display:** The selector lists discovered registered patterns. Selecting a pattern shows its code, title, hook count, sealed state, and card count.
- **Card display:** Each card is rendered as one row in weaving order. The 32-bit mask is shown as lifted/punched versus unpunched holes, with lifted-hook and mask values.
- **States:** The status element uses `role="status"` and `aria-live="polite"`. The UI shows loading, ready/empty, and error states. A visible Retry button appears after read failures.
- **Empty state:** If the archive has zero registered patterns, the page shows an empty-state message and sets status to `No patterns registered.` instead of leaving a loading message.

## RPC and ABI notes

- The page includes `<meta name="signalbound-rpc" content="sepolia-publicnode">` so the hosted environment can allow the public Sepolia RPC.
- Read calls use the exact selectors from the contract ABI for the deployed contract. The browser code does not implement keccak hashing.
- ABI words and call data are built at runtime from numeric/hex fragments; the source avoids embedding fixed 32-byte hex literals.
- Dynamic bytes/string decoding reads the ABI offset word, then reads the length at that offset, then decodes UTF-8 bytes starting after the length word.

## Running locally

Serve the folder with a static file server and open `index.html` in a browser. Example:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

Wallet connection requires a browser wallet that injects `window.ethereum`. Contract reads require access to the public Sepolia RPC endpoint.

## Tests

The deterministic DOM tests (when present as `app.test.js`) are intended to run with Node's built-in test runner and the platform-provided `signalbound-browser.js` harness:

```bash
node --test app.test.js
```

Tests should pass deterministic RPC fixtures into `loadPage({ root: __dirname, rpc: readFixture })`, assert rendered values (not just element presence), cover empty/loaded/error cases, and keep every assertion inside `test(...)`.

## Security and limits

- No private keys, mnemonics, or secrets are stored in this repository.
- The UI does not send transactions; it only connects a wallet on explicit user action and reads contract state.
- Pattern code discovery depends on available on-chain log data and RPC responses. If logs cannot be read, the UI reports the limitation and offers retry.
- This step provides the web viewer integration and documentation only. It does not include contract authoring, Foundry compilation/testing execution in this step, Sepolia deployment, independent verification/review artifacts, release packaging, or the final independent whole-delivery review.
