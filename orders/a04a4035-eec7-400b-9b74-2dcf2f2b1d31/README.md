# Resonant L-Game Dulcimer Workshop

A static five-page site for a hammered dulcimer workshop. It includes an SVG dulcimer on the home page, Edward de Bono's L-game, a Sepolia ETH to USDC swap flow, a Sepolia to Base Sepolia bridge flow, and notes listing the referenced contracts.

## Files

- `index.html` - workshop overview, SVG dulcimer, saved ceiling, and page links.
- `board.html` - two-player or computer L-game on a 4x4 board.
- `swap.html` - base-fee ceiling swap from Sepolia ETH to USDC on Uniswap V3.
- `bridge.html` - Sepolia ETH deposit to Base Sepolia through the L1StandardBridge.
- `notes.html` - L placement explanation and contract list.
- `css/resonant.css` - shared walnut, brass, cream, silver, and ink styling.
- `app.js` - shared navigation, wallet controls, storage, RPC, formatting, and UI helpers.
- `js/lgame.js` - L-game board logic and rendering.
- `js/swap.js` - swap quote, review, submission, and receipt polling.
- `js/bridge.js` - bridge review, submission, and receipt polling.
- `README.md` - this documentation.

## Running locally

Serve the directory with any static file server, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Storage keys

- `resonant.ceiling` - last accepted base-fee ceiling in gwei.

Game results and recent transaction history are also persisted where browser storage is available; if storage is blocked, the app keeps them in memory for the current session.

## Notes

- Sepolia public RPC: `https://ethereum-sepolia-rpc.publicnode.com`
- Sepolia chain ID: `0xaa36a7`
- Base Sepolia chain ID: `0x14a34`
- No external scripts, libraries, or remote assets are used.
