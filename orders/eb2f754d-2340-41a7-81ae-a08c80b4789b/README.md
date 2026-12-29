# Stirrup Dara Saddlery Atelier

Static five-page saddlery site with the Dara board game, Sepolia ETH/USDC swap, MegaETH Testnet bridge, and workshop notes.

## Files

- index.html
- board.html
- swap.html
- bridge.html
- notes.html
- css/stirrup.css
- app.js
- js/dara.js
- js/swap.js
- js/bridge.js
- README.md

## Run locally

Serve the project directory with a static server, for example:

python3 -m http.server 8000

Then open http://localhost:8000.

## Storage keys

- stirrup-dara-scores
- stirrup-swap-history
- stirrup-bridge-history

State is read and written with direct localStorage access when available, with an in-memory fallback in sandboxed previews.
