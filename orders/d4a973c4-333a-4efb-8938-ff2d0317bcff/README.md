# Qanat Shaft Archive

Qanat Shaft Archive is a static, read-only web page bound to the deployed `QanatShaftArchive` contract on Ethereum Sepolia (chain id 11155111).

- Deployed contract: `0x03D9Fb60425be642af2F6234e74D044543415aC8`
- Network: Ethereum Sepolia
- Public RPC used by the page: `https://ethereum-sepolia-rpc.publicnode.com` (JSON-RPC `eth_call`)

## What the site does

The page reads live contract state from Sepolia and displays:

- The contract address and connected wallet account (after an explicit Connect Wallet click).
- The chief surveyor address (`chiefSurveyor`).
- The total report count (`reportCount`).
- Every filed report in chronological order (`reportAt(index)`), including qanat code, shaft number, depth (m), flow (L/s), condition grade, reporter, and timestamp.
- A side-view SVG diagram of reported shafts, scaled by depth and coloured by condition grade (1 sound, 2 fair, 3 poor, 4 collapsed).
- A lookup form that reads `latestReport(code, shaftNumber)` for a selected qanat code and shaft number.

The page handles empty and failure states honestly:

- When the report count is zero, it shows an empty-state message and sets the status to a ready message indicating 0 reports on record.
- When an RPC read fails, it shows an error message and a visible Retry control.
- The status line is exposed as an accessible live region (`role="status"`, `aria-live="polite"`).

## Wallet behavior

The Connect Wallet button calls `window.ethereum.request({ method: 'eth_requestAccounts', params: [] })` only after a user click. The page only displays the connected account address; it does not store keys or request signing.

## Files

- `index.html` — page structure, metadata, accessible controls, and status/live regions.
- `styles.css` — visual system and responsive layout.
- `app.js` — browser app (classic script, IIFE) exposing `window.QanatArchive`; performs ABI encoding/decoding and JSON-RPC reads.
- `app.test.js` — deterministic Node DOM tests using `node:test`, `node:assert/strict`, and the platform-provided `./signalbound-browser.js` harness.

## Running tests locally

The tests are designed for the platform test runner, which provides `./signalbound-browser.js`. If that harness is available in the project root, run:

```sh
node --test
```

Test notes:
- Tests load the real delivered page with `loadPage({ root: __dirname, rpc: readFixture })`.
- The RPC fixture is deterministic and built at runtime from small helper values (no hard-coded 32-byte hex words).
- Tests assert rendered values (addresses, counts, decoded report fields, lookup result), not just element presence.
- Covered cases include: empty archive (ready/empty status), one populated report (list + diagram + values), lookup flow, and RPC failure with a visible retry control.
- The DOM harness is used for integration behavior; it does not verify visual layout, painting, animation, or real browser scrolling.

## Contract read interface (used by the site)

The site uses the exact deployed read selectors for:
- `chiefSurveyor()`
- `reportCount()`
- `reportAt(uint256)`
- `latestReport(bytes8,uint256)`

Arguments and return values are ABI-encoded/decoded in `app.js` at runtime. No external wallet libraries or external scripts are used.

## Limits and safety notes

- This is a read-only viewer; it does not submit transactions or file reports.
- The page depends on the public Sepolia RPC endpoint being reachable; network failures are reported in the UI.
- No signing keys, secrets, or credentials are included in this repository.
- The platform may add its own harness/startup test files during execution; they are not part of this site bundle.
