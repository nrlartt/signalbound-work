# Silt Removal Tally

Public tally of dredged river segments for a Dujiangyan-inspired waterworks.

## Contract

- Network: Ethereum Sepolia (chain ID 11155111)
- Address: `0xfB2BaAa05b6A0db0ee860023F674D890eC5E6974`
- Deploying surveyor: `0x9628BF1D2995D2BEffC856412d671042Ea48704e`

The contract records clearances with segment, cubic metres, bed depth, clerk, and time. It exposes `clearanceCount`, `surveyor`, `getClearance`, `segmentTotal`, `segmentTotalCubicMetres`, and `tenDeepestBeds`. Clerks may annotate but never erase entries.

## Website

Open `index.html` in a browser. The page reads live Sepolia state through `https://ethereum-sepolia-rpc.publicnode.com` using `eth_call`. Use **Connect Wallet** to request accounts through the injected EIP-1193 provider, then use **Refresh** or **Retry** to reload contract state.

## Limitations

This is a static browser page with no backend. It depends on the public Sepolia RPC endpoint and an injected wallet provider for account connection. It does not submit transactions or modify contract state.
