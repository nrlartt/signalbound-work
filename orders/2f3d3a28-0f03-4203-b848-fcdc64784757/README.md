# RemoveCooldown

A Uniswap v4 hook that prevents liquidity providers from removing liquidity soon after adding it.

## Behavior

- `beforeAddLiquidity` records `block.timestamp` keyed by `(PoolId, sender)`.
- `beforeRemoveLiquidity` reverts with `CooldownActive(readyAt)` if fewer than `COOLDOWN = 3600` seconds have passed since the recorded add time for that `(PoolId, sender)`.
- A sender that never added liquidity through this hook is not blocked.

## Router-level sender keying

The cooldown is keyed by the `sender` address passed to the hook, which at the PoolManager level is the router (or whoever called `modifyLiquidity`). If many end users share one router, the router is the recorded sender for all of them. That means one user's add can start the cooldown for every other user who removes through the same router for the same pool, and conversely one user's remove can satisfy the cooldown for another user's earlier add. The hook does not distinguish end users behind a shared router.

## Permissions

Only `beforeAddLiquidity` and `beforeRemoveLiquidity` are declared; no other callbacks are enabled.