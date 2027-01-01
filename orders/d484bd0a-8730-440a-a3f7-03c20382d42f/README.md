# Burin Arimaa Bookplate Studio

A static five-page website for a bookplate engraving studio. It includes an Arimaa board, a Sepolia ETH-to-USDC swap guarded by a finality-lag check, a Sepolia-to-Doma Testnet bridge, push/pull notes, and shared wallet and transaction helpers.

## Files

- `index.html` — home page with engraved bookplate SVG, saved lag limit, and page links.
- `board.html` — Arimaa board and game controls.
- `swap.html` — finality-lag guarded swap interface.
- `bridge.html` — Sepolia to Doma Testnet bridge interface.
- `notes.html` — push and pull explanations, rules, contracts, and testnet limitations.
- `css/burin.css` — shared visual system and responsive styles.
- `app.js` — shared navigation, wallet discovery, RPC, units, ABI helpers, transaction review, receipt tracking, and activity storage.
- `js/arimaa.js` — Arimaa rules and board rendering.
- `js/swap.js` — swap finality checks, quoting, transaction building, review, and receipt flow.
- `js/bridge.js` — independent balance loading, bridge transaction building, review, and receipt flow.
- `README.md` — this documentation.

## Running locally

Serve the directory with any static server, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html`.

## Controls

### Home
- Navigation links to Board, Swap, Bridge, and Notes.
- `#saved-lag` displays the stored finality lag limit.

### Board
- `#game-mode` selects two local players or computer play.
- `#suggested-setup` places the suggested setup.
- `#undo-step` undoes a step in the current turn.
- `#end-turn` ends the current turn.
- `#restart` starts a new game.
- `#arimaa-board` is an accessible SVG board; click or keyboard-activate squares.
- `#piece-tray` holds pieces during setup.
- `#game-status`, `#steps-left`, `#move-list`, and `#saved-results` show game state.

### Swap
- `#swap-amount` enters an ETH amount.
- `#slippage` enters slippage in basis points, 0 to 500, default 50.
- `#lag-limit` enters the largest accepted finality lag, 32 to 200, default 96.
- `#check-finality` reads latest and finalized blocks, quotes WETH to USDC, and validates the lag.
- `#swap-action` opens transaction review and sends after confirmation.
- `#latest-block`, `#finalized-block`, `#finality-lag`, `#lag-chart`, `#quote`, and `#minimum-output` show finality and quote data.
- `#swap-status`, `#swap-review`, `#swap-receipt`, and `#swap-activity` show status, review, receipt, and activity.

### Bridge
- `#bridge-amount` enters an ETH amount.
- `#bridge-action` opens transaction review and sends after confirmation.
- `#add-doma` adds Doma Testnet to the wallet.
- `#sepolia-balance` and `#doma-balance` show independent balances.
- `#bridge-status`, `#bridge-review`, `#bridge-receipt`, and `#bridge-activity` show status, review, receipt, and activity.

## Storage keys

- `burin.lag` — validated finality lag limit, default 96, range 32 to 200.
- `burin.results` — completed Arimaa results.
- `burin.activity` — recent transaction activity.

If `localStorage` is unavailable, the site uses an in-memory fallback.

## Testnet dependencies and limitations

- Sepolia RPC: `https://ethereum-sepolia-rpc.publicnode.com`
- Doma Testnet RPC: `https://rpc-testnet.doma.xyz`
- Sepolia chain ID: `0xaa36a7`
- Doma Testnet chain ID: `0x17cc4`
- WETH: `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14`
- USDC: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`
- QuoterV2: `0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3`
- SwapRouter02: `0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E`
- L1StandardBridge: `0x136d377D3F820F8D6e3d5Cb16f51e7E5037BD876`

These are test networks. Wallet availability, RPC availability, browser policy, and contract behavior can block reads or transactions. A successful source receipt does not prove destination settlement. The bridge page describes source receipt success separately from unverified destination settlement.
