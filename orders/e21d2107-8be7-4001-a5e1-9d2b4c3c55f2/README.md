# CryoWindowCooldownHook

A Uniswap v4 hook for Gran Sasso instrumentation-grant liquidity pools. It enforces a configurable minimum block cooldown per swap origin per PoolId in `beforeSwap`, records `lastSwapBlock[poolId][sender]`, reverts premature repeat swaps with `SwapCooldownActive`, and lets the steward adjust `minCooldownBlocks` within safe bounds.

This repository is the build step for the hook. No live Sepolia deployment address or broadcast transaction hash is included yet.
