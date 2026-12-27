# Carousel Gyges Jukebox

A static five-page jukebox cabinet site for Gyges, Sepolia ETH/USDC swaps, and Boba Sepolia deposits.

## Files

- index.html
- board.html
- swap.html
- bridge.html
- notes.html
- css/carousel.css
- app.js
- js/gyges.js
- js/swap.js
- js/bridge.js
- README.md

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Browser storage keys

- `carousel.gyges` - Gyges win/draw record
- `carousel.gasfloor` - last swap output-per-gas floor
- `carousel.swaps` - completed swap records
- `carousel.bridges` - completed bridge deposits

## Contracts

- WETH: `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14` (18 decimals)
- USDC: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` (6 decimals)
- QuoterV2: `0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3` (`quoteExactInputSingle`, selector `0xc6a5026a`)
- SwapRouter02: `0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E` (`exactInputSingle`, selector `0x04e45aaf`, fee 3000)
- Boba Sepolia L1StandardBridge: `0x244d7b81EE3949788Da5F1178D911e83bA24E157` (`depositETHTo`, selector `0x9a2ac6d5`)

## Network

Sepolia reads use `https://ethereum-sepolia-rpc.publicnode.com`. Boba Sepolia reads use `https://sepolia.boba.network`.