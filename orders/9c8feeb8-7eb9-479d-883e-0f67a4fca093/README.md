# Oscilla Gonnect Theremin Workshop

A static five-page workshop site with an 11×11 Gonnect board, Sepolia ETH swap planning, Sepolia-to-World-Chain-Sepolia bridge planning, and Gonnect notes.

## Local serving

Serve the project root with any static file server, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html`. No build step, package manager, or external assets are required.

## Files

- `index.html` — workshop introduction, theremin SVG, and recent results
- `board.html` — Gonnect board, controls, captured-stone counters, and pie choice
- `swap.html` — all-in ETH budget swap planning and review
- `bridge.html` — Sepolia to World Chain Sepolia deposit planning and review
- `notes.html` — Gonnect rules, liberty example, and Sepolia addresses
- `css/oscilla.css` — shared visual system
- `app.js` — shared navigation, wallet connection, RPC helper, and storage helper
- `js/game.js` — Gonnect game logic and board rendering
- `js/swap.js` — budget split, quote, calldata, and transaction review
- `js/bridge.js` — deposit validation, calldata, balances, and transaction review

## Storage keys

The site uses these `localStorage` keys when browser storage is available:

- `oscilla:gameLastResult`
- `oscilla:swaps`
- `oscilla:deposits`

If `localStorage` is unavailable, the pages remain usable and transaction history is not persisted.

## Network notes

Public Sepolia reads use `https://ethereum-sepolia-rpc.publicnode.com`. World Chain Sepolia reads use `https://worldchain-sepolia.g.alchemy.com/public`; if that endpoint is unavailable, the bridge page reports it and Sepolia actions remain usable.
