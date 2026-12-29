# Silverplate Daguerreotype Guild

A static five-page website for cataloguing silver-plated daguerreotypes, recording conservation sessions, signing preservation pledges, and wrapping Sepolia test ETH.

## Running the site

Open `index.html` in a modern browser, or serve the project directory with any static file server. No build step, framework, remote asset, or external script is required.

## Files

- `index.html` - guild hall, statistics, navigation, and daguerreotype case SVG
- `plates.html` - plate catalogue with size filtering, year sorting, and tarnish editing
- `conservation.html` - conservation session form, warnings, SVG bar chart, and session list
- `membership.html` - wallet connection, preservation pledge signing, and ETH wrapping
- `archive.html` - printable inventory with JSON export and validated JSON import
- `css/silverplate.css` - shared antique brass-and-velvet styling
- `js/guild-data.js` - guild seed data and constants
- `app.js` - navigation, storage helpers, wallet helpers, RPC helpers, print/export/import helpers
- `js/plates.js` - plate filtering, sorting, and local tarnish persistence
- `js/conservation.js` - session validation, storage, warnings, and chart rendering
- `js/membership.js` - provider discovery, wallet state, pledge signing, and wrap flow

## Local storage

State is stored under these keys when browser storage is available:

- `silverplate.plates`
- `silverplate.conservation`
- `silverplate.membership`
- `silverplate.wallet`

Storage access is guarded so unavailable or sandboxed storage does not break browsing.

## Wallet functions

The membership page supports Sepolia only (`chainId` 11155111). It discovers EIP-6963 providers and falls back to `window.ethereum`, connects with `eth_requestAccounts`, displays the account, Sepolia ETH, and WETH, and updates after account or network changes. Local disconnect clears stored wallet state without removing the provider.

Before sending, the page requires Sepolia and uses `wallet_switchEthereumChain`, adding the network on error 4902. Public chain reads use `https://ethereum-sepolia-rpc.publicnode.com` with an 8-second timeout.

Two wallet actions are available:

1. Sign the sentence `I will protect silver plates from light and damp — <address> — <date>` using `personal_sign` with UTF-8 hex text and the address. The signature is displayed and can be copied; no transaction is sent.
2. Wrap ETH by calling `deposit()` selector `0xd0e30db0` on WETH `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14`, sending the entered ETH as value. Amounts from 0.0001 ETH through available ETH minus 0.001 ETH are accepted. A review is shown before opening the wallet, then receipts are checked every four seconds and the result is stored.

## Notes

This is a static website. It does not deploy or audit smart contracts, mint tokens, or perform mainnet transactions. Wallet actions require a compatible browser wallet and Sepolia test ETH.