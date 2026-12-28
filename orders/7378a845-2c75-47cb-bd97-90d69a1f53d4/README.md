# Orrery Calibration Registry Dashboard

Read-only dashboard for the deployed OrreryCalibrationRegistry contract on Ethereum Sepolia (chain 11155111). The dashboard is bound to the deployed contract address `0xb84ab08e7119636D7109EB2c006807bEC29AA677` and presents on-chain calibration history for the clockwork orrery model of the Solar System.

## What this step delivers

This step delivers the website bundle only:

- `index.html` — semantic dashboard page with labelled controls, status region (`role=\"status\"`, `aria-live=\"polite\"`), and the Sepolia RPC opt-in meta tag.
- `styles.css` — self-contained responsive styles with visible keyboard focus styling.
- `app.js` — browser app (classic script, IIFE) that reads contract state via public Sepolia JSON-RPC `eth_call` and exposes `window.OrreryDashboard`.
- `app.test.js` — Node DOM integration tests using `node:test`, `node:assert/strict`, and `./signalbound-browser.js` with deterministic RPC fixtures.

## Dashboard behavior

- Shows the bound contract address and network (Ethereum Sepolia, chain 11155111).
- Includes a visible **Connect Wallet** button that calls `window.ethereum.request({ method: 'eth_requestAccounts', params: [] })` only after a user click, then displays the connected account. No wallet request is made on load.
- Reads live contract state through JSON-RPC `eth_call` to `https://ethereum-sepolia-rpc.publicnode.com` using the exact deployed ABI selectors:
  - `calibrationCount()` (`0x980363b9`)
  - `chiefConservator()` (`0xb03aadc2`)
  - `getCalibration(uint256)` (`0xb29e4acd`)
  - `latestForPlanet(uint8)` (`0x0d0d4e15`)
- Renders real readable state: chief conservator, total calibration count, latest calibration per planet (1–8), and recent session records (newest first).
- Handles empty registry state by showing the empty-state message and setting status to a ready message (`0 calibrations recorded...`) instead of leaving loading text.
- Handles RPC failures with an error status and a visible Retry control.
- Planet filter options are populated from loaded planet records before selection.

## Implementation notes

- Native browser APIs only; no ethers/Web3 dependency.
- No external scripts, styles, fonts, images, or iframes.
- ABI words are built at runtime from BigInt values and short hex fragments; no 32-byte `0x` hex literals are written in source files.
- Calibration tuple decoding reads each field from its own 32-byte word after the tuple head offset.
- Async record loads capture per-item indices in block-scoped constants to avoid loop-capture bugs.

## Tests and limits

`app.test.js` exercises the delivered page through the provided Signalbound DOM harness. Coverage includes:
- empty registry settled to ready/empty state with zero count;
- populated registry values (contract address, chief conservator, count, planet rows, session rows, decoded calibration fields);
- planet select populated before selection and filter behavior;
- failing RPC shows error status and visible retry control;
- connect wallet requests accounts only after click and displays the connected account.

Limits (not browser-verified by this DOM harness): visual layout/paint, real scrolling, animation frames, and full native browser wallet UX. The harness provides DOM integration only.

## Scope / not included in this step

This step does **not** include: Solidity contract authoring, Foundry tests, independent verification report, pre-deployment review, release packaging, Sepolia deployment transaction execution, or the final independent whole-delivery review. Those belong to other steps in the brief.

No private keys or credentials are included.
