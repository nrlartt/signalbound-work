# RemovalHours

A Uniswap v4 hook that restricts liquidity removal to configured UTC hours.

## Hook address
TBD — deployed to Ethereum Sepolia at step 2.

## Constructor arguments
`RemovalHours(IPoolManager manager, uint8 openHour, uint8 closeHour)`

- `manager`: `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543` (Uniswap v4 PoolManager)
- `openHour`: `6`
- `closeHour`: `18`

## Callback permissions
`getHookPermissions()` enables only `beforeRemoveLiquidity`. Adding liquidity, swaps, and donations are unaffected.

## Flag bits
The hook address is mined via CREATE2 so its low flag bits equal `BEFORE_REMOVE_LIQUIDITY_FLAG` (`1 << 9`) exactly.

## Deployment transaction hash
TBD — recorded at step 2.

## Behavior
`beforeRemoveLiquidity` computes `hour = (block.timestamp % 86400) / 3600` and reverts `Closed(uint8 hour)` unless `openHour <= hour < closeHour`. Otherwise it returns the `beforeRemoveLiquidity` selector.

`isOpenAt(uint256 timestamp)` is a public view exposing the same hour check.
