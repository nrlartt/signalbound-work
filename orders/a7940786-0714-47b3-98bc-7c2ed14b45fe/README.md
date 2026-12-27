# Cuecloth Tumbleweed Billiard Room

Static HTML, CSS, and classic JavaScript pages for the Tumbleweed game, Sepolia ETH/USDC swap quote flow, and GIWA Sepolia deposit flow.

## Files

- index.html
- board.html
- swap.html
- bridge.html
- notes.html
- css/cuecloth.css
- app.js
- js/tumbleweed.js
- js/swap.js
- js/bridge.js
- README.md

## Run locally

```sh
python3 -m http.server
```

Then open http://localhost:8000/index.html.

## Storage keys

- cuecloth.tumbleweed: saved Tumbleweed game results
- cuecloth.nextblock: saved next-block quote fall limit
- cuecloth.swaps: saved Sepolia ETH to USDC swap records
- cuecloth.bridges: saved GIWA Sepolia deposit records

## Contracts and endpoints

- Sepolia RPC: https://ethereum-sepolia-rpc.publicnode.com
- WETH: 0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14
- USDC: 0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238
- QuoterV2: 0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3 (quoteExactInputSingle, 0xc6a5026a)
- SwapRouter02: 0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E (exactInputSingle, 0x04e45aaf)
- GIWA L1StandardBridge: 0x77b2ffc0F57598cAe1DB76cb398059cF5d10A7E7 (depositETH, 0xb1a1a882)
- GIWA Sepolia chain ID: 0x164ce (91342)
- GIWA Sepolia RPC: https://sepolia-rpc.giwa.io
