# Damside Beaver Workshop

A static, beaver-themed workshop site with a playable Dobutsu Shogi board and honest Sepolia testnet tools. The site uses river colors (deep blue #0B3040, cedar #854D0E, light wood #F5E6CC, moss #D9EAD3, paper #FFFDF7, ink #17252A) and keeps text contrast at 4.5:1 or better.

This is a standalone static website (HTML, CSS, JavaScript). It does not deploy smart contracts, mint tokens, custody funds, or change any onchain state by itself. Wallet transactions are only sent when you explicitly review and confirm them in your own wallet.

## Files

- `index.html` — Landing page with beaver dam/lodge SVG art, workshop navigation cards, and wallet/network status.
- `board.html` — Dobutsu Shogi game page (3 columns x 4 rows SVG board), captured pieces, move history, and saved results.
- `swap.html` — Independent two-provider Sepolia quote comparison for swapping ETH to USDC, with review, calldata inspection, and receipt polling.
- `bridge.html` — Sepolia ETH bridge to Lightlink Pegasus Testnet via L1StandardBridge, with balance checks, review, and receipt polling.
- `notes.html` — Dobutsu piece movement illustrations, beaver dam/lodge notes, and contract/endpoint reference with copy controls.
- `css/damside.css` — Shared river-themed styles, responsive layout (collapses to one column under 400px), and visible keyboard focus styles.
- `app.js` — Shared `window.Damside` namespace (IIFE): navigation toggle, EIP-6963/wallet discovery, connect/disconnect, Sepolia switching, balances, RPC helper with 8-second timeout, storage helpers, toast/status helpers, transaction review modal, receipt polling, and copy helpers.
- `js/dobutsu.js` — `window.DamsideDobutsu` (IIFE): Dobutsu Shogi rules, board rendering, legal moves, drops, promotion, capture-to-hand, undo/restart, move history, saved results, and minimax computer move (depth 3 with time cap).
- `js/swap.js` — `window.DamsideSwap` (IIFE): paired quote comparison, disagreement/block checks, review, send, and local swap history.
- `js/bridge.js` — `window.DamsideBridge` (IIFE): bridge review/send, Lightlink balance read, add-Lightlink wallet action, and local bridge history.
- `README.md` — This file.

No frameworks, hosted fonts, CDNs, external scripts, inline scripts, inline handlers, or test files are included. Scripts are classic IIFEs loaded with ordinary `<script src="...">` tags (`app.js` on all pages, plus the page-specific script where needed).

## How to run locally

Because this is a static site, serve the folder over HTTP (do not rely on `file://` for wallet/RPC behavior).

1. Open a terminal in the project folder.
2. Start a simple static server, for example:
   - `python3 -m http.server 8000`
   - or `npx serve .` (if you already have a local static server tool installed)
3. Open `http://localhost:8000/index.html` in a browser.

You can visit the Board page without a wallet. Swap and Bridge sending/signing actions require an injected EIP-1193 wallet.

## Pages and controls

### Shared (all pages)
- **Menu** — Toggles primary navigation on small screens.
- **Connect wallet** — Discovers wallets via EIP-6963, then `window.ethereum`; connects with `eth_requestAccounts`.
- **Disconnect** — Clears local connected state in the UI (does not revoke wallet permissions).
- **Sepolia** — Switches wallet to Sepolia (`0xaa36a7`) using `wallet_switchEthereumChain`; adds the chain with `wallet_addEthereumChain` if unknown (4902).
- **Wallet panel** — Shows account, chain, ETH balance, and USDC balance. Updates on account/chain changes.
- **Status region** — Polite live status (`role="status"` / `aria-live="polite"`) for loading, ready, success, and error messages.
- **Copy buttons** (where shown) — Copy addresses/endpoints/hashes; uses clipboard API with a `document.execCommand('copy')` textarea fallback.

### Home (`index.html`)
- Read the beaver dam/lodge overview and use navigation cards to open Board, Swap, Bridge, or Notes.
- No wallet required.

### Board (`board.html`)
Dobutsu Shogi rules implemented:
- Board: 3 columns x 4 rows. Bottom moves first.
- Starting pieces: both sides have Elephant, Lion, Giraffe on the back row (left to right) and a Chick directly in front of the Lion.
- Moves (one square): Lion any 8 directions; Giraffe orthogonal 4; Elephant diagonal 4; Chick straight forward only; Hen any direction except the two diagonal-backward directions.
- Promotion: a Chick moving onto the opponent's back row promotes to Hen. A Chick dropped on the far row remains a Chick.
- Capture: captured piece goes to the capturer's hand; a captured Hen reverts to a Chick.
- Drops: a player may drop a hand piece onto any empty square instead of moving.
- Win: capture the opposing Lion. Moving your Lion onto the opponent's back row wins immediately unless the opponent can capture it next turn; if capturable, the capturer wins, otherwise the Lion owner wins after the opponent's turn.
- Draw: same position, hands, and player recur for a third time.
- No legal move: player loses.

Controls:
- **Restart** — Starts a fresh local game.
- **Undo** — Undoes the last move.
- **Computer move** — Plays a computer move for the computer side using minimax to depth 3 with a time cap.
- **Board squares/pieces** — Click/select pieces and legal targets (event-delegated controls). Legal moves are shown.
- **Captured pieces / Move history / Saved results** — Visible game state panels. Saved results are stored locally when storage is available.

### Swap (`swap.html`)
Independent two-provider quote check for swapping Sepolia ETH to USDC (exact input).

Inputs:
- **ETH amount** — 0.0001 to balance minus 0.002 ETH.
- **Slippage (bps)** — 0 to 500 (default 50).
- **Max provider disagreement (bps)** — 0 to 200 (default 30).

Controls:
- **Compare providers** — Requests quotes simultaneously from PublicNode and ethpandaops Sepolia RPCs. Confirms both report chain ID 11155111, records latest block numbers, blocks if block numbers differ by more than 3, blocks if either provider fails, computes disagreement as absolute difference x 10000 / higher quote, and blocks when above the selected maximum. Sets `amountOutMinimum` from the lower quote: `lower * (10000 - slippageBps) / 10000`. Shows both quotes/blocks in an SVG paired-bar chart.
- **Review swap** — Shows a transaction review with expandable calldata before any wallet prompt.
- **Send swap** — Repeats the paired check before sending. If the new lower quote is below the reviewed `amountOutMinimum` or any check fails, it stops and requires a new review. Sends entered ETH as `value` to SwapRouter02 `exactInputSingle`.
- Editing inputs clears the current comparison/review.

Contracts (Sepolia):
- WETH: `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14` (18 decimals)
- USDC: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` (6 decimals)
- QuoterV2: `0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3` (`quoteExactInputSingle`, selector `0xc6a5026a`, params: WETH, USDC, amountIn, 3000, 0)
- SwapRouter02: `0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E` (`exactInputSingle`, selector `0x04e45aaf`, params: WETH, USDC, 3000, connected recipient, amountIn, amountOutMinimum, 0)

### Bridge (`bridge.html`)
Sends Sepolia ETH to Lightlink Pegasus Testnet (chain 1891 / `0x763`, RPC `https://replicator.pegasus.lightlink.io/rpc/v1`). The sender receives ETH on Lightlink at the same address.

Controls:
- **ETH amount** — 0.0001 ETH through balance less 0.002 ETH reserve.
- **Review bridge** — Shows transaction review and expandable calldata before wallet prompt.
- **Send bridge** — Rechecks amount/balance/review state, then sends the bridge transaction on Sepolia.
- **Refresh balances** — Reloads Sepolia and Lightlink balances.
- **Add Lightlink Pegasus to wallet** — Adds Lightlink Pegasus Testnet via `wallet_addEthereumChain`.
- Editing amount clears the current review.

Bridge contract (Sepolia):
- L1StandardBridge: `0xc7206C8d1F5558a7C899A427bf26AfA377Ad0afA`
- Call: `bridgeETH(uint32 _minGasLimit, bytes _extraData)` selector `0x09fc8843`, with `minGasLimit=200000` and empty extra data (`0x`).

The page displays balances on both chains and tolerates destination RPC failure (Lightlink balance may be unavailable while Sepolia review/send remains available).

### Notes (`notes.html`)
- SVG illustrations of Dobutsu piece movement.
- Beaver dam/lodge notes.
- Contract and endpoint list with copy controls.

## Wallet, network, and RPC behavior

- Default public Sepolia RPC: `https://ethereum-sepolia-rpc.publicnode.com`.
- The HTML pages include `<meta name="signalbound-rpc" content="sepolia-publicnode">` for the named public Sepolia RPC policy.
- Read requests use JSON-RPC POST calls and abort after 8 seconds.
- Errors show visible messages and retry controls where applicable (quote/balance actions). Swap is blocked rather than silently using a single provider.
- Network labels are explicit (Sepolia 11155111 / `0xaa36a7`; Lightlink Pegasus 1891 / `0x763`).
- No wallet: visitors can play offline and view read-only previews; sending and signing stay disabled.

## Transaction review, receipts, and history

- Every send action shows a review panel with human-readable details and expandable calldata before the wallet prompt.
- ABI data is encoded with `BigInt`.
- Receipts are polled using chained `setTimeout` at four-second intervals (no `setInterval`).
- UI reports pending, confirmed, or reverted states and provides copy controls for transaction hashes.
- Local history is stored under the `damside.*` browser storage prefix when storage is available (for example swap/bridge history and saved Dobutsu results). If browser storage is unavailable (sandboxed/private contexts), the site remains functional and keeps in-memory behavior where possible.

## Accessibility and UI notes

- Semantic landmarks (`header`, `nav`, `main`, `footer`, sections), skip link, and labeled controls.
- Visible `:focus-visible` keyboard focus styling.
- Mobile responsive layout with a breakpoint and a one-column layout under 400px.
- Status updates are written to elements carrying `role="status"` / `aria-live="polite"`.
- Dynamic board/swap/bridge controls use delegated or direct JS event bindings (no inline handlers).

## Limitations / honesty notes

- This is a static testnet helper and game site, not a production trading terminal.
- The site does not provide market data, price feeds, holder counts, or live token analytics.
- Quote results are point-in-time reads from public RPCs and can change; the swap flow rechecks before sending and blocks on unsafe conditions.
- Bridge confirmation shown is the Sepolia transaction receipt. Final L2 credit timing depends on Lightlink bridge processing and is not controlled by this static site.
- The computer Dobutsu player uses a bounded minimax search (depth 3 with a time cap), not a perfect solver.
- Browser storage may be unavailable in sandboxed previews; the app guards storage access and continues without saved history when needed.
