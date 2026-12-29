# LandingLimitHook

Uniswap v4 hook that rejects swaps whose absolute `amountSpecified` exceeds 1000e18.

- Permission: `beforeSwap` only
- No storage, no owner
- Constructor: `LandingLimitHook(IPoolManager)`
