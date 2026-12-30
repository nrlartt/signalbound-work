# Burrwood Camelot Badger Sett

Static five-page site: Home, Camelot, Swap, Bridge, and Sett Notes.

## Files

- `index.html` - SVG badger at a sett entrance and links to every page.
- `board.html` - Camelot board, local two-player/computer play, undo, restart, move list, status.
- `swap.html` - Sepolia ETH to USDC swap with stale-block guard, quote, review, receipt polling, copy hash, history.
- `bridge.html` - Sepolia ETH bridge to Orderly Sepolia with recipient review, calldata, receipt polling, copy hash, history, chain-add control.
- `notes.html` - Canter, jump, castle illustrations and contract addresses.
- `css/burrwood.css` - Shared visual system and responsive styles.
- `app.js` - Header, wallet discovery, connection, balances, Sepolia switching, RPC helper, storage helper.
- `js/camelot.js` - Camelot rules, board rendering, moves, undo, restart, move list.
- `js/swap.js` - Block-age check, quoting, swap transaction flow, history.
- `js/bridge.js` - Bridge transaction flow, recipient handling, balance display, history.

## Running locally

Serve the directory with any static file server, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html`. No build step, framework, CDN, or external script is required.

## Wallet and network

The site uses the injected EIP-1193 provider directly. It looks for EIP-6963 wallets before `window.ethereum`, connects with `eth_requestAccounts`, and can switch to Sepolia `0xaa36a7`. Without a wallet, pages remain in preview mode and read-only checks stay usable.

Public Sepolia reads use `https://ethereum-sepolia-rpc.publicnode.com` with an 8-second timeout and retry through the page controls. The HTML includes `<meta name="signalbound-rpc" content="sepolia-publicnode">` for that endpoint.

## Storage keys

- `burrwood.swap.history` - Recent swap transactions.
- `burrwood.bridge.history` - Recent bridge transactions.

Storage access is guarded so unavailable storage does not break the pages.

## Notes

No test files are included. Camelot saved results are kept in the current page session; swap and bridge history persist in browser localStorage under the keys above.
