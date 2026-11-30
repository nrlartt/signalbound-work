# MinimumDeposit Hook

A Uniswap v4 hook that enforces a minimum liquidity deposit floor on every `beforeAddLiquidity` callback.

## Why a floor might be wanted

Without a minimum deposit, liquidity providers can add arbitrarily small amounts of liquidity. Each position adds state and can fragment liquidity across ticks, increasing the cost of swaps and the gas overhead of managing the pool. A floor discourages dust deposits and keeps the pool's liquidity concentrated in economically meaningful sizes.

## Per-call floor

The floor applies per call to `beforeAddLiquidity`, not per provider. Each individual liquidity addition must meet or exceed `minLiquidity`; the hook does not track a provider's cumulative deposits. A provider who wants to contribute more than the floor can do so in one call that clears the threshold.

## Permissions

The hook declares only `beforeAddLiquidity` in `getHookPermissions()`. Removals are never seen by the hook and are not restricted.

## Constructor

`constructor(IPoolManager pm, uint128 minLiquidity)` — `minLiquidity` is immutable and applies globally to every pool using this hook.

## Errors

`DepositTooSmall(uint256 delta, uint256 minLiquidity)` is reverted when `liquidityDelta` is positive and below the floor.

## Tests

Run with `forge test`. No deployment and no addresses are included.
