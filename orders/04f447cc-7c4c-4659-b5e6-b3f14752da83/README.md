# OpeningNote

A Uniswap v4 hook that records each pool's opening state. Its only declared permission is `afterInitialize`; every other callback flag is off, so the hook never blocks swaps, liquidity changes, or donations.

## How the hook works

When a pool is initialized, the PoolManager calls `_afterInitialize`. The hook stores, per `PoolId`, a struct containing `sqrtPriceX96`, the opening `tick`, and the block timestamp `at`, then emits `Opened(PoolId indexed id, uint160 sqrtPriceX96, int24 tick)` and returns the `afterInitialize` selector.

## Reading a human price from sqrtPriceX96

Uniswap v4 stores the square root of the price as a Q64.96 fixed-point value. To recover the price of token1 in terms of token0:

```
price = (sqrtPriceX96 / 2^96) ^ 2
```

For example, `sqrtPriceX96 = 79228162514264337593543950336` corresponds to a price of 1. The hook stores the raw `sqrtPriceX96` so callers can convert it with their own token decimals.

## Why the opening tick is stored too

The tick is the pool's on-chain price representation used for liquidity positioning and tick-indexed lookups. Storing it alongside `sqrtPriceX96` lets consumers compare the opening tick against the current tick to see how far the pool has moved since it opened, without recomputing anything from the price.

## Tests

Run `forge test`. The suite checks that initialization records the exact price, tick, and timestamp; that two pools keep separate records; that an unknown `PoolId` reverts with `NotRecorded`; that `recordedCount` increments once per pool; that swapping afterward leaves the record unchanged; and that `afterInitialize` is the only enabled permission.

No deployment transaction is sent and no address is included.