# RangeFloor

Uniswap v4 hook that refuses liquidity positions narrower than a minimum tick width.

## Hook address (Sepolia)

To be deployed at the CREATE2 address whose address bits equal `beforeAddLiquidity` alone, attached to PoolManager `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.

## minTickWidth

`10` ticks on Sepolia.

## Deployment transaction hash

To be filled in after deployment on Sepolia.

## Permissions

Only `beforeAddLiquidity` is enabled. Swaps and removals are unaffected.
