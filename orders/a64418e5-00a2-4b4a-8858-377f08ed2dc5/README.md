# Barwood Abande Marimba Workshop

Static workshop site with five pages: Home, Abande board, Swap, Bridge, and Notes.

## Serve locally

Serve the project directory with any static file server, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html`.

No build step, package manager, or external dependency is required. All scripts and styles are local files.

## File inventory

- `index.html` - home page, marimba illustration, navigation cards, and game tally
- `board.html` - Abande hexagonal board game
- `swap.html` - Sepolia ETH to USDC quote, snapshot, review, and send flow
- `bridge.html` - Sepolia ETH to Mode Testnet deposit flow
- `notes.html` - Abande scoring notes and contract/network reference
- `css/barwood.css` - shared visual system and responsive styles
- `app.js` - shared wallet, RPC, storage, and UI helpers
- `js/abande.js` - Abande game logic
- `js/swap.js` - swap quote and nonce-snapshot logic
- `js/bridge.js` - bridge balance, review, and deposit logic
- `README.md` - this documentation

## Storage keys

- `barwood.abande.results` - saved Abande game results
- `barwood.swap.last` - last swap transaction hash and status
- `barwood.bridge.last` - last bridge transaction hash and status

Storage access is guarded so blocked `localStorage` does not break page rendering.
