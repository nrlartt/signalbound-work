# LidarBatchFeeHook

A Uniswap v4 hook for Ny-Alesund Stratospheric Ozone Station funding pools. It enables only `beforeSwap` and returns a dynamic LP fee override. The fee starts at `1000` (0.10%) and increases by `500` for each additional swap in the same block, capped at `5000` (0.50%).

## Build and test

```sh
forge build
forge test
```
