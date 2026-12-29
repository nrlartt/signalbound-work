# Iridescence Tak Dragonfly Conservatory

Static website for a five-page dragonfly conservatory: Tak, Sepolia ETH/USDC swap previews, Sepolia-to-Codex bridge previews, notes, and wallet tools.

## Files

- `index.html` - homepage with SVG dragonfly, current record, and page links.
- `board.html` - 5x5 Tak board with controls, reserves, scoreboard, stack-move builder, and piece selection.
- `swap.html` - Sepolia ETH to USDC swap quote and review interface.
- `bridge.html` - Sepolia ETH to Codex Testnet bridge review and history interface.
- `notes.html` - Tak piece, road, and contract-address notes.
- `css/iridescence.css` - shared wetland palette and responsive styles.
- `app.js` - header navigation, wallet connection, balances, RPC helpers, and storage helpers.
- `js/tak.js` - Tak rules, computer opponent, rendering hooks, and scoreboard persistence.
- `js/swap.js` - swap quote, occupancy, slippage, encoding, and review helpers.
- `js/bridge.js` - bridge validation, encoding, history, and receipt polling helpers.

## Local hosting

No build step or dependencies are required. Serve the folder with any static server, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html`. Opening `index.html` directly also works for most features; wallet and RPC features require a browser with an EIP-1193 provider.

## Stored data

State is stored under the `iridescence.` prefix in `localStorage` when available:

- `iridescence.wallet.account` - locally disconnected wallet account.
- `iridescence.wallet.chain` - locally disconnected wallet chain.
- `iridescence.tak.scoreboard` - Tak win/draw counts.
- `iridescence.bridge.history` - saved bridge transaction history.

If storage is unavailable, the interface remains usable and persistence is skipped.

## Network labels

- Swaps and bridge source: Sepolia testnet.
- Bridge destination: Codex Testnet.
- Visitors without a wallet can play Tak and request read-only quotes or previews; signing is disabled.
