# Wingcase Entrapment Butterfly House

Static browser site for Entrapment, Sepolia ETH/USDC swaps, and Shape Sepolia bridging.

## Files

- index.html
- board.html
- swap.html
- bridge.html
- notes.html
- css/wingcase.css
- app.js
- js/entrapment.js
- js/swap.js
- js/bridge.js

## Run locally

```sh
python3 -m http.server 8000
```

Open http://localhost:8000.

## Storage keys

- wingcase.entrapment: saved Entrapment result and move list
- wingcase.quotebudget: chosen swap quote budget
- wingcase.swaps: saved swap records
- wingcase.bridges: saved bridge deposit records

## Contracts

- WETH: 0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14
- USDC: 0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238
- QuoterV2: 0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3
- SwapRouter02: 0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E
- Shape Sepolia L1StandardBridge: 0x341ab1DAFdfB73b3D6D075ef10b29e3cACB2A653
