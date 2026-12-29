# Gather Tantrix Glassblowing Studio

Static browser site for the Tantrix tile game, a Sepolia ETH-to-USDC swap with a pool USDC share cap, and a Sepolia-to-Unichain Sepolia bridge.

## Files

- `index.html`
- `board.html`
- `swap.html`
- `bridge.html`
- `notes.html`
- `css/gather.css`
- `app.js`
- `js/tantrix.js`
- `js/swap.js`
- `js/bridge.js`
- `README.md`

## Run locally

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Scripts

All scripts are classic browser scripts. `app.js` exposes `window.GatherKit`. `board.html` loads `js/tantrix.js`, `swap.html` loads `js/swap.js`, and `bridge.html` loads `js/bridge.js`.

## Storage keys

- `gather.tantrix`: saved Tantrix results
- `gather.sharecap`: last pool USDC share cap
- `gather.swaps`: completed swap records
- `gather.bridges`: completed bridge deposit records

## Contracts and endpoints

- WETH: `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14`
- USDC: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`
- QuoterV2: `0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3`
- SwapRouter02: `0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E`
- WETH/USDC 3000 pool: `0x6cE0896eAE6D4BD668fDe41BB784548fb8F59b50`
- Unichain Sepolia L1StandardBridge: `0xea58fca6849d79ead1f26608855c2d6407d54ce2`
- Sepolia RPC: `https://ethereum-sepolia-rpc.publicnode.com`
- Unichain Sepolia RPC: `https://sepolia.unichain.org`
