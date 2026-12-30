# Whirligig Spinning Top Workshop

A static five-page workshop site for cataloguing wooden spinning tops, recording spin tests, and managing a members' bench.

## Files

- `index.html` - workshop introduction with an inline SVG spinning top and recent spin tests.
- `tops.html` - eight sample tops plus add, search, and wood-filter controls. Changes are saved locally.
- `spins.html` - spin test records, best time per top, an inline SVG chart, and delete controls.
- `members.html` - wallet discovery, Sepolia account and balance display, and the two wallet actions.
- `guide.html` - printable turning checklist with saved checkboxes and JSON export.
- `css/whirligig.css` - shared styles, responsive layout, and visible focus styles.
- `js/tops-data.js` - defines `window.TopData`, including sample tops and storage keys.
- `app.js` - defines `window.Whirligig`, shared navigation, storage guards, focus helpers, checklist persistence, and JSON export.
- `js/tops.js`, `js/spins.js`, `js/members.js` - page-specific IIFEs.

## Local serving

Serve the folder with any static file server, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html`. No build step, package installation, or external assets are required.

## Storage

Workshop records use browser `localStorage` through `window.Whirligig.storage`. Keys are defined in `window.TopData.storageKeys`:

- `whirligig.tops` - top catalog changes.
- `whirligig.spins` - spin test records.
- `whirligig.guide` - checklist checkbox state.
- `whirligig.members` - member-related saved state.

Storage access is guarded. If storage is blocked, the site remains usable and shows the relevant failure state.

## Wallet actions

Wallet actions are available only on `members.html`. The page discovers EIP-6963 wallets, falls back to `window.ethereum`, and connects with `eth_requestAccounts`. It requires Sepolia chain ID `0xaa36a7`, switches with `wallet_switchEthereumChain`, and adds the chain with `wallet_addEthereumChain` on error `4902`. Public reads use `https://ethereum-sepolia-rpc.publicnode.com` with an 8-second timeout and retry.

The two supported actions are:

1. Sign the off-chain promise `I will return each top to its shelf — <address> — <date>` with `personal_sign`, then display and copy the signature.
2. Wrap Sepolia ETH into WETH at `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14` by calling `deposit()` with selector `0xd0e30db0` and the entered amount as value. The accepted range is `0.0001` ETH up to the balance minus `0.001` ETH. The page shows a review before sending, polls the receipt with chained `setTimeout`, and saves the result.

Without a wallet, preview cards for both actions are shown and the rest of the site remains usable.
