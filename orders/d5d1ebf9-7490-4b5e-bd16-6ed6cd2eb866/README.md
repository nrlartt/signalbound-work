# Brimwell Shobu Millinery

Static five-page millinery site with Shobu, round-robin Sepolia ETH-to-USDC swaps, and Sepolia-to-RISE bridging.

## Files

- `index.html` - home page with SVG felt hat, game record, and page links.
- `board.html` - Shobu game with four 4x4 boards, two-player local mode, timed computer mode, cancel, undo, restart, and saved scores.
- `swap.html` - recipient list, rotation ring, quote, review, send, deliveries, and transaction history.
- `bridge.html` - recipient, amount, Sepolia and RISE balances, review, send, copy hash, add network, and history.
- `notes.html` - Shobu push diagram and contract table.
- `css/brimwell.css` - shared visual system and responsive styles.
- `app.js` - navigation, EIP-6963 wallet discovery, Sepolia switching, RPC helper, and shared helpers.
- `js/shobu.js` - Shobu game controller.
- `js/swap.js` - swap and recipient rotation controller.
- `js/bridge.js` - bridge controller.

## Local hosting

Serve the folder with any static file server, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html`. No build step, dependencies, or remote assets are required.

## Storage keys

- `brimwell-shobu-scores` - Shobu win counts.
- `brimwell-swap-<account>-state` - recipients, pointer, and cumulative deliveries.
- `brimwell-swap-<account>-history` - swap transaction history.
- `brimwell-bridge-<account>-history` - bridge transaction history.

`<account>` is the connected wallet address in lowercase, or `preview` when no wallet is connected. If `localStorage` is unavailable, the shared helper falls back to memory for the current page session.
