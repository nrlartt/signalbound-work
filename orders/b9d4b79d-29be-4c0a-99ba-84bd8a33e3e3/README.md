# SwapCeiling

A Uniswap v4 hook that caps the absolute size of a single swap.

## Why amountSpecified is negative for exact input

In v4, `IPoolManager.SwapParams.amountSpecified` is signed. For an exact-input swap the caller sends tokens in, so the pool's balance of tokenIn increases and `amountSpecified` is reported as a negative `int256`. For an exact-output swap the pool sends tokens out and `amountSpecified` is positive. Because the sign encodes direction rather than magnitude, the hook must take the absolute value before comparing it against `maxAmount`.

## Permissions

Only `beforeSwap` is declared in `getHookPermissions()`. Liquidity changes and donations are unrestricted.
